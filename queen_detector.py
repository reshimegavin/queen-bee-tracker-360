"""
Queen Bee Detection ML Inference Module.

Supports:
1. Existing Roboflow Workflow (`sandesh-b` / `general-segmentation-api-5`) via
   `inference_sdk.InferenceHTTPClient` when `ROBOFLOW_API_KEY` is configured in `.env`.
2. Local YOLOv8 model (`best.pt`) fallback when `ROBOFLOW_API_KEY` is not set.
"""

from __future__ import annotations

import base64
import logging
import os
import threading
import time
from functools import lru_cache
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from dotenv import load_dotenv
from inference_sdk import InferenceHTTPClient
from inference_sdk.http.errors import HTTPCallErrorError, HTTPClientError
from inference_sdk.http.utils.requests import deduct_api_key_from_string
from PIL import Image
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_WEIGHTS = BASE_DIR / "best.pt"
DEFAULT_ROBOFLOW_API_URL = "https://serverless.roboflow.com"
DEFAULT_ROBOFLOW_WORKSPACE = "sandesh-b"
DEFAULT_ROBOFLOW_WORKFLOW_ID = "general-segmentation-api-5"
_YOLO_LOCK = threading.Lock()

load_dotenv(BASE_DIR / ".env")

logger = logging.getLogger("queen_detector")
if not logger.handlers:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )


class InferenceBackendError(RuntimeError):
    """Structured inference error carrying a UI-safe category code."""

    def __init__(self, error_code: str, message: str):
        super().__init__(message)
        self.error_code = error_code
        self.message = message


def _get_roboflow_config() -> dict[str, str]:
    """Read Roboflow configuration from environment / `.env`."""
    load_dotenv(BASE_DIR / ".env", override=False)
    api_key = (os.getenv("ROBOFLOW_API_KEY") or "").strip()
    if api_key.lower() in {"your_roboflow_api_key", "your_api_key_here", "changeme"}:
        api_key = ""
    return {
        "api_key": api_key,
        "api_url": (os.getenv("ROBOFLOW_API_URL") or DEFAULT_ROBOFLOW_API_URL).strip(),
        "workspace": (os.getenv("ROBOFLOW_WORKSPACE") or DEFAULT_ROBOFLOW_WORKSPACE).strip(),
        "workflow_id": (os.getenv("ROBOFLOW_WORKFLOW_ID") or DEFAULT_ROBOFLOW_WORKFLOW_ID).strip(),
    }


def get_active_backend_info() -> dict[str, Any]:
    """Return active inference backend metadata without exposing secrets."""
    cfg = _get_roboflow_config()
    if cfg["api_key"]:
        return {
            "backend": "roboflow",
            "workspace": cfg["workspace"],
            "workflow_id": cfg["workflow_id"],
            "api_url": cfg["api_url"],
            "weights": None,
        }
    return {
        "backend": "yolov8",
        "workspace": None,
        "workflow_id": None,
        "api_url": None,
        "weights": DEFAULT_WEIGHTS.name,
    }


@lru_cache(maxsize=1)
def get_roboflow_client(api_url: str, api_key: str) -> InferenceHTTPClient:
    """Initialize and reuse a single Roboflow InferenceHTTPClient instance."""
    logger.info("Initializing Roboflow InferenceHTTPClient for %s", api_url)
    return InferenceHTTPClient(api_url=api_url, api_key=api_key)


@lru_cache(maxsize=1)
def load_model(weights_path: str | Path = DEFAULT_WEIGHTS) -> YOLO:
    """Load and cache the trained YOLOv8 model."""
    resolved = Path(weights_path)
    if not resolved.exists():
        raise FileNotFoundError(f"Model weights not found at: {resolved}")
    return YOLO(str(resolved))


def warm_up_backend(weights_path: str | Path = DEFAULT_WEIGHTS) -> dict[str, Any]:
    """Initialize the configured inference backend on application startup."""
    cfg = _get_roboflow_config()
    if cfg["api_key"]:
        get_roboflow_client(cfg["api_url"], cfg["api_key"])
        logger.info(
            "Roboflow workflow backend ready (workspace=%s, workflow=%s)",
            cfg["workspace"],
            cfg["workflow_id"],
        )
    else:
        model = load_model(weights_path)
        with _YOLO_LOCK:
            dummy = np.zeros((64, 64, 3), dtype=np.uint8)
            model.predict(source=dummy, conf=0.55, imgsz=960, save=False, verbose=False)
        logger.info(
            "ROBOFLOW_API_KEY not set in .env; using local YOLOv8 weights (%s)",
            Path(weights_path).name,
        )
    return get_active_backend_info()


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


