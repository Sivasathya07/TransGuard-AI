from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.models.database import get_db, Transformer, FrequencyRecord
from app.api.deps import get_current_admin
from app.ml.model import predict
import json, numpy as np
from datetime import datetime

router = APIRouter(prefix="/transformers", tags=["transformers"])

class TransformerOut(BaseModel):
    id: int
    name: str
    transformer_id: str
    location: str = ""
    latitude: float = 0.0
    longitude: float = 0.0
    status: str = "normal"
    flagged_for_inspection: bool = False
    alert_threshold: float = 0.7
    class Config:
        from_attributes = True

class TransformerCreate(BaseModel):
    name: str
    transformer_id: str
    location: Optional[str] = ""
    alert_threshold: Optional[float] = 0.7

class TransformerPatch(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    flagged_for_inspection: Optional[bool] = None
    alert_threshold: Optional[float] = None
    status: Optional[str] = None

class SimulateRequest(BaseModel):
    fault_type: str = "normal"

@router.get("/", response_model=List[TransformerOut])
def list_transformers(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return db.query(Transformer).all()

@router.post("/", response_model=TransformerOut)
def create_transformer(body: TransformerCreate, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    existing = db.query(Transformer).filter(Transformer.transformer_id == body.transformer_id).first()
    if existing:
        raise HTTPException(400, "Transformer ID already exists")
    t = Transformer(
        name=body.name,
        transformer_id=body.transformer_id,
        location=body.location or "",
        alert_threshold=body.alert_threshold or 0.7,
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return t

@router.get("/stats")
def get_stats(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    transformers = db.query(Transformer).all()
    total = len(transformers)
    normal = sum(1 for t in transformers if t.status == "normal")
    flagged = sum(1 for t in transformers if t.status == "flagged")
    critical = sum(1 for t in transformers if t.status == "critical")
    flagged_inspection = sum(1 for t in transformers if t.flagged_for_inspection)
    total_readings = db.query(FrequencyRecord).count()
    fault_readings = db.query(FrequencyRecord).filter(FrequencyRecord.is_anomaly == True).count()
    return {
        "total": total,
        "normal": normal,
        "flagged": flagged,
        "critical": critical,
        "flagged_for_inspection": flagged_inspection,
        "total_readings": total_readings,
        "fault_readings": fault_readings,
        "health_score": round((normal / total * 100) if total > 0 else 100, 1),
    }

@router.get("/{tid}", response_model=TransformerOut)
def get_transformer(tid: str, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.transformer_id == tid).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    return t

@router.get("/by-id/{transformer_id_int}")
def get_transformer_by_pk(transformer_id_int: int, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.id == transformer_id_int).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    return {
        "id": t.id,
        "name": t.name,
        "transformer_id": t.transformer_id,
        "location": t.location,
        "latitude": t.latitude,
        "longitude": t.longitude,
        "status": t.status,
        "flagged_for_inspection": t.flagged_for_inspection,
        "alert_threshold": t.alert_threshold,
    }

@router.patch("/by-id/{transformer_id_int}")
def patch_transformer(transformer_id_int: int, body: TransformerPatch, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.id == transformer_id_int).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    if body.name is not None: t.name = body.name
    if body.location is not None: t.location = body.location
    if body.flagged_for_inspection is not None: t.flagged_for_inspection = body.flagged_for_inspection
    if body.alert_threshold is not None: t.alert_threshold = body.alert_threshold
    if body.status is not None: t.status = body.status
    db.commit()
    db.refresh(t)
    return {"id": t.id, "name": t.name, "transformer_id": t.transformer_id, "location": t.location,
            "latitude": t.latitude, "longitude": t.longitude,
            "status": t.status, "flagged_for_inspection": t.flagged_for_inspection, "alert_threshold": t.alert_threshold}

@router.delete("/by-id/{transformer_id_int}")
def delete_transformer(transformer_id_int: int, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.id == transformer_id_int).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    db.query(FrequencyRecord).filter(FrequencyRecord.transformer_id == t.transformer_id).delete()
    db.delete(t)
    db.commit()
    return {"status": "deleted"}

@router.get("/{tid}/history")
def get_history(tid: str, limit: int = 50, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    records = (db.query(FrequencyRecord)
               .filter(FrequencyRecord.transformer_id == tid)
               .order_by(FrequencyRecord.timestamp.desc())
               .limit(limit).all())
    return [
        {
            "id": r.id,
            "timestamp": r.timestamp.isoformat() + "Z",
            "frequencies": json.loads(r.frequencies),
            "magnitudes": json.loads(r.magnitudes),
            "fault_type": r.fault_type,
            "severity": r.severity,
            "is_anomaly": r.is_anomaly,
        }
        for r in records
    ]

@router.post("/{tid}/simulate")
def simulate_reading(tid: str, req: SimulateRequest, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.transformer_id == tid).first()
    if not t:
        raise HTTPException(404, "Transformer not found")

    freq = np.linspace(20, 2e6, 256).tolist()
    mag_arr = np.array(-20 * np.log10(np.abs(1 + 1j * np.array(freq) / 1e5)) + np.random.normal(0, 0.5, 256))

    if req.fault_type == "winding_deformation":
        mag_arr += 10 * np.exp(-((np.array(freq) - 5e4) ** 2) / (2 * 1e8))
    elif req.fault_type == "insulation_degradation":
        mag_arr -= 0.00001 * np.array(freq) / 1e4
    elif req.fault_type == "core_fault":
        mag_arr += 8 * np.sin(np.array(freq) / 1e4) * np.exp(-np.array(freq) / 5e5)

    result = predict(mag_arr.tolist())

    record = FrequencyRecord(
        transformer_id=tid,
        frequencies=json.dumps(freq),
        magnitudes=json.dumps(mag_arr.tolist()),
        fault_type=result["fault_type"],
        severity=result["severity"],
        is_anomaly=result["is_anomaly"],
    )
    db.add(record)

    if result["is_anomaly"]:
        t.status = "critical" if result["severity"] > 0.8 else "flagged"
    else:
        t.status = "normal"
    db.commit()

    return {"reading": result, "frequencies": freq, "magnitudes": mag_arr.tolist()}

@router.patch("/{tid}/flag")
def flag_transformer(tid: str, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.transformer_id == tid).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    t.flagged_for_inspection = not t.flagged_for_inspection
    db.commit()
    return {"flagged": t.flagged_for_inspection}

@router.patch("/{tid}/threshold")
def set_threshold(tid: str, threshold: float, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.transformer_id == tid).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    t.alert_threshold = threshold
    db.commit()
    return {"alert_threshold": t.alert_threshold}
