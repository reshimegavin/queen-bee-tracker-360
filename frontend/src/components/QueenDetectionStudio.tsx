import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  ScanSearch,
  Download,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  Loader2,
  Eye,
  Layers,
  Clock,
  Award,
  Bug,
  Video,
  ImagePlus,
} from "lucide-react";
import { SAMPLE_TEST_IMAGES } from "../data/projectData";
import { LiveMonitoringPanel } from "./LiveMonitoringPanel";

export type DetectionMode = "live" | "upload";

interface DetectionBox {
  id: number;
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: [number, number, number, number];
  mask?: [number, number][];
}

interface DetectionResponse {
  status: string;
  detected: boolean;
  queen_count: number;
  highest_confidence: number | null;
  confidence_threshold: number;
  inference_time_ms: number;
  total_time_ms: number;
  image_width: number;
  image_height: number;
  detections: DetectionBox[];
  annotated_image: string;
  filename?: string;
}

interface QueenDetectionStudioProps {
  uploadTriggerSignal?: number;
  activeMode?: DetectionMode;
  onModeChange?: (mode: DetectionMode) => void;
}

export function QueenDetectionStudio({
  uploadTriggerSignal = 0,
  activeMode: controlledMode,
  onModeChange,
}: QueenDetectionStudioProps) {
  const [internalMode, setInternalMode] = useState<DetectionMode>("live");
  const mode = controlledMode ?? internalMode;
  const setMode = (next: DetectionMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number>(0.55);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionResponse | null>(null);
  const [viewMode, setViewMode] = useState<"canvas" | "yolo">("canvas");
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (uploadTriggerSignal === 0) return;
    if (mode === "upload") {
      if (selectedFile && !isLoading) {
        void runInference(selectedFile, confidence);
      } else {
        fileInputRef.current?.click();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadTriggerSignal]);

  // Draw interactive HTML5 Canvas bounding boxes / optional masks on preview image
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !previewUrl || viewMode !== "canvas") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);

      if (!result || result.detections.length === 0) return;

      const scaleFactor = Math.max(1, Math.min(canvas.width, canvas.height) / 640);
      const lineWidth = Math.round(3.5 * scaleFactor);
      const fontSize = Math.round(16 * scaleFactor);

      result.detections.forEach((det) => {
        const [x1, y1, x2, y2] = det.bbox;
        const w = x2 - x1;
        const h = y2 - y1;
        const isFocused = highlightedId === null || highlightedId === det.id;

        ctx.save();
        ctx.globalAlpha = isFocused ? 1 : 0.35;

        if (det.mask && det.mask.length > 2) {
          ctx.beginPath();
          det.mask.forEach(([px, py], i) => {
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.fillStyle = "rgba(245, 166, 35, 0.25)";
          ctx.fill();
        }

        ctx.strokeStyle = "#F5A623";
        ctx.lineWidth = lineWidth + 2;
        ctx.strokeRect(x1, y1, w, h);

        ctx.strokeStyle = "#16A34A";
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(x1, y1, w, h);

        const label = `Queen #${det.id} • ${(det.confidence * 100).toFixed(1)}%`;
        ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        const textWidth = ctx.measureText(label).width;
        const padX = Math.round(8 * scaleFactor);
        const padY = Math.round(5 * scaleFactor);
        const pillH = fontSize + padY * 2;
        const pillY = y1 - pillH - 4 >= 0 ? y1 - pillH - 4 : y1 + 4;

        ctx.fillStyle = "#231B15";
        ctx.fillRect(x1, pillY, textWidth + padX * 2, pillH);

        ctx.fillStyle = "#F9C94E";
        ctx.fillText(label, x1 + padX, pillY + fontSize + padY - 2);
        ctx.restore();
      });
    };
    img.src = previewUrl;
  }, [previewUrl, result, viewMode, highlightedId]);

  const handleFileSelect = useCallback((file: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type) && !/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
      setErrorMsg("Please select a valid JPG, JPEG, PNG, or WEBP bee image.");
      return;
    }
    setErrorMsg(null);
    setResult(null);
    setHighlightedId(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }, []);

  const runInference = async (fileToRun: File | null, confValue: number) => {
    if (!fileToRun) {
      setErrorMsg("Please upload an image or choose a sample frame first.");
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", fileToRun);
      formData.append("confidence", String(confValue));

      const response = await fetch("/api/detect", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => null);
        throw new Error(
          errPayload?.detail || `Detection request failed (HTTP ${response.status}).`
        );
      }

      const data: DetectionResponse = await response.json();
      setResult(data);
      setHighlightedId(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to reach the Python ML backend. Ensure the FastAPI server is running."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = async (samplePath: string, label: string) => {
    try {
      setErrorMsg(null);
      setResult(null);
      setHighlightedId(null);
      const res = await fetch(samplePath);
      if (!res.ok) throw new Error("Failed to load sample image.");
      const blob = await res.blob();
      const filename = samplePath.split("/").pop() || "sample.jpg";
      const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      await runInference(file, confidence);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Could not load sample "${label}".`
      );
    }
  };

  const handleDownloadAnnotated = () => {
    if (!result) return;
    const baseName = (selectedFile?.name || "queen-detection").replace(/\.[^.]+$/, "");

    if (viewMode === "canvas" && canvasRef.current) {
      const url = canvasRef.current.toDataURL("image/jpeg", 0.94);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}-queen-detected.jpg`;
      a.click();
      return;
    }

    if (result.annotated_image) {
      const a = document.createElement("a");
      a.href = result.annotated_image;
      a.download = `${baseName}-yolo-detected.jpg`;
      a.click();
    }
  };

  const statusText = result
    ? result.detected
      ? "Queen Bee Detected"
      : "No Queen Bee detected in this image."
    : "Awaiting Image";

  return (
    <section id="ai-detection" className="py-8 sm:py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Detection Mode Selector: Live Camera Monitoring vs Image Upload */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECE1C8]">
          <div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#231B15]">
              Queen Bee Detection Studio
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5D51] mt-0.5">
              Choose live camera monitoring or upload a hive image using the preserved YOLOv8 model.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Queen Bee Detection mode"
            className="inline-flex p-1.5 rounded-full bg-[#FDF6E4] border border-[#ECE1C8] self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "live"}
              onClick={() => setMode("live")}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                mode === "live"
                  ? "bg-[#F5A623] text-[#231B15] shadow-xs"
                  : "text-[#5C4F44] hover:text-[#231B15]"
              }`}
            >
              <Video className="w-4 h-4" />
              Live Camera Monitoring
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "upload"}
              onClick={() => setMode("upload")}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                mode === "upload"
                  ? "bg-[#231B15] text-white shadow-xs"
                  : "text-[#5C4F44] hover:text-[#231B15]"
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              Upload Image
            </button>
          </div>
        </div>

        {/* Active Workspace */}
        {mode === "live" ? (
          <LiveMonitoringPanel />
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Upload, Sample Frames & Controls */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-5 bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-lg text-[#231B15]">
                  Image Upload Detection
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF4D8] border border-[#F5A623]/40 text-[11px] font-bold text-[#9B5D00]">
                  <Bug className="w-3 h-3" />
                  YOLOv8 Model
                </span>
              </div>

              {/* Drag & Drop / Upload */}
              <div>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const dropped = e.dataTransfer.files?.[0];
                    if (dropped) handleFileSelect(dropped);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
                    isDragging
                      ? "border-[#F5A623] bg-[#FEF4D8]/60"
                      : "border-[#DFD2B5] bg-white hover:border-[#F5A623] hover:bg-[#FDF6E4]/60"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileSelect(f);
                    }}
                  />
                  <div className="w-11 h-11 mx-auto rounded-2xl bg-[#FEF4D8] flex items-center justify-center mb-2.5">
                    <Upload className="w-5 h-5 text-[#C87B06]" />
                  </div>
                  <p className="font-semibold text-sm text-[#231B15] truncate px-2">
                    {selectedFile ? selectedFile.name : "Drag & drop or click to upload bee image"}
                  </p>
                  <p className="text-xs text-[#6B5D51] mt-1">
                    Supported formats: JPG, JPEG, PNG, WEBP
                  </p>
                </div>
              </div>

              {/* Confidence Threshold */}
              <div className="bg-white rounded-2xl p-4 border border-[#ECE1C8]">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="conf-slider"
                    className="inline-flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm text-[#231B15]"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[#C87B06]" />
                    Confidence Threshold
                  </label>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#C87B06] bg-[#FEF4D8] px-2.5 py-0.5 rounded-md">
                    {(confidence * 100).toFixed(0)}% ({confidence.toFixed(2)})
                  </span>
                </div>
                <input
                  id="conf-slider"
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  value={confidence}
                  onChange={(e) => setConfidence(parseFloat(e.target.value))}
                  className="w-full accent-[#F5A623] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#6B5D51] mt-0.5">
                  <span>0.10</span>
                  <span>0.55 (Default)</span>
                  <span>1.00</span>
                </div>
              </div>

              {/* Primary Action Button */}
              <button
                type="button"
                disabled={!selectedFile || isLoading}
                onClick={() => runInference(selectedFile, confidence)}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F5A623] hover:bg-[#E09212] disabled:bg-[#EDE3CE] disabled:text-[#8E7F70] text-[#231B15] font-extrabold text-base shadow-md shadow-[#F5A623]/25 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Detecting Queen Bee...
                  </>
                ) : (
                  <>
                    <ScanSearch className="w-5 h-5" />
                    Detect Queen Bee
                  </>
                )}
              </button>

              {errorMsg && (
                <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-800">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Quick Colony Samples */}
              <div className="pt-1 border-t border-[#ECE1C8]">
                <span className="block font-display font-bold text-[11px] uppercase tracking-wider text-[#6B5D51] mb-2">
                  Try Sample Hive Frames
                </span>
                <div className="grid gap-2">
                  {SAMPLE_TEST_IMAGES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleLoadSample(sample.path, sample.label)}
                      className="flex items-center gap-3 p-2 rounded-xl bg-white hover:bg-[#FEF4D8]/70 border border-[#ECE1C8] text-left transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <img
                        src={sample.path}
                        alt={sample.label}
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#ECE1C8]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#231B15] truncate">
                          {sample.label}
                        </div>
                        <div className="text-[11px] text-[#6B5D51] truncate">{sample.hint}</div>
                      </div>
                      <span className="text-[11px] font-bold text-[#C87B06] shrink-0">
                        Detect →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Right Large Prominent Detection Preview & Actual Results */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className="lg:col-span-7 space-y-4"
            >
              {/* 4 Required Live Result Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
                    <Layers className="w-3.5 h-3.5 text-[#C87B06]" />
                    Queen Bees Found
                  </div>
                  <div className="font-display font-extrabold text-2xl text-[#231B15] mt-1 font-mono">
                    {result ? result.queen_count : "—"}
                  </div>
                </div>

                <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
                    <Award className="w-3.5 h-3.5 text-[#C87B06]" />
                    Confidence Score
                  </div>
                  <div className="font-display font-extrabold text-2xl text-[#231B15] mt-1 font-mono">
                    {result && result.highest_confidence !== null
                      ? `${(result.highest_confidence * 100).toFixed(1)}%`
                      : "—"}
                  </div>
                </div>

                <div
                  className={`rounded-2xl p-3.5 border ${
                    result
                      ? result.detected
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-amber-50 border-amber-200"
                      : "bg-[#FDF6E4] border-[#ECE1C8]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
                    {result?.detected ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-[#C87B06]" />
                    )}
                    Detection Status
                  </div>
                  <div className="font-display font-bold text-xs sm:text-sm text-[#231B15] mt-1.5 leading-snug">
                    {statusText}
                  </div>
                </div>

                <div className="bg-[#FDF6E4] rounded-2xl p-3.5 border border-[#ECE1C8]">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B5D51]">
                    <Clock className="w-3.5 h-3.5 text-[#C87B06]" />
                    Inference Time
                  </div>
                  <div className="font-display font-extrabold text-2xl text-[#231B15] mt-1 font-mono">
                    {result ? `${result.inference_time_ms.toFixed(1)} ms` : "—"}
                  </div>
                </div>
              </div>

              {/* Detection Workspace Canvas */}
              <div className="bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-4 sm:p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#C87B06]" />
                    <span className="font-display font-bold text-sm text-[#231B15]">
                      {result ? "Detection Output" : "Image Preview Workspace"}
                    </span>
                  </div>

                  {result && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-full bg-[#FDF6E4] p-1 border border-[#ECE1C8] text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setViewMode("canvas")}
                          className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                            viewMode === "canvas"
                              ? "bg-[#231B15] text-white"
                              : "text-[#5C4F44] hover:text-[#231B15]"
                          }`}
                        >
                          Canvas Boxes
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode("yolo")}
                          className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                            viewMode === "yolo"
                              ? "bg-[#231B15] text-white"
                              : "text-[#5C4F44] hover:text-[#231B15]"
                          }`}
                        >
                          YOLOv8 Output
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleDownloadAnnotated}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F5A623] hover:bg-[#E09212] text-[#231B15] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Annotated Image
                      </button>
                    </div>
                  )}
                </div>

                <div className="relative rounded-2xl overflow-hidden bg-[#FDF6E4]/60 border border-[#ECE1C8] min-h-[380px] sm:min-h-[430px] flex items-center justify-center">
                  {!previewUrl ? (
                    <div className="text-center p-8 max-w-md space-y-3">
                      <motion.div
                        animate={{ y: [0, -6, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="w-20 h-20 mx-auto hex-mask overflow-hidden border-2 border-[#F5A623] shadow-sm"
                      >
                        <img
                          src="/images/honeycomb-bee-art.jpg"
                          alt="Honeycomb bee preview placeholder"
                          className="w-full h-full object-cover"
                        />
                      </motion.div>
                      <p className="font-display font-bold text-base text-[#231B15]">
                        Ready for Queen Bee Detection
                      </p>
                      <p className="text-xs sm:text-sm text-[#6B5D51] leading-relaxed">
                        Upload an image containing honeybees—or pick one of the sample frames on the
                        left—and click <strong>Detect Queen Bee</strong> to inspect the colony.
                      </p>
                    </div>
                  ) : (
                    <>
                      {viewMode === "yolo" && result?.annotated_image ? (
                        <img
                          src={result.annotated_image}
                          alt="YOLOv8 annotated detection result"
                          className="w-full max-h-[520px] object-contain"
                        />
                      ) : (
                        <canvas
                          ref={canvasRef}
                          className="max-w-full max-h-[520px] w-auto h-auto object-contain block"
                        />
                      )}

                      {isLoading && (
                        <motion.div
                          initial={{ top: "0%" }}
                          animate={{ top: ["0%", "96%", "0%"] }}
                          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                          className="absolute inset-x-0 h-1 bg-[#F5A623] shadow-[0_0_14px_#F5A623] pointer-events-none"
                        />
                      )}
                    </>
                  )}
                </div>

                {result && (
                  <div className="mt-4 pt-3.5 border-t border-[#ECE1C8]">
                    {result.detections.length > 0 ? (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {result.detections.map((det) => (
                          <div
                            key={det.id}
                            onMouseEnter={() => setHighlightedId(det.id)}
                            onMouseLeave={() => setHighlightedId(null)}
                            className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white border border-[#ECE1C8] hover:border-[#F5A623] transition-colors text-xs"
                          >
                            <div>
                              <span className="font-bold text-[#231B15]">Queen Bee #{det.id}</span>
                              <span className="block font-mono text-[11px] text-[#6B5D51]">
                                Box: [{det.bbox.map((v) => Math.round(v)).join(", ")}]
                              </span>
                            </div>
                            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                              {(det.confidence * 100).toFixed(2)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-[#9B5D00] bg-[#FEF4D8]/70 border border-[#F5A623]/30 rounded-xl px-4 py-2.5">
                        No Queen Bee detected in this image at the{" "}
                        <span className="font-mono font-bold">
                          {(result.confidence_threshold * 100).toFixed(0)}%
                        </span>{" "}
                        confidence threshold.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
}
