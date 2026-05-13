import numpy as np
import random

# Must match generate_training_data() in model.py exactly
FREQ = np.linspace(20, 2e6, 256)

def _base(noise=0.3):
    return -20 * np.log10(np.abs(1 + 1j * FREQ / 1e5) * np.abs(1 + 1j * FREQ / 5e5)) + np.random.normal(0, noise, 256)

def _normal():
    return _base(noise=np.random.uniform(0.1, 0.3))

def _winding_deformation():
    mag = _base()
    peak_freq = np.random.uniform(3e4, 8e4)
    peak_amp  = np.random.uniform(8, 15)
    mag += peak_amp * np.exp(-((FREQ - peak_freq) ** 2) / (2 * (5e3) ** 2))
    mag -= (peak_amp * 0.4) * np.exp(-((FREQ - peak_freq * 1.5) ** 2) / (2 * (8e3) ** 2))
    return mag

def _insulation_degradation():
    mag = _base()
    cutoff = np.random.uniform(5e4, 2e5)
    mag -= 12 * np.log10(1 + (FREQ / cutoff) ** 2)
    return mag

def _core_fault():
    mag = _base()
    osc_freq = np.random.uniform(5e3, 2e4)
    amp = np.random.uniform(5, 10)
    mag += amp * np.sin(FREQ / osc_freq) * np.exp(-FREQ / np.random.uniform(3e5, 8e5))
    mag -= np.random.uniform(3, 6)
    return mag

FAULT_GENERATORS = {
    "normal":                _normal,
    "winding_deformation":   _winding_deformation,
    "insulation_degradation":_insulation_degradation,
    "core_fault":            _core_fault,
}

def simulate_fra_reading(fault_type: str = "normal") -> dict:
    gen = FAULT_GENERATORS.get(fault_type, _normal)
    magnitudes = gen()
    return {
        "frequencies": FREQ.tolist(),
        "magnitudes":  magnitudes.tolist(),
    }

def simulate_random_reading() -> dict:
    # Equal probability for all 4 classes so dashboard shows variety
    fault_type = random.choices(
        ["normal", "winding_deformation", "insulation_degradation", "core_fault"],
        weights=[0.4, 0.2, 0.2, 0.2]
    )[0]
    data = simulate_fra_reading(fault_type)
    data["true_label"] = fault_type
    return data
