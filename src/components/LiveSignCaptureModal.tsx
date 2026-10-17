import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  RotateCcw,
  Check,
  X,
  FlipHorizontal,
  Upload,
  AlertCircle,
  Timer,
  Sparkles,
  Hand,
} from "lucide-react";
import { setCustomSignForLetter } from "../utils/customSignDatabase";
import { playPopSound, triggerHaptic, playCelebrationSound } from "../utils/audioUtils";

interface LiveSignCaptureModalProps {
  letter: string;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (letter: string) => void;
}

export const LiveSignCaptureModal: React.FC<LiveSignCaptureModalProps> = ({
  letter,
  isOpen,
  onClose,
  onSaved,
}) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const countdownTimerRef = useRef<any>(null);

  const upperLetter = (letter || "A").toUpperCase();

  // Start Camera when modal opens
  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      setCameraError(null);
      setCountdown(null);
      startCamera(facingMode);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [isOpen, facingMode]);

  const startCamera = async (mode: "user" | "environment") => {
    try {
      stopCamera();
      setCameraError(null);

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      console.warn("Camera access error:", err);
      setCameraError(
        "Tidak dapat mengakses kamera: " +
          (err.message || "Pastikan izin kamera diaktifkan pada browser.")
      );
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const toggleFacingMode = () => {
    triggerHaptic(30);
    playPopSound();
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  // Instant Snapshot from Video Stream
  const takeSnapshot = () => {
    if (!videoRef.current) return;
    triggerHaptic(50);
    playPopSound();

    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const size = Math.min(video.videoWidth, video.videoHeight) || 400;

    // Crop square from center of video feed
    canvas.width = 400;
    canvas.height = 400;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      const startX = (video.videoWidth - size) / 2;
      const startY = (video.videoHeight - size) / 2;

      // If user facing mode, mirror horizontally for natural feel
      if (facingMode === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }

      ctx.drawImage(video, startX, startY, size, size, 0, 0, 400, 400);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      setCapturedImage(dataUrl);
      stopCamera();
    }
  };

  // 3-Second Timer Capture
  const startCountdownCapture = () => {
    triggerHaptic(40);
    playPopSound();
    setCountdown(3);

    let count = 3;
    countdownTimerRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(countdownTimerRef.current);
        setCountdown(null);
        takeSnapshot();
      } else {
        triggerHaptic(30);
        setCountdown(count);
      }
    }, 1000);
  };

  // Handle File Upload as an alternative
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        const img = new Image();
        img.onload = () => {
          const maxDim = 400;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const compressed = canvas.toDataURL("image/jpeg", 0.88);
            setCapturedImage(compressed);
            stopCamera();
          }
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRetake = () => {
    triggerHaptic(30);
    playPopSound();
    setCapturedImage(null);
    startCamera(facingMode);
  };

  const handleSaveSign = () => {
    if (!capturedImage) return;
    setIsProcessing(true);
    triggerHaptic([60, 40, 80]);
    playCelebrationSound();

    setCustomSignForLetter(upperLetter, capturedImage);
    setIsProcessing(false);
    onSaved(upperLetter);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-md max-h-[92vh] bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border-4 border-yellow-300 flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-r from-blue-900 to-indigo-900 text-white border-b-2 border-blue-950 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-yellow-400 text-slate-950 rounded-xl shadow-md">
              <Camera className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black leading-tight">
                Ambil Foto Isyarat SIBI
              </h3>
              <p className="text-[11px] text-blue-200 font-medium">
                Kamera Live untuk Huruf{" "}
                <span className="text-yellow-400 font-black font-mono">"{upperLetter}"</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-full transition-all cursor-pointer flex items-center justify-center"
            title="Tutup Kamera"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 flex flex-col items-center">
          {/* Target Letter Pill */}
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-full">
            <Hand className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-black text-blue-950">
              Peragakan Isyarat Huruf: <span className="text-sm font-mono text-blue-700 underline">{upperLetter}</span>
            </span>
          </div>

          {/* Camera Error Message */}
          {cameraError && (
            <div className="w-full p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* VIEWPORT AREA: Live Stream vs Captured Preview */}
          <div className="relative w-full aspect-square max-w-[320px] bg-slate-900 rounded-3xl overflow-hidden shadow-inner border-2 border-blue-200 flex items-center justify-center">
            {/* 1. Live Camera Stream */}
            {!capturedImage && (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    facingMode === "user" ? "-scale-x-100" : ""
                  }`}
                />

                {/* Hand Sign Position Guide Box */}
                <div className="absolute inset-4 sm:inset-6 border-2 border-dashed border-yellow-400/80 rounded-2xl pointer-events-none flex flex-col items-center justify-between p-3 bg-yellow-400/5">
                  <span className="text-[10px] font-black uppercase text-yellow-300 bg-slate-950/70 px-2 py-0.5 rounded-full backdrop-blur-sm">
                    Posisikan Jari Tangan di Sini
                  </span>

                  <div className="w-12 h-12 rounded-full border border-yellow-400/40 flex items-center justify-center">
                    <Hand className="w-6 h-6 text-yellow-300/60 animate-pulse" />
                  </div>

                  <span className="text-[9px] font-bold text-white/90 bg-slate-950/70 px-2 py-0.5 rounded-md">
                    Huruf {upperLetter}
                  </span>
                </div>

                {/* Countdown Overlay */}
                {countdown !== null && (
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-20 animate-fadeIn">
                    <div className="w-20 h-20 bg-yellow-400 text-slate-950 rounded-full flex items-center justify-center text-4xl font-black shadow-2xl animate-ping">
                      {countdown}
                    </div>
                  </div>
                )}

                {/* Flip Camera Button */}
                <button
                  onClick={toggleFacingMode}
                  className="absolute top-3 right-3 p-2 bg-slate-950/70 hover:bg-slate-950/90 text-white rounded-full backdrop-blur-sm border border-white/20 active:scale-95 shadow-md cursor-pointer transition-all"
                  title="Ganti Kamera Depan/Belakang"
                >
                  <FlipHorizontal className="w-4 h-4" />
                </button>
              </>
            )}

            {/* 2. Captured Image Preview */}
            {capturedImage && (
              <div className="relative w-full h-full flex items-center justify-center bg-white animate-scaleUp">
                <img
                  src={capturedImage}
                  alt={`Hasil Foto Isyarat ${upperLetter}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 bg-emerald-500 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                  <Check className="w-3 h-3 stroke-[3]" /> Foto Berhasil Diambil
                </div>
              </div>
            )}
          </div>

          {/* CONTROLS AREA */}
          {!capturedImage ? (
            <div className="w-full flex flex-col items-center gap-3 pt-1">
              {/* Capture Buttons */}
              <div className="flex items-center gap-3">
                {/* 3-Second Timer Capture */}
                <button
                  onClick={startCountdownCapture}
                  disabled={countdown !== null}
                  className="px-3.5 py-2.5 bg-slate-100 hover:bg-blue-50 text-blue-900 font-bold text-xs rounded-2xl border border-slate-200 flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer disabled:opacity-50"
                  title="Ambil foto dengan hitungan mundur 3 detik"
                >
                  <Timer className="w-4 h-4 text-blue-600" />
                  <span>Timer 3 Detik</span>
                </button>

                {/* Main Shutter Snap Button */}
                <button
                  id="btn-shutter-live-cam"
                  onClick={takeSnapshot}
                  disabled={countdown !== null}
                  className="w-16 h-16 bg-yellow-400 hover:bg-yellow-300 active:scale-90 rounded-full border-4 border-white shadow-xl flex items-center justify-center text-slate-950 transition-all cursor-pointer disabled:opacity-50"
                  title="Ambil Foto Sekarang"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-950" />
                </button>

                {/* Pick from file fallback */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2.5 bg-slate-100 hover:bg-blue-50 text-slate-700 font-bold text-xs rounded-2xl border border-slate-200 flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                  title="Pilih foto dari galeri atau berkas"
                >
                  <Upload className="w-4 h-4 text-slate-600" />
                  <span>Dari Galeri</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500 font-medium text-center">
                Tekan tombol bulat kuning untuk mengambil foto isyarat tangan Anda.
              </p>
            </div>
          ) : (
            /* PREVIEW CONFIRMATION CONTROLS */
            <div className="w-full flex flex-col gap-2.5 pt-1">
              <button
                id="btn-gunakan-foto-isyarat"
                onClick={handleSaveSign}
                disabled={isProcessing}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 active:scale-98 text-white font-black text-xs sm:text-sm rounded-2xl shadow-[0_4px_0_#047857] flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Gunakan Foto Ini untuk Huruf "{upperLetter}"</span>
              </button>

              <button
                onClick={handleRetake}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-800 font-extrabold text-xs rounded-2xl flex items-center justify-center gap-1.5 border border-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ambil Foto Ulang</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div className="px-5 sm:px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-shrink-0">
          <span className="text-[11px] text-slate-500 font-bold">
            Foto otomatis tersimpan untuk huruf {upperLetter}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-black text-xs rounded-xl cursor-pointer"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
};
