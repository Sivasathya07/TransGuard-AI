from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from app.models.database import get_db, Transformer, FrequencyRecord
from app.api.deps import get_current_admin
from app.ml.model import predict
from app.ml.simulator import simulate_random_reading
import json

router = APIRouter(prefix="/readings", tags=["readings"])

class ReadingInput(BaseModel):
    transformer_id: str
    frequencies: List[float]
    magnitudes: List[float]

def _severity_label(severity: float, is_anomaly: bool):
    if not is_anomaly:
        return None
    if severity > 0.8:
        return "high"
    if severity > 0.5:
        return "medium"
    return "low"

def _record_to_dict(r):
    return {
        "id": r.id,
        "frequency_data": {
            "frequencies": json.loads(r.frequencies),
            "magnitudes": json.loads(r.magnitudes),
        },
        "prediction": r.fault_type or "normal",
        "confidence": round(float(r.confidence or 0.0), 4),
        "severity": _severity_label(r.severity or 0.0, r.is_anomaly),
        "is_anomaly": r.is_anomaly,
        "timestamp": r.timestamp.isoformat() + "Z",
    }

@router.post("/ingest")
def ingest_reading(body: ReadingInput, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.transformer_id == body.transformer_id).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    result = predict(body.magnitudes)
    record = FrequencyRecord(
        transformer_id=body.transformer_id,
        frequencies=json.dumps(body.frequencies),
        magnitudes=json.dumps(body.magnitudes),
        fault_type=result["fault_type"],
        severity=result["severity"],
        confidence=result["confidence"],
        is_anomaly=result["is_anomaly"],
    )
    db.add(record)
    if result["is_anomaly"]:
        t.status = "critical" if result["severity"] > 0.8 else "flagged"
    else:
        t.status = "normal"
    db.commit()
    return {"reading_id": record.id, "result": result}

@router.post("/simulate/{transformer_id}")
def simulate_reading(transformer_id: int, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.id == transformer_id).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    sim = simulate_random_reading()
    result = predict(sim["magnitudes"])
    record = FrequencyRecord(
        transformer_id=t.transformer_id,
        frequencies=json.dumps(sim["frequencies"]),
        magnitudes=json.dumps(sim["magnitudes"]),
        fault_type=result["fault_type"],
        severity=result["severity"],
        confidence=result["confidence"],
        is_anomaly=result["is_anomaly"],
    )
    db.add(record)
    if result["is_anomaly"]:
        t.status = "critical" if result["severity"] > 0.8 else "flagged"
    else:
        t.status = "normal"
    db.commit()
    db.refresh(record)
    return _record_to_dict(record)

@router.get("/{transformer_id}/history")
def get_history(transformer_id: int, limit: int = 50, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.id == transformer_id).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    records = (db.query(FrequencyRecord)
               .filter(FrequencyRecord.transformer_id == t.transformer_id)
               .order_by(FrequencyRecord.timestamp.desc())
               .limit(limit).all())
    return [_record_to_dict(r) for r in records]

@router.get("/{transformer_id}/latest")
def get_latest(transformer_id: int, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    t = db.query(Transformer).filter(Transformer.id == transformer_id).first()
    if not t:
        raise HTTPException(404, "Transformer not found")
    r = (db.query(FrequencyRecord)
         .filter(FrequencyRecord.transformer_id == t.transformer_id)
         .order_by(FrequencyRecord.timestamp.desc())
         .first())
    if not r:
        raise HTTPException(404, "No readings found")
    return _record_to_dict(r)
