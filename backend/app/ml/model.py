import torch
import torch.nn as nn
import numpy as np

class CNNTransformerModel(nn.Module):
    """
    Lightweight CNN for local feature extraction from frequency response curves,
    followed by a Transformer encoder for sequence-level classification.
    """
    def __init__(self, input_size=256, num_classes=4, d_model=32, nhead=4, num_layers=1):
        super().__init__()
        self.cnn = nn.Sequential(
            nn.Conv1d(1, 16, kernel_size=7, padding=3),
            nn.BatchNorm1d(16),
            nn.ReLU(),
            nn.MaxPool1d(4),
            nn.Conv1d(16, 32, kernel_size=5, padding=2),
            nn.BatchNorm1d(32),
            nn.ReLU(),
            nn.MaxPool1d(4),
        )
        cnn_out_len = input_size // 16
        self.proj = nn.Linear(32, d_model)
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=d_model, nhead=nhead, batch_first=True,
            dim_feedforward=64, dropout=0.1
        )
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.classifier = nn.Sequential(
            nn.Linear(d_model, 16),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(16, num_classes)
        )

    def forward(self, x):
        x = x.unsqueeze(1)
        x = self.cnn(x)
        x = x.permute(0, 2, 1)
        x = self.proj(x)
        x = self.transformer(x)
        x = x.mean(dim=1)
        return self.classifier(x)


# Fault classes
FAULT_CLASSES = ["normal", "winding_deformation", "insulation_degradation", "core_fault"]
SEVERITY_MAP = {"normal": 0.0, "winding_deformation": 0.75, "insulation_degradation": 0.6, "core_fault": 0.9}

_model = None

def get_model():
    global _model
    if _model is None:
        _model = CNNTransformerModel()
        # Try loading saved weights
        try:
            _model.load_state_dict(torch.load("app/ml/model_weights.pth", map_location="cpu"))
            _model.eval()
        except FileNotFoundError:
            # No saved weights — model will be trained on first run
            pass
    return _model


def generate_training_data(n_samples=4000, seq_len=256):
    """Generate synthetic FRA data with clearly separable fault signatures."""
    X, y = [], []
    freq = np.linspace(20, 2e6, seq_len)

    for _ in range(n_samples):
        label = np.random.randint(0, 4)
        noise_level = np.random.uniform(0.1, 0.4)

        # Base response — realistic transformer FRA curve
        mag = -20 * np.log10(np.abs(1 + 1j * freq / 1e5) * np.abs(1 + 1j * freq / 5e5))
        mag += np.random.normal(0, noise_level, seq_len)

        if label == 1:  # winding deformation — sharp resonance peak shift
            peak_freq = np.random.uniform(3e4, 8e4)
            peak_amp = np.random.uniform(8, 15)
            mag += peak_amp * np.exp(-((freq - peak_freq) ** 2) / (2 * (5e3) ** 2))
            # Secondary dip
            mag -= (peak_amp * 0.4) * np.exp(-((freq - peak_freq * 1.5) ** 2) / (2 * (8e3) ** 2))

        elif label == 2:  # insulation degradation — progressive high-freq attenuation
            cutoff = np.random.uniform(5e4, 2e5)
            mag -= 12 * np.log10(1 + (freq / cutoff) ** 2)
            mag += np.random.normal(0, noise_level * 0.5, seq_len)

        elif label == 3:  # core fault — low-freq oscillation + DC shift
            osc_freq = np.random.uniform(5e3, 2e4)
            amp = np.random.uniform(5, 10)
            mag += amp * np.sin(freq / osc_freq) * np.exp(-freq / np.random.uniform(3e5, 8e5))
            mag -= np.random.uniform(3, 6)  # DC offset drop

        X.append(mag.astype(np.float32))
        y.append(label)

    return np.array(X), np.array(y)


