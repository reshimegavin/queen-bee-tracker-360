"""
Train a single-class YOLOv8 model for queen bee detection only.
Negative images (no queen labels) stay in the dataset to reduce false positives.
"""

from ultralytics import YOLO


def main():
    model = YOLO("yolov8n.pt")  # swap to yolov8s.pt for higher accuracy

    model.train(
        data="data.yaml",
        epochs=100,
        imgsz=640,
        batch=16,
        project="runs/queen",
        name="detect",
        exist_ok=True,
        # Prefer precision over recall: fewer wrong "queen" boxes
        patience=25,
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        degrees=10.0,
        translate=0.1,
        scale=0.5,
        fliplr=0.5,
        mosaic=1.0,
        close_mosaic=10,
    )

    # Evaluate on val (includes many negatives → watch false positives)
    model.val(data="data.yaml", split="val")


if __name__ == "__main__":
    main()
