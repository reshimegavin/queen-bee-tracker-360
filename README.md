# Queen Honey Bee Detection using YOLOv8

A computer vision project for detecting the **queen honey bee** from images and live webcam/video input using a custom-trained **YOLOv8 object detection model**.

The project uses a dataset prepared with **Roboflow**, trains a YOLOv8 model using **Ultralytics**, and provides Python scripts for training, image prediction, and application/webcam-based inference.

---

## Project Overview

Identifying the queen bee is an important task in honey bee colony monitoring. The queen can be difficult to locate because she is surrounded by worker bees and may appear at different angles, scales, and lighting conditions.

This project aims to automate queen bee detection using deep-learning-based object detection.

### Main objectives

- Detect the queen honey bee automatically.
- Draw a bounding box around the detected queen.
- Display the model confidence score.
- Support image-based inference.
- Support live webcam detection through the application.
- Provide a reusable trained YOLOv8 model.
- Create a foundation for future automated beehive monitoring systems.

---

## Features

- Custom YOLOv8 object detection model.
- Queen honey bee detection from images.
- Bounding-box visualization.
- Confidence score for each detection.
- Live webcam inference.
- Python-based training and prediction scripts.
- Roboflow-compatible YOLOv8 dataset.
- Streamlit-based application support.
- Trained model included as `best.pt`.
- Easy local setup.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Main programming language |
| YOLOv8 | Object detection model |
| Ultralytics | YOLO training and inference framework |
| PyTorch | Deep learning backend |
| OpenCV | Image/video processing |
| Roboflow | Dataset preparation and annotation |
| Streamlit | Interactive application/webcam interface |
| NumPy | Numerical operations |
| Pillow | Image processing |

---

## Project Architecture

```text
Input Image / Webcam
        |
        v
Image / Video Capture
        |
        v
YOLOv8 Model
        |
        v
Queen Bee Detection
        |
        +-------------------+
        |                   |
        v                   v
Bounding Box          Confidence Score
        |                   |
        +---------+---------+
                  |
                  v
        Detection Result
```

---

## Repository Structure

```text
queen-honey-bee-detection/
│
├── app.py                  # Application / webcam interface
├── predict_queen.py        # Image prediction script
├── train_queen.py          # YOLOv8 training script
├── best.pt                 # Trained YOLOv8 model
├── yolov8n.pt              # Base YOLOv8 Nano model
├── data.yaml               # Dataset configuration
├── image.jpg               # Sample input image
├── requirements.txt        # Python dependencies
├── README.md               # Project documentation
│
├── train/                  # Training dataset
├── test/                   # Test dataset
│
└── runs/                   # YOLO training/prediction outputs
```

> `runs/` contains generated experiment outputs and can be excluded from Git using `.gitignore`.

---

# Dataset

## Dataset Source

The dataset was prepared using **Roboflow** and exported in **YOLOv8 format**.

The dataset contains annotated images of honey bees with the queen bee identified as the target object.

The exported dataset structure follows the YOLO object-detection format:

```text
dataset/
│
├── train/
│   ├── images/
│   └── labels/
│
├── valid/
│   ├── images/
│   └── labels/
│
├── test/
│   ├── images/
│   └── labels/
│
└── data.yaml
```

### Annotation format

YOLO annotations are stored as text files.

Each annotation generally follows:

```text
class_id center_x center_y width height
```

The coordinates are normalized between `0` and `1`.

---

# Model

## YOLOv8

This project uses **YOLOv8** for object detection.

YOLO (You Only Look Once) performs object detection by predicting object locations and classes in a single forward pass.

For this project, a YOLOv8 Nano model was used as the base model because it provides a good balance between:

- Detection speed
- Model size
- Computational requirements
- Real-time inference capability

The trained model is saved as:

```text
best.pt
```

---

# Training

The model was trained using the Ultralytics YOLO framework.

A typical training command is:

```bash
yolo detect train model=yolov8n.pt data=data.yaml epochs=100 imgsz=640
```

The exact training configuration can be found in the training script and generated YOLO experiment results.

### Training pipeline

```text
Roboflow Dataset
       |
       v
YOLOv8 Dataset Format
       |
       v
data.yaml
       |
       v
YOLOv8n Base Model
       |
       v
Model Training
       |
       v
Validation
       |
       v
best.pt
```