def _find_prediction_containers(node: Any) -> tuple[list[dict[str, Any]], int | None, int | None]:
    """Locate prediction items and optional image dimensions inside a Roboflow workflow output."""
    found_preds: list[dict[str, Any]] = []
    img_w: int | None = None
    img_h: int | None = None

    def walk(obj: Any) -> None:
        nonlocal img_w, img_h
        if isinstance(obj, list):
            for item in obj:
                walk(item)
            return

        if not isinstance(obj, dict):
            return

        image_meta = obj.get("image")
        if isinstance(image_meta, dict):
            if isinstance(image_meta.get("width"), (int, float)):
                img_w = int(image_meta["width"])
            if isinstance(image_meta.get("height"), (int, float)):
                img_h = int(image_meta["height"])

        preds = obj.get("predictions")
        if isinstance(preds, list):
            for pred in preds:
                if isinstance(pred, dict):
                    found_preds.append(pred)
        elif isinstance(preds, dict):
            walk(preds)

        for key, val in obj.items():
            if key not in ("predictions", "image") and isinstance(val, (dict, list)):
                walk(val)

    walk(node)
    return found_preds, img_w, img_h


def _is_queen_prediction(class_name: str) -> bool:
    """Filter out explicitly non-queen classes while allowing queen / generic single-class labels."""
    lowered = class_name.strip().lower()
    if not lowered:
        return True
    if "queen" in lowered:
        return True
    if any(non_queen in lowered for non_queen in ("worker", "drone")):
        return False
    return True


def _parse_roboflow_workflow_response(
    raw_output: Any,
    confidence: float,
    image_width: int,
    image_height: int,
) -> list[dict[str, Any]]:
    """Parse Roboflow workflow output into normalized detection boxes and masks."""
    if not isinstance(raw_output, (list, dict)):
        raise InferenceBackendError(
            "invalid_response",
            f"Invalid inference response type from Roboflow: {type(raw_output).__name__}",
        )

    raw_preds, out_w, out_h = _find_prediction_containers(raw_output)
    eff_w = out_w or image_width
    eff_h = out_h or image_height

    detections: list[dict[str, Any]] = []
    for pred in raw_preds:
        try:
            conf_val = float(pred.get("confidence", 0.0))
        except (TypeError, ValueError):
            continue

        if conf_val < confidence:
            continue

        cls_name = str(pred.get("class") or pred.get("class_name") or "queen")
        if not _is_queen_prediction(cls_name):
            continue

        try:
            cls_id = int(pred.get("class_id", 0))
        except (TypeError, ValueError):
            cls_id = 0

        bbox: list[float] | None = None
        if isinstance(pred.get("bbox"), (list, tuple)) and len(pred["bbox"]) == 4:
            bbox = [float(v) for v in pred["bbox"]]
        elif all(k in pred for k in ("x", "y", "width", "height")):
            cx = float(pred["x"])
            cy = float(pred["y"])
            bw = float(pred["width"])
            bh = float(pred["height"])
            x1 = max(0.0, cx - bw / 2.0)
            y1 = max(0.0, cy - bh / 2.0)
            x2 = min(float(eff_w), cx + bw / 2.0)
            y2 = min(float(eff_h), cy + bh / 2.0)
            bbox = [x1, y1, x2, y2]
        elif all(k in pred for k in ("x1", "y1", "x2", "y2")):
            bbox = [
                float(pred["x1"]),
                float(pred["y1"]),
                float(pred["x2"]),
                float(pred["y2"]),
            ]

        mask_pts: list[list[float]] | None = None
        raw_points = pred.get("points") or pred.get("mask")
        if isinstance(raw_points, list) and len(raw_points) > 2:
            parsed_pts: list[list[float]] = []
            for pt in raw_points:
                if isinstance(pt, dict) and "x" in pt and "y" in pt:
                    parsed_pts.append([float(pt["x"]), float(pt["y"])])
                elif isinstance(pt, (list, tuple)) and len(pt) >= 2:
                    parsed_pts.append([float(pt[0]), float(pt[1])])
            if len(parsed_pts) > 2:
                mask_pts = parsed_pts
                if bbox is None:
                    xs = [p[0] for p in parsed_pts]
                    ys = [p[1] for p in parsed_pts]
                    bbox = [min(xs), min(ys), max(xs), max(ys)]

        if bbox is None:
            continue

        det: dict[str, Any] = {
            "id": len(detections) + 1,
            "class_id": cls_id,
            "class_name": cls_name,
            "confidence": conf_val,
            "bbox": bbox,
        }
        if mask_pts is not None:
            det["mask"] = mask_pts
        detections.append(det)

    return detections


