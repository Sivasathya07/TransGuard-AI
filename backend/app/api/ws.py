from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.websocket_manager import manager
from app.ml.model import predict_batch
from app.ml.simulator import simulate_random_reading
from app.models.database import SessionLocal, Transformer, FrequencyRecord
import json, asyncio, random

router = APIRouter()

# Global prediction loop — runs ONCE regardless of how many clients are connected
_loop_running = False

async def global_prediction_loop():
    """Single prediction loop shared across ALL WebSocket connections."""
    global _loop_running
    if _loop_running:
        return
    _loop_running = True

    while manager.active_connections:
        await asyncio.sleep(10)  # every 10 seconds
        if not manager.active_connections:
            break

        db = SessionLocal()
        try:
            all_transformers = db.query(Transformer).all()
            if not all_transformers:
                continue

            # Only 5 transformers per tick — much lighter
            batch = random.sample(all_transformers, min(5, len(all_transformers)))
            sims = [simulate_random_reading() for _ in batch]
            results = predict_batch([s["magnitudes"] for s in sims])

            readings_out = []
            records = []
            for t, sim, result in zip(batch, sims, results):
                records.append(FrequencyRecord(
                    transformer_id=t.transformer_id,
                    frequencies="[]",   # skip storing huge arrays — saves DB space & write time
                    magnitudes=json.dumps(sim["magnitudes"]),
                    fault_type=result["fault_type"],
                    severity=result["severity"],
                    confidence=result["confidence"],
                    is_anomaly=result["is_anomaly"],
                ))
                if result["is_anomaly"]:
                    t.status = "critical" if result["severity"] > 0.8 else "flagged"
                else:
                    t.status = "normal"

                readings_out.append({
                    "transformer_id": t.id,
                    "transformer_name": t.name,
                    "transformer_ref": t.transformer_id,
                    "fault_type": result["fault_type"],
                    "confidence": round(result["confidence"] * 100, 1),
                    "severity": result["severity"],
                    "is_anomaly": result["is_anomaly"],
                    "status": t.status,
                })

            db.add_all(records)
            db.commit()

            # Broadcast once to ALL connected clients
            await manager.broadcast({
                "type": "realtime_update",
                "readings": readings_out,
                "transformers": [
                    {"id": t.id, "name": t.name,
                     "transformer_id": t.transformer_id, "status": t.status}
                    for t in all_transformers
                ],
            })
        except Exception as e:
            print(f"Prediction loop error: {e}")
        finally:
            db.close()

    _loop_running = False


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    # Start the shared loop only if not already running
    asyncio.create_task(global_prediction_loop())
    try:
        # Just keep connection alive — prediction is handled by global loop
        while True:
            await asyncio.sleep(30)
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
