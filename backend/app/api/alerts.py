from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.models.database import get_db, FrequencyRecord, Transformer
from app.api.deps import get_current_admin
import time

router = APIRouter(prefix="/alerts", tags=["alerts"])

# Simple in-memory cache — avoids hitting DB on every poll
_cache: dict = {"data": None, "ts": 0}
CACHE_TTL = 8  # seconds

@router.get("/")
def get_alerts(limit: int = 100, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    global _cache
    now = time.time()
    if _cache["data"] is not None and (now - _cache["ts"]) < CACHE_TTL:
        return _cache["data"]

    records = (db.query(FrequencyRecord)
               .filter(FrequencyRecord.is_anomaly == True)
               .order_by(FrequencyRecord.timestamp.desc())
               .limit(limit).all())
    result = []
    for r in records:
        t = db.query(Transformer).filter(Transformer.transformer_id == r.transformer_id).first()
        sev_val = r.severity or 0
        severity_label = "high" if sev_val > 0.8 else "medium" if sev_val > 0.5 else "low"
        result.append({
            "id": r.id,
            "transformer_id": r.transformer_id,
            "transformer_name": t.name if t else r.transformer_id,
            "fault_type": r.fault_type or "unknown",
            "severity": severity_label,
            "message": f"Fault detected: {(r.fault_type or 'unknown').replace('_', ' ')} on {t.name if t else r.transformer_id}",
            "is_read": False,
            "timestamp": r.timestamp.isoformat() + "Z",
        })
    _cache = {"data": result, "ts": now}
    return result

@router.get("/stats")
def get_alert_stats(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    total_faults = db.query(FrequencyRecord).filter(FrequencyRecord.is_anomaly == True).count()
    high = db.query(FrequencyRecord).filter(FrequencyRecord.is_anomaly == True, FrequencyRecord.severity > 0.8).count()
    medium = db.query(FrequencyRecord).filter(FrequencyRecord.is_anomaly == True, FrequencyRecord.severity > 0.5, FrequencyRecord.severity <= 0.8).count()
    low = db.query(FrequencyRecord).filter(FrequencyRecord.is_anomaly == True, FrequencyRecord.severity <= 0.5).count()
    return {"total": total_faults, "high": high, "medium": medium, "low": low}