---

# Model Performance

One of the recorded validation results from the trained model was approximately:

| Metric | Result |
|---|---:|
| Precision | 0.976 |
| Recall | 0.910 |
| mAP@50 | 0.949 |
| mAP@50-95 | 0.780 |

These values are from the recorded training/validation run and can vary depending on the dataset split, training configuration, image preprocessing, and environment.

### Metric explanation

**Precision**

Measures how many of the predicted detections were correct.

```text
Precision = True Positives / (True Positives + False Positives)
```

**Recall**

Measures how many of the actual target objects were successfully detected.

```text
Recall = True Positives / (True Positives + False Negatives)
```

**mAP@50**

Mean Average Precision at an Intersection over Union (IoU) threshold of 0.50.

**mAP@50-95**

Mean Average Precision averaged over IoU thresholds from 0.50 to 0.95.

---

# Installation

## 1. Clone the repository

```bash
git clone https://github.com/sandeshbnyak/queen-honey-bee-detection.git
```

Move into the project directory:

```bash
cd queen-honey-bee-detection
```

---

## 2. Create a virtual environment

Windows:

```bash
python -m venv venv
```

Activate it:

```bash
venv\Scripts\activate
```

For PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

---

## 3. Install dependencies

```bash
pip install -r requirements.txt
```

If a requirements file is not available or needs to be recreated, the main packages include:

```bash
pip install ultralytics opencv-python streamlit pillow numpy
```

---

# Image Prediction

The project includes a prediction script:

```text
predict_queen.py
```

A typical command is:

```bash
python predict_queen.py image.jpg --weights best.pt --conf 0.55
```

### Parameters

| Parameter | Description |
|---|---|
| `image.jpg` | Input image |
| `--weights best.pt` | Trained YOLO model |
| `--conf 0.55` | Minimum confidence threshold |

Example:

```bash
python predict_queen.py image.jpg --weights best.pt --conf 0.55
```

The model detects the queen and produces a bounding box around the detected object.

Prediction results are generally stored in a YOLO-generated output directory such as:

```text
runs/predict/
```

---

# Live Webcam Detection

The project also includes an application for live detection.

Run:

```bash
streamlit run app.py
```

The application can be used to:

1. Start the application.
2. Access the webcam.
3. Capture live frames.
4. Pass frames to the YOLOv8 model.
5. Detect the queen bee.
6. Display the bounding box.
7. Display the confidence score.

---

# Example Detection Workflow

```text
Webcam
   |
   v
Capture Frame
   |
   v
Resize / Preprocess
   |
   v
YOLOv8 Inference
   |
   v
Queen Detected?
   |
   +---- No ----> Continue Camera Feed
   |
   +---- Yes
          |
          v
   Bounding Box
          |
          v
   Confidence Score
          |
          v
   Display Result
```

---

# Confidence Threshold

The confidence threshold controls how confident the model must be before displaying a detection.

For example:

```bash
--conf 0.55
```

means detections below approximately 55% confidence are filtered out.

A lower threshold can detect more possible queens but may increase false positives.

A higher threshold can reduce false positives but may miss difficult detections.

The best threshold should be selected based on real-world testing.

---

# Training Hardware

The model was trained using a GPU-enabled environment.

A recorded training environment included:

```text
GPU: NVIDIA Tesla T4
CUDA-enabled PyTorch
Python 3.12
Ultralytics YOLO
```

GPU training is recommended for faster model training.

For inference, the model can also be run on a CPU, although real-time webcam performance may be slower depending on the hardware.

---

# Model Files

## `best.pt`

This is the custom-trained model produced from the project training process.

Use it for inference:

```bash
python predict_queen.py image.jpg --weights best.pt
```

## `yolov8n.pt`

This is the YOLOv8 Nano base/pretrained model used as the starting point for training.

---

# Application

The project is designed to be extended into a practical honey bee monitoring application.

Possible application flow:

```text
Camera
   |
   v
Honey Bee Colony
   |
   v
Frame Capture
   |
   v
Queen Detection
   |
   v
Bounding Box + Confidence
   |
   v
Monitoring Dashboard
```

---

# Real-World Applications