def train_model():
    """Train the model on synthetic data and save weights."""
    print("Training CNN-Transformer model on synthetic FRA data...")
    model = CNNTransformerModel()
    X, y = generate_training_data(4000)

    # Per-sample normalization
    X = (X - X.mean(axis=1, keepdims=True)) / (X.std(axis=1, keepdims=True) + 1e-8)

    # Train/val split
    split = int(len(X) * 0.85)
    X_train, X_val = X[:split], X[split:]
    y_train, y_val = y[:split], y[split:]

    X_t = torch.tensor(X_train)
    y_t = torch.tensor(y_train, dtype=torch.long)
    X_v = torch.tensor(X_val)
    y_v = torch.tensor(y_val, dtype=torch.long)

    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.StepLR(optimizer, step_size=10, gamma=0.5)
    loss_fn = nn.CrossEntropyLoss()

    dataset = torch.utils.data.TensorDataset(X_t, y_t)
    loader = torch.utils.data.DataLoader(dataset, batch_size=128, shuffle=True)

    best_val_acc = 0.0
    best_state = None

    model.train()
    for epoch in range(20):
        total_loss = 0
        model.train()
        for xb, yb in loader:
            optimizer.zero_grad()
            out = model(xb)
            loss = loss_fn(out, yb)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            total_loss += loss.item()
        scheduler.step()

        # Validation accuracy
        model.eval()
        with torch.no_grad():
            val_preds = model(X_v).argmax(dim=1)
            val_acc = (val_preds == y_v).float().mean().item()

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            best_state = {k: v.clone() for k, v in model.state_dict().items()}

        if (epoch + 1) % 5 == 0:
            print(f"Epoch {epoch+1}/20 — Loss: {total_loss/len(loader):.4f} | Val Acc: {val_acc*100:.1f}%")

    # Load best weights
    if best_state:
        model.load_state_dict(best_state)

    torch.save(model.state_dict(), "app/ml/model_weights.pth")
    print(f"Model trained and saved. Best val accuracy: {best_val_acc*100:.1f}%")
    return model


def predict(magnitudes: list) -> dict:
    """Run inference on a frequency response magnitude array."""
    model = get_model()
    arr = np.array(magnitudes, dtype=np.float32)
    if len(arr) != 256:
        arr = np.interp(np.linspace(0, len(arr)-1, 256), np.arange(len(arr)), arr).astype(np.float32)
    arr = (arr - arr.mean()) / (arr.std() + 1e-8)
    x = torch.tensor(arr).unsqueeze(0)
    with torch.no_grad():
        logits = model(x)
        probs = torch.softmax(logits, dim=1).squeeze().numpy()
    pred_idx = int(np.argmax(probs))
    fault_type = FAULT_CLASSES[pred_idx]
    return {
        "fault_type": fault_type,
        "is_anomaly": fault_type != "normal",
        "severity": float(SEVERITY_MAP[fault_type]),
        "confidence": float(probs[pred_idx]),
        "probabilities": {FAULT_CLASSES[i]: float(probs[i]) for i in range(4)}
    }


def predict_batch(magnitudes_list: list) -> list:
    """Run inference on multiple readings at once — much faster than one-by-one."""
    model = get_model()
    arrays = []
    for magnitudes in magnitudes_list:
        arr = np.array(magnitudes, dtype=np.float32)
        if len(arr) != 256:
            arr = np.interp(np.linspace(0, len(arr)-1, 256), np.arange(len(arr)), arr).astype(np.float32)
        arr = (arr - arr.mean()) / (arr.std() + 1e-8)
        arrays.append(arr)

    X = torch.tensor(np.stack(arrays))
    with torch.no_grad():
        logits = model(X)
        probs = torch.softmax(logits, dim=1).numpy()

    results = []
    for p in probs:
        pred_idx = int(np.argmax(p))
        fault_type = FAULT_CLASSES[pred_idx]
        results.append({
            "fault_type": fault_type,
            "is_anomaly": fault_type != "normal",
            "severity": float(SEVERITY_MAP[fault_type]),
            "confidence": float(p[pred_idx]),
            "probabilities": {FAULT_CLASSES[i]: float(p[i]) for i in range(4)}
        })
    return results
