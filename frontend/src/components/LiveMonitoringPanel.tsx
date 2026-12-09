import { useCallback, useEffect, useRef, useState } from "react";
import {
  Video,
  VideoOff,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Clock,
  Activity,
  Gauge,
  Layers,
  Award,
  Radio,
  WifiOff,
  Camera,
} from "lucide-react";

type CameraStatus =
  | "Idle"
  | "Connecting"
  | "Live"
  | "Analyzing"
  | "Paused"
  | "Camera unavailable";

type InferenceStatus =
  | "Waiting for camera"
  | "Connecting to inference backend"
  | "Backend unavailable"
  | "Sending frame"
  | "Waiting for Roboflow"
  | "Waiting for YOLOv8"
  | "Queen Bee detected"
  | "No Queen Bee detected."
  | "Roboflow request failed"
  | "Invalid inference response";

interface LiveDetectionBox {
  id: number;
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: [number, number, number, number];
  mask?: [number, number][];
}

interface LiveInferenceMessage {
  type: "ready" | "result" | "error";
  backend?: "roboflow" | "yolov8";
  workspace?: string | null;
  workflow_id?: string | null;
  weights?: string | null;
  status?: string;
  detected?: boolean;
  queen_count?: number;
  highest_confidence?: number | null;
  confidence_threshold?: number;
  inference_time_ms?: number;
  total_time_ms?: number;
  image_width?: number;
  image_height?: number;
  detections?: LiveDetectionBox[];
  timestamp_ms?: number;
  error_code?: string;
  detail?: string;
}

const INITIAL_INFERENCE_INTERVAL_MS = 500; // Start at 2 FPS (within 1-3 FPS range)
const MIN_INFERENCE_INTERVAL_MS = 333; // Up to ~3 FPS when backend keeps up
const MAX_INFERENCE_INTERVAL_MS = 1500;
const IN_FLIGHT_TIMEOUT_MS = 15000;

function isVirtualCamera(label: string): boolean {
  return /obs|virtual|snap camera|manycam|droidcam|iriun|epoccam/i.test(label);
}

function isBuiltInHpOrIntegratedCamera(label: string): boolean {
  return /hp\s*true\s*vision|truevision|integrated|built-in|internal|laptop|webcam/i.test(
    label
  );
}

function pickPreferredBuiltInCamera(videoInputs: MediaDeviceInfo[]): MediaDeviceInfo | undefined {
  if (videoInputs.length === 0) return undefined;
  const hpOrBuiltIn = videoInputs.find(
    (d) => d.label && isBuiltInHpOrIntegratedCamera(d.label) && !isVirtualCamera(d.label)
  );
  if (hpOrBuiltIn) return hpOrBuiltIn;

  const nonVirtual = videoInputs.find((d) => !d.label || !isVirtualCamera(d.label));
  return nonVirtual ?? videoInputs[0];
}

function formatCameraError(err: unknown): string {
  if (err instanceof DOMException) {
    switch (err.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return "Camera permission was denied. Allow camera access in your browser address bar and try again.";
      case "NotFoundError":
      case "DevicesNotFoundError":
        return "No camera was found. Ensure your HP True Vision HD Camera is enabled and not disabled in Windows privacy settings.";
      case "NotReadableError":
      case "TrackStartError":
        return "The camera is already in use by another application (such as Camera, Zoom, or Teams). Close the other app and try again.";
      case "OverconstrainedError":
        return "The requested camera resolution or frame rate is unsupported on this device.";
      default:
        return `Camera error (${err.name}): ${err.message}`;
    }
  }
  if (err instanceof Error) {
    return `Camera unavailable: ${err.message}`;
  }
  return "Camera unavailable. Check browser permissions or use Upload Image mode.";
}