def _annotate_frame_bgr(frame_bgr: np.ndarray, detections: list[dict[str, Any]]) -> np.ndarray:
    """Draw detections onto a BGR frame for upload preview downloads."""
    annotated = frame_bgr.copy()
    for det in detections:
        mask = det.get("mask")
        if mask and len(mask) > 2:
            pts = np.array(mask, dtype=np.int32).reshape((-1, 1, 2))
            overlay = annotated.copy()
            cv2.fillPoly(overlay, [pts], (35, 166, 245))
            annotated = cv2.addWeighted(overlay, 0.25, annotated, 0.75, 0)
            cv2.polylines(annotated, [pts], isClosed=True, color=(35, 166, 245), thickness=2)

        x1, y1, x2, y2 = [int(round(v)) for v in det["bbox"]]
        cv2.rectangle(annotated, (x1, y1), (x2, y2), (34, 197, 94), 3)
        label = f"{det['class_name']} {det['confidence']:.2f}"
        cv2.putText(
            annotated,
            label,
            (x1, max(20, y1 - 8)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.65,
            (35, 166, 245),
            2,
            cv2.LINE_AA,
        )
    return annotated


def _run_roboflow_inference(
    frame_bgr: np.ndarray,
    confidence: float,
    cfg: dict[str, str],
) -> tuple[list[dict[str, Any]], float]:
    """Call the configured Roboflow workflow and return normalized detections + latency ms."""
    client = get_roboflow_client(cfg["api_url"], cfg["api_key"])
    image_height, image_width = frame_bgr.shape[:2]

    t0 = time.perf_counter()
    try:
        raw_output = client.run_workflow(
            workspace_name=cfg["workspace"],
            workflow_id=cfg["workflow_id"],
            images={"image": frame_bgr},
            use_cache=False,
        )
    except HTTPCallErrorError as exc:
        safe_msg = deduct_api_key_from_string(
            f"Roboflow HTTP {exc.status_code}: {exc.api_message or exc.description}"
        )
        logger.exception("Roboflow HTTP error during workflow inference: %s", safe_msg)
        raise InferenceBackendError("roboflow_failed", safe_msg) from exc
    except HTTPClientError as exc:
        safe_msg = deduct_api_key_from_string(str(exc))
        logger.exception("Roboflow connection error during workflow inference: %s", safe_msg)
        raise InferenceBackendError("roboflow_failed", safe_msg) from exc
    except Exception as exc:
        safe_msg = deduct_api_key_from_string(str(exc))
        logger.exception("Unexpected Roboflow workflow error: %s", safe_msg)
        raise InferenceBackendError("roboflow_failed", safe_msg) from exc

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    detections = _parse_roboflow_workflow_response(
        raw_output=raw_output,
        confidence=confidence,
        image_width=image_width,
        image_height=image_height,
    )
    return detections, elapsed_ms


def predict_queen_bees(
    image_path: str | Path,
    confidence: float = 0.55,
    weights_path: str | Path = DEFAULT_WEIGHTS,
) -> dict[str, Any]:
    """
    Run Queen Bee detection on an image file using Roboflow workflow (if configured)
    or the preserved local YOLOv8 (`best.pt`) model fallback.
    """
    cfg = _get_roboflow_config()

    if cfg["api_key"]:
        frame_bgr = cv2.imread(str(image_path))
        if frame_bgr is None:
            raise ValueError(f"Could not read image file: {image_path}")
        image_height, image_width = frame_bgr.shape[:2]
        detections, elapsed_ms = _run_roboflow_inference(frame_bgr, confidence, cfg)
        annotated_bgr = _annotate_frame_bgr(frame_bgr, detections)
        model_inference_ms = elapsed_ms
        backend_name = "roboflow"
    else:
        model = load_model(weights_path)
        with Image.open(image_path) as img:
            image_width, image_height = img.size

        t0 = time.perf_counter()
        with _YOLO_LOCK:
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
        backend_name = "yolov8"

    success, encoded = cv2.imencode(".jpg", annotated_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    if not success:
        raise RuntimeError("Failed to encode annotated detection image.")
    annotated_b64 = base64.b64encode(encoded.tobytes()).decode("ascii")

    queen_count = len(detections)
    highest_confidence = max((d["confidence"] for d in detections), default=None)

    return {
        "status": "Queen Bee Detected" if queen_count > 0 else "No Queen Bee Detected",
        "backend": backend_name,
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

    Validates frame bytes, then runs the configured Roboflow workflow (if
    `ROBOFLOW_API_KEY` is set in `.env`) or falls back to local YOLOv8 (`best.pt`).
    """
    if not frame_bytes:
        raise InferenceBackendError("invalid_frame", "Received empty camera frame.")

    arr = np.frombuffer(frame_bytes, dtype=np.uint8)
    frame_bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame_bgr is None or frame_bgr.size == 0:
        raise InferenceBackendError("invalid_frame", "Invalid or corrupted JPEG camera frame.")

    image_height, image_width = frame_bgr.shape[:2]
    cfg = _get_roboflow_config()

    if cfg["api_key"]:
        detections, elapsed_ms = _run_roboflow_inference(frame_bgr, confidence, cfg)
        model_inference_ms = elapsed_ms
        backend_name = "roboflow"
    else:
        model = load_model(weights_path)
        t0 = time.perf_counter()
        with _YOLO_LOCK:
            results = model.predict(
                source=frame_bgr,
                conf=confidence,
                imgsz=960,
                save=False,
                verbose=False,
            )
        elapsed_ms = (time.perf_counter() - t0) * 1000.0

        result = results[0]
        detections = _extract_detections(result)
        speed_info = getattr(result, "speed", None) or {}
        model_inference_ms = float(speed_info.get("inference", elapsed_ms))
        backend_name = "yolov8"

    queen_count = len(detections)
    highest_confidence = max((d["confidence"] for d in detections), default=None)

    return {
        "status": "Queen Bee detected" if queen_count > 0 else "No Queen Bee detected.",
        "backend": backend_name,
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
