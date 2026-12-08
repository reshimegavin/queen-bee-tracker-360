"""
Run queen-only inference with a high confidence bar so non-queen
images are less likely to produce a queen detection.
"""

import argparse
from pathlib import Path

from ultralytics import YOLO


def main():
    parser = argparse.ArgumentParser(description="Detect queen bees only")
    parser.add_argument(
        "source",
        help="Image/video/folder path, or webcam index (e.g. 0)",
    )
    parser.add_argument(
        "--weights",
        default="runs/queen/detect/weights/best.pt",
        help="Path to trained weights",
    )
    parser.add_argument(
        "--conf",
        type=float,
        default=0.55,
        help="Confidence threshold (higher = fewer false queens)",
    )
    parser.add_argument(
        "--iou",
        type=float,
        default=0.45,
        help="NMS IoU threshold",
    )
    args = parser.parse_args()

    weights = Path(args.weights)
    if not weights.exists():
        raise SystemExit(
            f"Weights not found: {weights}\n"
            "Train first:  python train_queen.py"
        )

    model = YOLO(str(weights))
    results = model.predict(
        source=args.source,
        conf=args.conf,
        iou=args.iou,
        imgsz=640,
        save=True,
        project="runs/queen",
        name="predict",
        exist_ok=True,
        classes=[0],  # queen only
    )

    for r in results:
        n = 0 if r.boxes is None else len(r.boxes)
        print(f"{r.path}: {'queen detected' if n else 'no queen'} ({n} box(es))")


if __name__ == "__main__":
    main()
