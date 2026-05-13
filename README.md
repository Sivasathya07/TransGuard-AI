# TransGuard AI

**Real-Time Fault Detection in Power Transformers using CNN-Transformer Deep Learning**

A full-stack industrial IoT monitoring platform that detects transformer faults in real-time using Frequency Response Analysis (FRA) and a custom CNN-Transformer neural network.

---

## Features

- Real-time fault detection via WebSocket (every 10 seconds)
- CNN-Transformer model with **95.8% accuracy**
- 4 fault classes: Normal, Winding Deformation, Insulation Degradation, Core Fault
- 50 transformers across Tamil Nadu with GPS map view
- Role-based access: Admin and Operator
- Live dashboard, alerts, analytics, reports
- Dark/Light mode

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Zustand, Recharts, Leaflet |
| Backend | FastAPI, Uvicorn, SQLAlchemy, SQLite |
| ML | PyTorch, NumPy |
| Auth | JWT, sha256_crypt |
| Real-Time | WebSocket |

---

## How to Run

### 1. Install dependencies

```bash
# Backend
cd backend
pip install -r requirements.txt

# Frontend
cd frontend
npm install
```

### 2. Start the servers

```bash
# Terminal 1 — Backend
cd backend
uvicorn main:app --port 8000

# Terminal 2 — Frontend
cd frontend
npm run dev
```

### 3. Open browser
```
http://localhost:3000
```

---

## Login Credentials

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Operator | `operator` | `operator123` |

---

## ML Model

- **Architecture:** CNN-Transformer Hybrid
- **Input:** 256 FRA magnitude values (10 Hz – 1 MHz)
- **Output:** Fault type + confidence score
- **Training:** 4000 synthetic samples, 20 epochs
- **Accuracy:** 95.8% validation accuracy

---

## Project Structure

```
transguard-ai/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── app/
│       ├── api/          # FastAPI routes
│       ├── core/         # Config, security, WebSocket
│       ├── ml/           # CNN-Transformer model + simulator
│       └── models/       # SQLAlchemy DB models
└── frontend/
    ├── src/
    │   ├── pages/        # React pages
    │   ├── components/   # Sidebar, LiveFeed
    │   ├── store/        # Zustand state
    │   ├── api/          # Axios client
    │   └── utils/        # Time formatting
    └── package.json
```

---

## Domain
Electrical Engineering × Artificial Intelligence × Industrial IoT

Suitable for B.E./B.Tech Final Year Project, M.Tech Thesis, IEEE Conference Paper.
