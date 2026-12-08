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
} from "lucide-react";

type CameraStatus =
  | "Idle"
  | "Connecting"
  | "Live"
  | "Analyzing"
  | "Paused"
  | "Camera unavailable";

type ResultVisualState =
  | "Waiting for detection"
  | "Queen detected"
  | "No Queen Bee detected"
  | "Inference unavailable";

interface LiveDetectionBox {
  id: number;
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: [number, number, number, number];
  mask?: [number, number][];
}

interface LiveInferenceResult {
  type: "result" | "error";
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
  detail?: string;
}

export function LiveMonitoringPanel() {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("Idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceIndex, setActiveDeviceIndex] = useState<number>(0);
  const [confidence, setConfidence] = useState<number>(0.55);

  // Live inference & results state
  const [latestResult, setLatestResult] = useState<LiveInferenceResult | null>(null);
  const [inferenceAvailable, setInferenceAvailable] = useState<boolean>(true);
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
  const sentAtRef = useRef<number>(0);
  const isMonitoringRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const targetIntervalMsRef = useRef<number>(250); // ~4 FPS initial target
  const timerRef = useRef<number | null>(null);
  const resultTimestampsRef = useRef<number[]>([]);
  const confidenceRef = useRef<number>(confidence);

  confidenceRef.current = confidence;

  const refreshVideoDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(all.filter((d) => d.kind === "videoinput"));
    } catch {
      // Ignore enumerate failure when permissions are restricted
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
  const drawOverlay = useCallback((res: LiveInferenceResult) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = res.image_width || 640;
    const h = res.image_height || 480;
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
      // Optional segmentation mask polygon if returned by the model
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

  // Open persistent WebSocket for minimum-latency latest-frame inference
  const connectWebSocket = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/live-detect`;
    const ws = new WebSocket(wsUrl);
    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    ws.onopen = () => {
      setInferenceAvailable(true);
      ws.send(JSON.stringify({ type: "config", confidence: confidenceRef.current }));
    };

    ws.onmessage = (event) => {
      inFlightRef.current = false;
      const now = performance.now();
      if (sentAtRef.current > 0) {
        const rtt = Math.round(now - sentAtRef.current);
        setRoundTripLatencyMs(rtt);
        // Adapt inference pacing between ~1.0 FPS and ~6 FPS based on actual response latency
        targetIntervalMsRef.current = Math.max(170, Math.min(1000, Math.round(rtt * 1.15)));
      }

      try {
        const data: LiveInferenceResult = JSON.parse(event.data);
        if (data.type === "error") {
          setInferenceAvailable(false);
          return;
        }
        setInferenceAvailable(true);
        setLatestResult(data);
        setLastInferenceAt(Date.now());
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
      } catch {
        // Ignore malformed packet
      }
    };

    ws.onerror = () => {
      inFlightRef.current = false;
      setInferenceAvailable(false);
    };

    ws.onclose = () => {
      inFlightRef.current = false;
      if (isMonitoringRef.current && !isPausedRef.current) {
        setInferenceAvailable(false);
      }
    };
  }, [drawOverlay]);

  // Send live confidence changes immediately over open WebSocket
  useEffect(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "config", confidence }));
    }
  }, [confidence]);

  // Latest-frame-first capture loop (never queues old frames)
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
        if (!ws || ws.readyState === WebSocket.CLOSED) {
          connectWebSocket();
        }
        scheduleNextCapture();
        return;
      }

      // Drop/skip frame if previous inference is still in flight or socket buffer is non-empty
      if (inFlightRef.current || ws.bufferedAmount > 0) {
        setSkippedBusyFrames((n) => n + 1);
        scheduleNextCapture();
        return;
      }

      // Capture optimized 640x480 max frame for YOLOv8 input
      if (!captureCanvasRef.current) {
        captureCanvasRef.current = document.createElement("canvas");
      }
      const cap = captureCanvasRef.current;
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const scale = Math.min(1, 640 / Math.max(vw, vh));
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
      setCameraStatus((prev) => (prev === "Paused" ? "Paused" : "Analyzing"));

      cap.toBlob(
        (blob) => {
          if (
            !blob ||
            !isMonitoringRef.current ||
            isPausedRef.current ||
            ws.readyState !== WebSocket.OPEN
          ) {
            inFlightRef.current = false;
            scheduleNextCapture();
            return;
          }
          sentAtRef.current = performance.now();
          ws.send(blob);
          scheduleNextCapture();
        },
        "image/jpeg",
        0.78
      );
    }, targetIntervalMsRef.current);
  }, [connectWebSocket]);

  const stopCamera = useCallback(() => {
    isMonitoringRef.current = false;
    isPausedRef.current = false;
    inFlightRef.current = false;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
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
    setCameraFps(0);
    setUpdateRateHz(0);
    setLatestResult(null);
    setLastInferenceAt(null);
    setRoundTripLatencyMs(null);
  }, [clearOverlay]);

  const startLiveMonitoring = useCallback(
    async (deviceIndexOverride?: number) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus("Camera unavailable");
        setCameraError(
          "This browser does not support camera access via getUserMedia(). Please use Image Upload instead."
        );
        return;
      }

      setCameraError(null);
      setCameraStatus("Connecting");
      setSkippedBusyFrames(0);
      setMonitoringSeconds(0);
      setLatestResult(null);
      setLastInferenceAt(null);
      resultTimestampsRef.current = [];

      // Stop any existing stream first when switching cameras
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      try {
        const chosenIdx =
          typeof deviceIndexOverride === "number" ? deviceIndexOverride : activeDeviceIndex;
        const chosenDevice = devices[chosenIdx];

        const constraints: MediaStreamConstraints = {
          video: chosenDevice?.deviceId
            ? {
                deviceId: { exact: chosenDevice.deviceId },
                width: { ideal: 640 },
                height: { ideal: 480 },
              }
            : {
                facingMode: { ideal: "environment" },
                width: { ideal: 640 },
                height: { ideal: 480 },
              },
          audio: false,
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        await refreshVideoDevices();

        isMonitoringRef.current = true;
        isPausedRef.current = false;
        setCameraStatus("Live");

        connectWebSocket();
        scheduleNextCapture();
      } catch (err) {
        isMonitoringRef.current = false;
        setCameraStatus("Camera unavailable");
        setCameraError(
          err instanceof Error
            ? `Camera unavailable: ${err.message}. Check browser permissions or connect a camera.`
            : "Camera unavailable. Check permissions or use Upload Image mode."
        );
      }
    },
    [activeDeviceIndex, connectWebSocket, devices, refreshVideoDevices, scheduleNextCapture]
  );

  const pauseMonitoring = () => {
    isPausedRef.current = true;
    inFlightRef.current = false;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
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

  const switchCamera = () => {
    if (devices.length < 2) return;
    const nextIdx = (activeDeviceIndex + 1) % devices.length;
    setActiveDeviceIndex(nextIdx);
    void startLiveMonitoring(nextIdx);
  };

  // Measure actual rendered camera frame rate & monitoring duration while active
  useEffect(() => {
    if (cameraStatus === "Idle" || cameraStatus === "Camera unavailable") return;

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
      if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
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
  }, [cameraStatus]);

  // Enumerate cameras on mount & clean up stream/WS on unmount
  useEffect(() => {
    void refreshVideoDevices();
    return () => {
      stopCamera();
    };
  }, [refreshVideoDevices, stopCamera]);

  const isRunning =
    cameraStatus === "Live" || cameraStatus === "Analyzing" || cameraStatus === "Connecting";

  // Clear visual state for Results Panel (never keep stale Queen Detected indefinitely)
  const isResultStale =
    lastInferenceAt !== null && Date.now() - lastInferenceAt > 5000 && isRunning;

  let visualState: ResultVisualState = "Waiting for detection";
  if (!inferenceAvailable && isRunning) {
    visualState = "Inference unavailable";
  } else if (latestResult && !isResultStale && cameraStatus !== "Paused") {
    visualState = latestResult.detected ? "Queen detected" : "No Queen Bee detected";
  }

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

        {/* Confidence Threshold Slider */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#ECE1C8]">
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
            className="w-full sm:w-64 accent-[#F5A623] cursor-pointer"
          />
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
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full max-h-[540px] h-auto block object-contain ${
              cameraStatus === "Idle" || cameraStatus === "Camera unavailable" ? "hidden" : ""
            }`}
          />

          <canvas
            ref={overlayCanvasRef}
            className={`absolute inset-0 w-full h-full pointer-events-none object-contain ${
              cameraStatus === "Idle" || cameraStatus === "Camera unavailable" ? "hidden" : ""
            }`}
          />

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
                      : "bg-[#F5A623]"
                  }`}
                />
                <span>{cameraStatus}</span>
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
                    : "Click Start Live Monitoring to stream your camera immediately with lowest-latency latest-frame-first Queen Bee detection."}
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
            {visualState === "Queen detected" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : visualState === "Inference unavailable" ? (
              <WifiOff className="w-5 h-5 text-red-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#C87B06]" />
            )}
            <span className="font-display font-extrabold text-base text-[#231B15]">
              {visualState === "No Queen Bee detected"
                ? "No Queen Bee detected."
                : visualState}
            </span>
          </div>

          <span className="text-xs font-mono text-[#6B5D51]">
            Last successful inference: <strong className="text-[#231B15]">{formattedLastTime}</strong>
          </span>
        </div>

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
              Status State
            </div>
            <div className="font-display font-bold text-xs sm:text-sm text-[#231B15] mt-1.5 leading-snug">
              {visualState}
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