export function LiveMonitoringPanel() {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("Idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [activeCameraLabel, setActiveCameraLabel] = useState<string>("");
  const [confidence, setConfidence] = useState<number>(0.55);

  // Live inference & results state
  const [inferenceStatus, setInferenceStatus] = useState<InferenceStatus>("Waiting for camera");
  const [inferenceErrorDetail, setInferenceErrorDetail] = useState<string | null>(null);
  const [activeBackend, setActiveBackend] = useState<"roboflow" | "yolov8" | null>(null);
  const [latestResult, setLatestResult] = useState<LiveInferenceMessage | null>(null);
  const [lastInferenceAt, setLastInferenceAt] = useState<number | null>(null);
  const [roundTripLatencyMs, setRoundTripLatencyMs] = useState<number | null>(null);

  // Performance validation metrics
  const [cameraFps, setCameraFps] = useState<number>(0);
  const [updateRateHz, setUpdateRateHz] = useState<number>(0);
  const [monitoringSeconds, setMonitoringSeconds] = useState<number>(0);
  const [skippedBusyFrames, setSkippedBusyFrames] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const inFlightRef = useRef<boolean>(false);
  const inFlightTimerRef = useRef<number | null>(null);
  const sentAtRef = useRef<number>(0);
  const isMonitoringRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const targetIntervalMsRef = useRef<number>(INITIAL_INFERENCE_INTERVAL_MS);
  const timerRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);
  const resultTimestampsRef = useRef<number[]>([]);
  const confidenceRef = useRef<number>(confidence);
  const activeBackendRef = useRef<"roboflow" | "yolov8" | null>(activeBackend);

  confidenceRef.current = confidence;
  activeBackendRef.current = activeBackend;

  const refreshVideoDevices = useCallback(async (): Promise<MediaDeviceInfo[]> => {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = all.filter((d) => d.kind === "videoinput");
      setDevices(videoInputs);
      return videoInputs;
    } catch (err) {
      console.warn("Failed to enumerate media devices:", err);
      return [];
    }
  }, []);

  const clearInFlightGuard = useCallback(() => {
    inFlightRef.current = false;
    if (inFlightTimerRef.current !== null) {
      window.clearTimeout(inFlightTimerRef.current);
      inFlightTimerRef.current = null;
    }
  }, []);

  // Clear overlay canvas cleanly
  const clearOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Draw bounding boxes or segmentation masks onto overlay canvas
  const drawOverlay = useCallback((res: LiveInferenceMessage) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = res.image_width || videoRef.current?.videoWidth || 640;
    const h = res.image_height || videoRef.current?.videoHeight || 480;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const detections = res.detections ?? [];
    if (detections.length === 0) return;

    const scale = Math.max(0.9, Math.min(w, h) / 480);
    const lineWidth = Math.max(2, Math.round(2.5 * scale));
    const fontSize = Math.round(14 * scale);

    detections.forEach((det) => {
      if (det.mask && det.mask.length > 2) {
        ctx.save();
        ctx.beginPath();
        det.mask.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = "rgba(245, 166, 35, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "#F5A623";
        ctx.lineWidth = lineWidth;
        ctx.stroke();
        ctx.restore();
      }

      const [x1, y1, x2, y2] = det.bbox;
      const bw = x2 - x1;
      const bh = y2 - y1;

      ctx.strokeStyle = "#F5A623";
      ctx.lineWidth = lineWidth + 2;
      ctx.strokeRect(x1, y1, bw, bh);

      ctx.strokeStyle = "#22C55E";
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(x1, y1, bw, bh);

      const confPart =
        typeof det.confidence === "number" ? ` ${(det.confidence * 100).toFixed(1)}%` : "";
      const label = `Queen Bee${detections.length > 1 ? ` #${det.id}` : ""}${confPart}`;

      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(label).width;
      const padX = Math.round(7 * scale);
      const padY = Math.round(4 * scale);
      const pillH = fontSize + padY * 2;
      const pillY = y1 - pillH - 4 >= 0 ? y1 - pillH - 4 : y1 + 4;

      ctx.fillStyle = "rgba(35, 27, 21, 0.92)";
      ctx.fillRect(x1, pillY, tw + padX * 2, pillH);

      ctx.fillStyle = "#F9C94E";
      ctx.fillText(label, x1 + padX, pillY + fontSize + padY - 2);
    });
  }, []);

  const probeBackendHealth = useCallback(async () => {
    try {
      const resp = await fetch("/api/health", { cache: "no-store" });
      if (!resp.ok) {
        setInferenceStatus("Backend unavailable");
        setInferenceErrorDetail(`Backend health check returned HTTP ${resp.status}.`);
        return false;
      }
      const health = await resp.json();
      if (health.backend === "roboflow" || health.backend === "yolov8") {
        setActiveBackend(health.backend);
      }
      return true;
    } catch (err) {
      console.error("Backend health probe failed:", err);
      setInferenceStatus("Backend unavailable");
      setInferenceErrorDetail(
        "Cannot reach Python FastAPI backend at /api/health. Ensure `python app.py` is running."
      );
      return false;
    }
  }, []);

  // Open persistent WebSocket for latest-frame-first inference
  const connectWebSocket = useCallback(() => {
    if (!isMonitoringRef.current || isPausedRef.current) return;

    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    setInferenceStatus("Connecting to inference backend");

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/live-detect`;
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch (err) {
      console.error("Failed to construct WebSocket:", err);
      setInferenceStatus("Backend unavailable");
      setInferenceErrorDetail(
        err instanceof Error ? err.message : "Failed to initialize WebSocket connection."
      );
      return;
    }

    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttemptsRef.current = 0;
      setInferenceErrorDetail(null);
      ws.send(JSON.stringify({ type: "config", confidence: confidenceRef.current }));
    };

    ws.onmessage = (event) => {
      let data: LiveInferenceMessage;
      try {
        data = JSON.parse(event.data);
      } catch (err) {
        clearInFlightGuard();
        console.error("Invalid JSON from inference backend:", err, event.data);
        setInferenceStatus("Invalid inference response");
        setInferenceErrorDetail("Received malformed JSON packet from backend.");
        return;
      }

      if (data.type === "ready") {
        if (data.backend === "roboflow" || data.backend === "yolov8") {
          setActiveBackend(data.backend);
        }
        setInferenceErrorDetail(null);
        return;
      }

      clearInFlightGuard();
      const now = performance.now();
      if (sentAtRef.current > 0) {
        const rtt = Math.round(now - sentAtRef.current);
        setRoundTripLatencyMs(rtt);
        targetIntervalMsRef.current = Math.max(
          MIN_INFERENCE_INTERVAL_MS,
          Math.min(MAX_INFERENCE_INTERVAL_MS, Math.round(rtt * 1.15))
        );
      }

      if (data.type === "error") {
        const detail = data.detail || "Inference backend returned an error.";
        console.error("Live inference error:", data.error_code, detail);
        if (data.error_code === "invalid_response") {
          setInferenceStatus("Invalid inference response");
        } else {
          setInferenceStatus("Roboflow request failed");
        }
        setInferenceErrorDetail(detail);
        if (!isPausedRef.current && isMonitoringRef.current) {
          setCameraStatus("Live");
        }
        return;
      }

      if (
        data.type !== "result" ||
        typeof data.queen_count !== "number" ||
        !Array.isArray(data.detections)
      ) {
        console.error("Unexpected live inference response shape:", data);
        setInferenceStatus("Invalid inference response");
        setInferenceErrorDetail("Inference payload is missing required detection fields.");
        return;
      }

      if (data.backend === "roboflow" || data.backend === "yolov8") {
        setActiveBackend(data.backend);
      }

      setInferenceErrorDetail(null);
      setLatestResult(data);
      setLastInferenceAt(Date.now());
      setInferenceStatus(data.detected ? "Queen Bee detected" : "No Queen Bee detected.");

      if (!isPausedRef.current && isMonitoringRef.current) {
        setCameraStatus("Live");
        drawOverlay(data);
      }

      // Compute sliding 4-second result update rate
      const wallNow = Date.now();
      const recent = resultTimestampsRef.current.filter((t) => wallNow - t <= 4000);
      recent.push(wallNow);
      resultTimestampsRef.current = recent;
      setUpdateRateHz(Number((recent.length / 4).toFixed(1)));
    };

    ws.onerror = (event) => {
      clearInFlightGuard();
      console.error("WebSocket error on /ws/live-detect:", event);
      void probeBackendHealth();
    };

    ws.onclose = (event) => {
      clearInFlightGuard();
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (!isMonitoringRef.current || isPausedRef.current) {
        return;
      }

      console.warn(
        `WebSocket /ws/live-detect closed (code=${event.code}, reason=${event.reason || "none"})`
      );
      void probeBackendHealth().then((healthy) => {
        if (!isMonitoringRef.current || isPausedRef.current) return;
        if (healthy) {
          setInferenceStatus("Connecting to inference backend");
          setInferenceErrorDetail(
            `WebSocket connection closed (code ${event.code}). Reconnecting...`
          );
        }
        const delayMs = Math.min(8000, 1000 * 2 ** reconnectAttemptsRef.current);
        reconnectAttemptsRef.current = Math.min(reconnectAttemptsRef.current + 1, 3);
        reconnectTimerRef.current = window.setTimeout(() => {
          reconnectTimerRef.current = null;
          connectWebSocket();
        }, delayMs);
      });
    };
  }, [clearInFlightGuard, drawOverlay, probeBackendHealth]);

  // Send live confidence changes immediately over open WebSocket
  useEffect(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "config", confidence }));
    }
  }, [confidence]);

  // Latest-frame-first capture loop (never queues outdated frames)
  const scheduleNextCapture = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!isMonitoringRef.current || isPausedRef.current) return;

    timerRef.current = window.setTimeout(() => {
      if (!isMonitoringRef.current || isPausedRef.current) return;

      const video = videoRef.current;
      const ws = wsRef.current;

      if (!video || video.readyState < 2 || video.videoWidth === 0) {
        scheduleNextCapture();
        return;
      }

      if (!ws || ws.readyState !== WebSocket.OPEN) {
        if (!ws && reconnectTimerRef.current === null) {
          connectWebSocket();
        }
        scheduleNextCapture();
        return;
      }

      // Latest-frame-first: drop frame if previous inference is still in flight
      if (inFlightRef.current || ws.bufferedAmount > 0) {
        setSkippedBusyFrames((n) => n + 1);
        scheduleNextCapture();
        return;
      }

      if (!captureCanvasRef.current) {
        captureCanvasRef.current = document.createElement("canvas");
      }
      const cap = captureCanvasRef.current;
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const scale = Math.min(1, 1280 / Math.max(vw, vh));
      const tw = Math.max(160, Math.round(vw * scale));
      const th = Math.max(120, Math.round(vh * scale));
      if (cap.width !== tw || cap.height !== th) {
        cap.width = tw;
        cap.height = th;
      }

      const ctx = cap.getContext("2d");
      if (!ctx) {
        scheduleNextCapture();
        return;
      }
      ctx.drawImage(video, 0, 0, tw, th);

      inFlightRef.current = true;
      setInferenceStatus("Sending frame");
      setCameraStatus((prev) => (prev === "Paused" ? "Paused" : "Analyzing"));

      if (inFlightTimerRef.current !== null) {
        window.clearTimeout(inFlightTimerRef.current);
      }
      inFlightTimerRef.current = window.setTimeout(() => {
        if (inFlightRef.current) {
          console.warn("Inference request timed out waiting for backend response.");
          inFlightRef.current = false;
          setInferenceStatus(
            activeBackendRef.current === "roboflow"
              ? "Roboflow request failed"
              : "Backend unavailable"
          );
          setInferenceErrorDetail("Inference request timed out after 15s. Retrying next frame.");
        }
      }, IN_FLIGHT_TIMEOUT_MS);

      cap.toBlob(
        (blob) => {
          if (
            !blob ||
            !isMonitoringRef.current ||
            isPausedRef.current ||
            ws.readyState !== WebSocket.OPEN
          ) {
            clearInFlightGuard();
            scheduleNextCapture();
            return;
          }
          sentAtRef.current = performance.now();
          setInferenceStatus(
            activeBackendRef.current === "roboflow"
              ? "Waiting for Roboflow"
              : "Waiting for YOLOv8"
          );
          ws.send(blob);
          scheduleNextCapture();
        },
        "image/jpeg",
        0.85
      );
    }, targetIntervalMsRef.current);
  }, [clearInFlightGuard, connectWebSocket]);

  const stopCamera = useCallback(() => {
    isMonitoringRef.current = false;
    isPausedRef.current = false;
    clearInFlightGuard();

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      ws.close();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    clearOverlay();
    setCameraStatus("Idle");
    setActiveCameraLabel("");
    setCameraFps(0);
    setUpdateRateHz(0);
    setLatestResult(null);
    setLastInferenceAt(null);
    setRoundTripLatencyMs(null);
    setInferenceStatus("Waiting for camera");
    setInferenceErrorDetail(null);
  }, [clearInFlightGuard, clearOverlay]);

  const acquireCameraStream = useCallback(async (preferredDeviceId?: string) => {
    const candidateConstraints: MediaStreamConstraints[] = preferredDeviceId
      ? [
          {
            video: {
              deviceId: { exact: preferredDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            },
            audio: false,
          },
          {
            video: { deviceId: { exact: preferredDeviceId } },
            audio: false,
          },
        ]
      : [
          {
            video: {
              facingMode: "user",
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            },
            audio: false,
          },
          {
            video: { facingMode: "user" },
            audio: false,
          },
          {
            video: true,
            audio: false,
          },
        ];

    let lastErr: unknown = null;
    for (const constraints of candidateConstraints) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastErr = err;
        // Do not retry if the user explicitly denied permission or no device exists at all
        if (
          err instanceof DOMException &&
          (err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError" ||
            err.name === "NotFoundError" ||
            err.name === "DevicesNotFoundError" ||
            err.name === "NotReadableError" ||
            err.name === "TrackStartError")
        ) {
          throw err;
        }
      }
    }
    throw lastErr;
  }, []);

  const startLiveMonitoring = useCallback(
    async (deviceIdOverride?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus("Camera unavailable");
        setCameraError(
          "This browser does not support camera access via getUserMedia(). Please use Image Upload instead."
        );
        return;
      }

      setCameraError(null);
      setInferenceErrorDetail(null);
      setCameraStatus("Connecting");
      setInferenceStatus("Connecting to inference backend");
      setSkippedBusyFrames(0);
      setMonitoringSeconds(0);
      setLatestResult(null);
      setLastInferenceAt(null);
      setRoundTripLatencyMs(null);
      setUpdateRateHz(0);
      resultTimestampsRef.current = [];
      targetIntervalMsRef.current = INITIAL_INFERENCE_INTERVAL_MS;
      reconnectAttemptsRef.current = 0;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      try {
        const requestedDeviceId =
          deviceIdOverride !== undefined ? deviceIdOverride : selectedDeviceId || undefined;

        let stream = await acquireCameraStream(requestedDeviceId);
        const enumerated = await refreshVideoDevices();

        // If no specific device was requested, automatically switch to HP True Vision HD / built-in camera if another camera was picked first
        if (!requestedDeviceId && enumerated.length > 1) {
          const preferred = pickPreferredBuiltInCamera(enumerated);
          const currentTrack = stream.getVideoTracks()[0];
          const currentId = currentTrack?.getSettings().deviceId;
          if (preferred?.deviceId && currentId && preferred.deviceId !== currentId) {
            stream.getTracks().forEach((t) => t.stop());
            stream = await acquireCameraStream(preferred.deviceId);
          }
        }

        const activeTrack = stream.getVideoTracks()[0];
        const activeId = activeTrack?.getSettings().deviceId || "";
        if (activeId) {
          setSelectedDeviceId(activeId);
        }
        setActiveCameraLabel(activeTrack?.label || "HP True Vision HD Camera");

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch((err) => {
            console.warn("video.play() warning:", err);
          });
        }

        isMonitoringRef.current = true;
        isPausedRef.current = false;
        setCameraStatus("Live");

        connectWebSocket();
        scheduleNextCapture();
      } catch (err) {
        console.error("Failed to start camera:", err);
        isMonitoringRef.current = false;
        setCameraStatus("Camera unavailable");
        setInferenceStatus("Waiting for camera");
        setCameraError(formatCameraError(err));
      }
    },
    [
      acquireCameraStream,
      connectWebSocket,
      refreshVideoDevices,
      scheduleNextCapture,
      selectedDeviceId,
    ]
  );

  const pauseMonitoring = () => {
    isPausedRef.current = true;
    clearInFlightGuard();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    clearOverlay();
    setCameraStatus("Paused");
  };

  const resumeMonitoring = () => {
    if (!streamRef.current) return;
    isPausedRef.current = false;
    setCameraStatus("Live");
    connectWebSocket();
    scheduleNextCapture();
  };

  const handleSelectCamera = (nextDeviceId: string) => {
    setSelectedDeviceId(nextDeviceId);
    if (isMonitoringRef.current || cameraStatus === "Paused") {
      void startLiveMonitoring(nextDeviceId);
    }
  };

  const switchCamera = () => {
    if (devices.length < 2) return;
    const currentIdx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % devices.length : 0;
    const nextDevice = devices[nextIdx];
    if (nextDevice?.deviceId) {
      handleSelectCamera(nextDevice.deviceId);
    }
  };

  const isCameraActive =
    cameraStatus !== "Idle" && cameraStatus !== "Camera unavailable";

  // Measure actual rendered camera frame rate & monitoring duration while active
  useEffect(() => {
    if (!isCameraActive) return;

    const durationTimer = window.setInterval(() => {
      if (isMonitoringRef.current && !isPausedRef.current) {
        setMonitoringSeconds((s) => s + 1);
      }
    }, 1000);

    let rafId = 0;
    let lastTime = performance.now();
    let lastVideoTime = -1;
    let frameCount = 0;

    const tickFps = () => {
      const video = videoRef.current;
      const now = performance.now();
      if (
        video &&
        video.readyState >= 2 &&
        !video.paused &&
        video.currentTime !== lastVideoTime
      ) {
        lastVideoTime = video.currentTime;
        frameCount += 1;
      }
      if (now - lastTime >= 1000) {
        setCameraFps(frameCount);
        frameCount = 0;
        lastTime = now;
      }
      rafId = window.requestAnimationFrame(tickFps);
    };
    rafId = window.requestAnimationFrame(tickFps);

    return () => {
      window.clearInterval(durationTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [isCameraActive]);

  // Enumerate cameras on mount & clean up stream/WS on unmount
  useEffect(() => {
    void refreshVideoDevices().then((videoInputs) => {
      const preferred = pickPreferredBuiltInCamera(videoInputs);
      if (preferred?.deviceId) {
        setSelectedDeviceId(preferred.deviceId);
      }
    });
    return () => {
      stopCamera();
    };
  }, [refreshVideoDevices, stopCamera]);

  const isErrorState =
    inferenceStatus === "Backend unavailable" ||
    inferenceStatus === "Roboflow request failed" ||
    inferenceStatus === "Invalid inference response";

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const formattedLastTime = lastInferenceAt
    ? new Date(lastInferenceAt).toLocaleTimeString()
    : "—";

  return (
    <div className="space-y-5">
      {/* Top Camera Controls & Status Bar */}
      <div className="bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {cameraStatus === "Idle" || cameraStatus === "Camera unavailable" ? (
              <button
                type="button"
                onClick={() => void startLiveMonitoring()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5A623] hover:bg-[#E09212] text-[#231B15] font-extrabold text-sm shadow-md shadow-[#F5A623]/25 transition-all cursor-pointer"
              >
                <Video className="w-4 h-4" />
                Start Live Monitoring
              </button>
            ) : (
              <>
                {cameraStatus === "Paused" ? (
                  <button
                    type="button"
                    onClick={resumeMonitoring}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F5A623] hover:bg-[#E09212] text-[#231B15] font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Resume Monitoring
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={pauseMonitoring}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FEF4D8] hover:bg-[#F9C94E]/50 text-[#231B15] font-bold text-xs sm:text-sm border border-[#F5A623]/50 cursor-pointer"
                  >
                    <Pause className="w-4 h-4 text-[#C87B06]" />
                    Pause Monitoring
                  </button>
                )}

                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#231B15] hover:bg-[#3B2E24] text-white font-semibold text-xs sm:text-sm cursor-pointer"
                >
                  <VideoOff className="w-4 h-4" />
                  Stop Camera
                </button>

                {devices.length > 1 && (
                  <button
                    type="button"
                    onClick={switchCamera}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FDF6E4] text-[#231B15] font-semibold text-xs sm:text-sm border border-[#DFD2B5] cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 text-[#C87B06]" />
                    Switch Camera
                  </button>
                )}
              </>
            )}
          </div>

          {/* Camera Status Indicator */}
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                cameraStatus === "Live" || cameraStatus === "Analyzing"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : cameraStatus === "Connecting"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : cameraStatus === "Paused"
                  ? "bg-stone-100 border-stone-300 text-stone-700"
                  : cameraStatus === "Camera unavailable"
                  ? "bg-red-50 border-red-200 text-red-800"
                  : "bg-[#FDF6E4] border-[#ECE1C8] text-[#6B5D51]"
              }`}
            >
              {(cameraStatus === "Live" || cameraStatus === "Analyzing") && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
                </span>
              )}
              <Radio className="w-3.5 h-3.5" />
              <span>Status: {cameraStatus}</span>
            </div>
          </div>
        </div>

        {/* Camera Selector & Confidence Threshold Slider */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[#ECE1C8]">
          {devices.length > 0 && (
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#C87B06] shrink-0" />
              <label
                htmlFor="camera-device-select"
                className="font-display font-bold text-xs sm:text-sm text-[#231B15] shrink-0"
              >
                Camera:
              </label>
              <select
                id="camera-device-select"
                value={selectedDeviceId}
                onChange={(e) => handleSelectCamera(e.target.value)}
                className="max-w-xs truncate rounded-xl bg-white border border-[#DFD2B5] px-2.5 py-1 text-xs font-medium text-[#231B15] focus:outline-none focus:border-[#F5A623]"
              >
                {devices.map((device, index) => (
                  <option key={device.deviceId || `cam-${index}`} value={device.deviceId}>
                    {device.label ||
                      (index === 0 ? "Built-in Camera (HP True Vision HD)" : `Camera ${index + 1}`)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#C87B06]" />
              <label
                htmlFor="live-conf-slider"
                className="font-display font-bold text-xs sm:text-sm text-[#231B15]"
              >
                Live Confidence Threshold:
              </label>
              <span className="font-mono text-xs font-bold text-[#C87B06] bg-[#FEF4D8] px-2 py-0.5 rounded">
                {(confidence * 100).toFixed(0)}%
              </span>
            </div>
            <input
              id="live-conf-slider"
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              value={confidence}
              onChange={(e) => setConfidence(parseFloat(e.target.value))}
              className="w-full sm:w-56 accent-[#F5A623] cursor-pointer"
            />
          </div>
        </div>

        {cameraError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-800">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{cameraError}</span>
          </div>
        )}
      </div>

      {/* Live Camera Preview & Smooth Detection Overlay */}
      <div className="bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-3 sm:p-4 shadow-xs">
        <div className="relative rounded-2xl overflow-hidden bg-[#1E1814] border border-[#ECE1C8] min-h-[340px] sm:min-h-[430px] flex items-center justify-center">
          <div
            className={`relative inline-flex max-w-full items-center justify-center ${
              cameraStatus === "Idle" || cameraStatus === "Camera unavailable" ? "hidden" : ""
            }`}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              className="max-w-full max-h-[540px] w-auto h-auto block"
            />

            <canvas
              ref={overlayCanvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
          </div>

          {/* Top HUD Overlay on active camera */}
          {cameraStatus !== "Idle" && cameraStatus !== "Camera unavailable" && (
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#231B15]/80 backdrop-blur-xs text-white text-xs font-semibold border border-white/15">
                <span
                  className={`w-2 h-2 rounded-full ${
                    cameraStatus === "Paused"
                      ? "bg-stone-400"
                      : latestResult?.detected
                      ? "bg-emerald-400"
                      : isErrorState
                      ? "bg-red-400"
                      : "bg-[#F5A623]"
                  }`}
                />
                <span>{activeCameraLabel || cameraStatus}</span>
                {latestResult?.inference_time_ms !== undefined && (
                  <span className="font-mono text-[#F9C94E]">
                    • {latestResult.inference_time_ms.toFixed(0)} ms
                  </span>
                )}
              </div>

              {lastInferenceAt && (
                <div className="px-3 py-1 rounded-full bg-[#231B15]/80 backdrop-blur-xs text-stone-200 text-[11px] font-mono border border-white/15">
                  Last detection: {formattedLastTime}
                </div>
              )}
            </div>
          )}

          {/* Idle / Unavailable Placeholder */}
          {(cameraStatus === "Idle" || cameraStatus === "Camera unavailable") && (
            <div className="text-center p-8 max-w-md space-y-4">
              <div className="w-20 h-20 mx-auto hex-mask overflow-hidden border-2 border-[#F5A623] bg-[#FEF4D8]">
                <img
                  src="/images/honeycomb-bee-art.jpg"
                  alt="Live Queen Bee monitoring preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-lg text-white">
                  {cameraStatus === "Camera unavailable"
                    ? "Camera Unavailable"
                    : "Live Camera Queen Bee Monitoring"}
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  {cameraStatus === "Camera unavailable"
                    ? "Allow camera access in your browser or connect your hive camera to monitor frames live, or switch to Upload Image."
                    : "Click Start Live Monitoring to stream your HP True Vision HD Camera with lowest-latency latest-frame-first Queen Bee detection."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void startLiveMonitoring()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5A623] hover:bg-[#E09212] text-[#231B15] font-extrabold text-sm cursor-pointer"
              >
                <Video className="w-4 h-4" />
                Start Live Monitoring
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Monitoring Results Panel */}
      <div className="bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {inferenceStatus === "Queen Bee detected" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : isErrorState ? (
              <WifiOff className="w-5 h-5 text-red-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#C87B06]" />
            )}
            <span className="font-display font-extrabold text-base text-[#231B15]">
              {inferenceStatus}
            </span>
            {activeBackend && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#FEF4D8] text-[#9B5D00] border border-[#F5A623]/40">
                {activeBackend === "roboflow" ? "Roboflow Workflow" : "YOLOv8"}
              </span>
            )}
          </div>

          <span className="text-xs font-mono text-[#6B5D51]">
            Last successful inference: <strong className="text-[#231B15]">{formattedLastTime}</strong>
          </span>
        </div>

        {inferenceErrorDetail && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs sm:text-sm text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{inferenceErrorDetail}</span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
              <Layers className="w-3.5 h-3.5 text-[#C87B06]" />
              Queens Found
            </div>
            <div className="font-display font-extrabold text-2xl text-[#231B15] mt-1 font-mono">
              {latestResult && cameraStatus !== "Paused" ? latestResult.queen_count ?? 0 : "—"}
            </div>
          </div>

          <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
              <Award className="w-3.5 h-3.5 text-[#C87B06]" />
              Confidence
            </div>
            <div className="font-display font-extrabold text-2xl text-[#231B15] mt-1 font-mono">
              {latestResult &&
              latestResult.highest_confidence !== null &&
              latestResult.highest_confidence !== undefined &&
              cameraStatus !== "Paused"
                ? `${(latestResult.highest_confidence * 100).toFixed(1)}%`
                : "—"}
            </div>
          </div>

          <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
              <Clock className="w-3.5 h-3.5 text-[#C87B06]" />
              Inference Latency
            </div>
            <div className="font-display font-extrabold text-xl sm:text-2xl text-[#231B15] mt-1 font-mono">
              {latestResult?.inference_time_ms !== undefined
                ? `${latestResult.inference_time_ms.toFixed(0)} ms`
                : "—"}
            </div>
          </div>

          <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
              <Activity className="w-3.5 h-3.5 text-[#C87B06]" />
              Duration
            </div>
            <div className="font-display font-extrabold text-2xl text-[#231B15] mt-1 font-mono">
              {formatDuration(monitoringSeconds)}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
              <Gauge className="w-3.5 h-3.5 text-[#C87B06]" />
              Inference Status
            </div>
            <div className="font-display font-bold text-xs sm:text-sm text-[#231B15] mt-1.5 leading-snug">
              {inferenceStatus}
            </div>
          </div>
        </div>

        {/* Measured Performance Validation Strip */}
        <div className="pt-3 border-t border-[#ECE1C8] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C4F44]">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Camera Frame Rate:{" "}
              <strong className="font-mono text-[#231B15]">{cameraFps} FPS</strong>
            </span>
            <span>
              Round-Trip Latency:{" "}
              <strong className="font-mono text-[#231B15]">
                {roundTripLatencyMs !== null ? `${roundTripLatencyMs} ms` : "—"}
              </strong>
            </span>
            <span>
              Result Update Rate:{" "}
              <strong className="font-mono text-[#231B15]">{updateRateHz} /s</strong>
            </span>
          </div>
          <span className="text-[11px] text-[#6B5D51]">
            Latest-frame-first active • Busy frames discarded:{" "}
            <strong className="font-mono">{skippedBusyFrames}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
