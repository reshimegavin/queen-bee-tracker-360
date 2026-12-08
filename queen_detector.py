"""
Queen Bee Detection ML Inference Module.

Extracted cleanly from the original application while preserving the exact
YOLOv8 model loading, preprocessing, and inference logic (`best.pt`).
"""

from __future__ import annotations

import base64
import time
from functools import lru_cache
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from PIL import Image
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_WEIGHTS = BASE_DIR / "best.pt"


@lru_cache(maxsize=1)
def load_model(weights_path: str | Path = DEFAULT_WEIGHTS) -> YOLO:
    """Load and cache the trained YOLOv8 model."""
    resolved = Path(weights_path)
    if not resolved.exists():
        raise FileNotFoundError(f"Model weights not found at: {resolved}")
    return YOLO(str(resolved))


def _extract_detections(result: Any) -> list[dict[str, Any]]:
    """Extract detections (bounding boxes and optional masks) from a YOLO result."""
    boxes = result.boxes
    masks = getattr(result, "masks", None)
    mask_xy = getattr(masks, "xy", None) if masks is not None else None

    detections: list[dict[str, Any]] = []
    if boxes is not None and len(boxes) > 0:
        names = getattr(result, "names", {0: "queen"}) or {0: "queen"}
        for idx, box in enumerate(boxes):
            conf_val = float(box.conf.item() if hasattr(box.conf, "item") else box.conf)
            cls_id = int(box.cls[0].item() if hasattr(box.cls, "item") else box.cls[0])
            xyxy = [float(coord) for coord in box.xyxy[0].tolist()]

            det: dict[str, Any] = {
                "id": idx + 1,
                "class_id": cls_id,
                "class_name": str(names.get(cls_id, "queen")),
                "confidence": conf_val,
                "bbox": xyxy,  # [x1, y1, x2, y2] in image pixel coordinates
            }
            if mask_xy is not None and idx < len(mask_xy):
                poly = mask_xy[idx]
                det["mask"] = [[float(pt[0]), float(pt[1])] for pt in poly.tolist()]
            detections.append(det)

    return detections


def predict_queen_bees(
    image_path: str | Path,
    confidence: float = 0.55,
    weights_path: str | Path = DEFAULT_WEIGHTS,
) -> dict[str, Any]:
    """
    Run Queen Bee detection on an image file using the preserved YOLOv8 model.

    Uses the exact `model.predict(source=..., conf=confidence, save=False)` call
    and returns actual detections, confidence scores, inference timing, and the
    Ultralytics-annotated image.
    """
    model = load_model(weights_path)

    with Image.open(image_path) as img:
        image_width, image_height = img.size

    t0 = time.perf_counter()
    results = model.predict(
        source=str(image_path),
        conf=confidence,
        save=False,
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    result = results[0]
    annotated_bgr = result.plot()
    detections = _extract_detections(result)

    speed_info = getattr(result, "speed", None) or {}
    model_inference_ms = float(speed_info.get("inference", elapsed_ms))

    success, encoded = cv2.imencode(".jpg", annotated_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    if not success:
        raise RuntimeError("Failed to encode annotated detection image.")
    annotated_b64 = base64.b64encode(encoded.tobytes()).decode("ascii")

    queen_count = len(detections)
    highest_confidence = max((d["confidence"] for d in detections), default=None)

    return {
        "status": "Queen Bee Detected" if queen_count > 0 else "No Queen Bee Detected",
        "detected": queen_count > 0,
        "queen_count": queen_count,
        "highest_confidence": highest_confidence,
        "confidence_threshold": confidence,
        "inference_time_ms": round(model_inference_ms, 2),
        "total_time_ms": round(elapsed_ms, 2),
        "image_width": image_width,
        "image_height": image_height,
        "detections": detections,
        "annotated_image": f"data:image/jpeg;base64,{annotated_b64}",
    }


def predict_queen_bees_frame(
    frame_bytes: bytes,
    confidence: float = 0.55,
    weights_path: str | Path = DEFAULT_WEIGHTS,
) -> dict[str, Any]:
    """
    Low-latency in-memory inference for live camera JPEG frames.

    Calls the exact preserved YOLOv8 model without temporary disk writes or
    redundant full-frame JPEG re-encoding so live overlays update immediately.
    """
    model = load_model(weights_path)

    arr = np.frombuffer(frame_bytes, dtype=np.uint8)
    frame_bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame_bgr is None:
        raise ValueError("Invalid JPEG camera frame.")

    image_height, image_width = frame_bgr.shape[:2]

    t0 = time.perf_counter()
    results = model.predict(
        source=frame_bgr,
        conf=confidence,
        save=False,
        verbose=False,
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    result = results[0]
    detections = _extract_detections(result)

    speed_info = getattr(result, "speed", None) or {}
    model_inference_ms = float(speed_info.get("inference", elapsed_ms))

    queen_count = len(detections)
    highest_confidence = max((d["confidence"] for d in detections), default=None)

    return {
        "status": "Queen Bee Detected" if queen_count > 0 else "No Queen Bee detected.",
        "detected": queen_count > 0,
        "queen_count": queen_count,
        "highest_confidence": highest_confidence,
        "confidence_threshold": confidence,
        "inference_time_ms": round(model_inference_ms, 2),
        "total_time_ms": round(elapsed_ms, 2),
        "image_width": image_width,
        "image_height": image_height,
        "detections": detections,
        "timestamp_ms": int(time.time() * 1000),
    }
