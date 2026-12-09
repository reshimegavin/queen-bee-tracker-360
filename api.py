"""
Thin FastAPI integration layer for Smart Electric Smoker with Hive Monitoring System
(Queen Bee Tracker 360).

Exposes the preserved YOLOv8 Queen Bee detection module (`queen_detector.py`)
over HTTP (`/api/detect`) and persistent low-latency WebSocket (`/ws/live-detect`)
without altering the underlying ML logic or model configuration.
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError

from queen_detector import (
    DEFAULT_WEIGHTS,
    InferenceBackendError,
    get_active_backend_info,
    load_model,
    predict_queen_bees,
    predict_queen_bees_frame,
    warm_up_backend,
)

logger = logging.getLogger("queen_api")

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Pre-warm the active inference backend (Roboflow workflow or YOLOv8 fallback) on startup."""
    warm_up_backend(DEFAULT_WEIGHTS)
    yield


app = FastAPI(
    title="Smart Electric Smoker with Hive Monitoring System API",
    description="Thin API integration layer around the preserved YOLOv8 Queen Bee detector.",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    """Verify API availability and report the active inference backend."""
    info = get_active_backend_info()
    classes = {0: "queen"}
    if info["backend"] == "yolov8":
        model = load_model(DEFAULT_WEIGHTS)
        classes = getattr(model, "names", classes)
    return {
        "status": "ok",
        "model_loaded": True,
        "backend": info["backend"],
        "workspace": info["workspace"],
        "workflow_id": info["workflow_id"],
        "weights": info["weights"],
        "classes": classes,
        "live_ws": "/ws/live-detect",
    }


@app.post("/api/detect")
async def detect_queen_bee(
    file: UploadFile = File(...),
    confidence: float = Form(0.55),
):
    """Accept an uploaded image and run the preserved YOLOv8 Queen Bee inference."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No image file provided.")

    ext = Path(file.filename).suffix.lower() or ".jpg"
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP image.",
        )

    clamped_conf = max(0.10, min(1.00, float(confidence)))
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            tmp.write(raw_bytes)
            tmp_path = tmp.name

        try:
            with Image.open(tmp_path) as img:
                if img.mode not in ("RGB", "L"):
                    rgb_img = img.convert("RGB")
                    rgb_img.save(tmp_path)
        except UnidentifiedImageError as exc:
            raise HTTPException(status_code=400, detail="Invalid or corrupted image file.") from exc

        try:
            result = predict_queen_bees(tmp_path, confidence=clamped_conf)
        except InferenceBackendError as exc:
            status_code = 400 if exc.error_code == "invalid_frame" else 502
            raise HTTPException(status_code=status_code, detail=exc.message) from exc
        result["filename"] = file.filename
        return result
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@app.websocket("/ws/live-detect")
async def live_detect_websocket(websocket: WebSocket):
    """
    Persistent minimum-latency WebSocket for live camera Queen Bee detection.

    Implements a strict 1-slot latest-frame-first design:
    - Only one inference call runs at a time.
    - While inference is busy, incoming frames overwrite the single latest slot
      so outdated frames are discarded and never build a queue.
    """
    await websocket.accept()
    backend_info = get_active_backend_info()
    await websocket.send_json({"type": "ready", **backend_info})

    latest_frame: bytes | None = None
    confidence = 0.55
    frame_ready = asyncio.Event()
    closed = False
    processed_frames = 0

    async def inference_worker():
        nonlocal latest_frame, processed_frames
        while not closed:
            await frame_ready.wait()
            frame_ready.clear()

            frame_bytes = latest_frame
            latest_frame = None
            if frame_bytes is None:
                continue

            try:
                result = await asyncio.to_thread(
                    predict_queen_bees_frame,
                    frame_bytes,
                    confidence,
                )
                processed_frames += 1
                if processed_frames == 1 or processed_frames % 15 == 0 or result["queen_count"] > 0:
                    logger.info(
                        "Live frame #%d (%dx%d, %s): queen_count=%d, conf=%s, %.1f ms",
                        processed_frames,
                        result["image_width"],
                        result["image_height"],
                        result["backend"],
                        result["queen_count"],
                        result["highest_confidence"],
                        result["inference_time_ms"],
                    )
                result["type"] = "result"
                await websocket.send_json(result)
            except WebSocketDisconnect:
                break
            except InferenceBackendError as exc:
                logger.warning("Live inference error (%s): %s", exc.error_code, exc.message)
                try:
                    await websocket.send_json(
                        {
                            "type": "error",
                            "error_code": exc.error_code,
                            "detail": exc.message,
                        }
                    )
                except Exception:
                    break
            except Exception as exc:  # pragma: no cover - defensive runtime guard
                logger.exception("Unexpected live inference error")
                try:
                    await websocket.send_json(
                        {
                            "type": "error",
                            "error_code": "inference_error",
                            "detail": f"Inference error: {exc}",
                        }
                    )
                except Exception:
                    break

    worker_task = asyncio.create_task(inference_worker())

    try:
        while True:
            message = await websocket.receive()
            if message.get("type") == "websocket.disconnect":
                break

            if "bytes" in message and message["bytes"] is not None:
                # Overwrite single-slot mailbox so older unconsumed frames are dropped
                latest_frame = message["bytes"]
                frame_ready.set()
            elif "text" in message and message["text"] is not None:
                try:
                    payload = json.loads(message["text"])
                    if isinstance(payload, dict) and payload.get("type") == "config":
                        raw_conf = float(payload.get("confidence", confidence))
                        confidence = max(0.10, min(1.00, raw_conf))
                except (ValueError, TypeError):
                    pass
    except WebSocketDisconnect:
        pass
    finally:
        closed = True
        frame_ready.set()
        worker_task.cancel()
        try:
            await worker_task
        except asyncio.CancelledError:
            pass


if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    images_dir = FRONTEND_DIST / "images"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")
    if images_dir.exists():
        app.mount("/images", StaticFiles(directory=str(images_dir)), name="images")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(
            str(FRONTEND_DIST / "index.html"),
            headers={"Cache-Control": "no-store, max-age=0"},
        )