The system can potentially be used for:

- Beehive monitoring
- Queen bee identification
- Apiary management
- Automated hive inspection
- Beekeeping assistance
- Research and educational demonstrations
- Computer vision research
- Smart agriculture
- Future automated colony-health monitoring

---

# Limitations

The model may not perform equally well in every environment.

Potential challenges include:

- Poor lighting
- Motion blur
- Occlusion by worker bees
- Very small queen bee appearance
- Different bee species or breeds
- Different camera angles
- Crowded hive frames
- Background similarity
- Low-resolution images
- Unusual queen bee poses

The model should therefore be tested with images captured under real-world conditions before being used for critical hive-management decisions.

---

# Future Improvements

Possible future development includes:

### 1. Improved dataset

Increase the number and diversity of training images.

Include:

- Different hive environments
- Different lighting conditions
- Different camera resolutions
- Different queen positions
- Different bee colonies
- More occluded examples

### 2. Real-time optimization

Optimize the model for faster inference using:

- YOLO model optimization
- ONNX
- TensorRT
- Edge AI hardware

### 3. Queen tracking

Add object tracking to maintain the identity of the queen across video frames.

### 4. Hive monitoring dashboard

Create a dashboard showing:

- Queen detected/not detected
- Detection confidence
- Detection count
- Timestamp
- Camera feed
- Historical observations

### 5. Mobile or edge deployment

The system could potentially be deployed on:

- Raspberry Pi
- NVIDIA Jetson
- Edge AI devices
- Android/mobile applications

### 6. Multi-class bee detection

Future versions could detect:

```text
Queen Bee
Worker Bee
Drone Bee
```

This could provide more detailed colony analysis.

---

# Results

The trained model successfully demonstrated queen bee detection with strong validation performance in the recorded experiment.

Example recorded validation metrics:

```text
Precision:    0.976
Recall:       0.910
mAP@50:       0.949
mAP@50-95:    0.780
```

The model was also tested for image inference and produced queen detections with bounding boxes and confidence scores.

---

# Troubleshooting

## `ModuleNotFoundError`

Install the required packages:

```bash
pip install -r requirements.txt
```

Or:

```bash
pip install ultralytics opencv-python streamlit pillow numpy
```

---

## Webcam is not opening

Check that:

- The webcam is connected.
- No other application is using the camera.
- Camera permissions are enabled in Windows.
- The correct camera index is being used.

---

## Model file not found

Make sure:

```text
best.pt
```

is located in the project directory or provide its correct path.

Example:

```bash
python predict_queen.py image.jpg --weights best.pt
```

---

## GitHub rejects a large file

GitHub has file-size restrictions. If a future version of the project contains very large datasets or model files, consider using **Git LFS** for large binary files or hosting the dataset separately.

---

# Ethical and Practical Considerations

This project is intended for research, educational, and assisted-monitoring purposes.

Computer vision predictions should not be treated as a replacement for experienced beekeeping inspection. Model performance depends strongly on the quality and diversity of the training data.

---

# Author

**Sandesh B. Nayak**

GitHub:

https://github.com/sandeshbnyak

Project:

https://github.com/sandeshbnyak/queen-honey-bee-detection

---

# Acknowledgements

- Ultralytics YOLO for the object detection framework.
- Roboflow for dataset preparation and annotation workflow.
- PyTorch for the deep learning framework.
- OpenCV for computer vision functionality.
- Streamlit for application development.

---

# License

This project can be released under the **MIT License**.

If you use this project, dataset, or trained model, make sure that the corresponding dataset and third-party resources are used according to their original licenses and terms.

---

## Quick Start

```bash
git clone https://github.com/sandeshbnyak/queen-honey-bee-detection.git

cd queen-honey-bee-detection

python -m venv venv

venv\Scripts\activate

pip install -r requirements.txt

python predict_queen.py image.jpg --weights best.pt --conf 0.55
```

For the Streamlit application:

```bash
streamlit run app.py
```

---

## Project Status

**Status: Completed prototype / working detection system**

The project currently provides a trained YOLOv8 model, image prediction functionality, and an application workflow for queen honey bee detection. Further improvements can focus on dataset expansion, real-time performance, tracking, and deployment to edge devices.
