import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  RotateCcw,
  Check,
  X,
  FlipHorizontal,
  Upload,
  AlertCircle,
  Timer,
  Hand,
} from "lucide-react";
import { ALPHABET_GUIDES } from "../data/alphabetData";
import {
  getCustomSignForLetter,
  getCustomSignDatabase,
  setCustomSignForLetter,
} from "../utils/customSignDatabase";
import {
  playPopSound,
  triggerHaptic,
  playCelebrationSound,
} from "../utils/audioUtils";

interface LiveSignCaptureModalProps {
  letter: string;
  isOpen: boolean;
  onClose: () => void;
  onSaved: (letter: string) => void;
  onLetterChange?: (letter: string) => void;
}

const ALL_LETTERS = Object.keys(ALPHABET_GUIDES);

export const LiveSignCaptureModal: React.FC<LiveSignCaptureModalProps> = ({
  letter,
  isOpen,
  onClose,
  onSaved,
  onLetterChange,
}) => {
  const [activeLetter, setActiveLetter] = useState<string>(() =>
    (letter || "A").trim().toUpperCase()
  );
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeLetterBtnRef = useRef<HTMLButtonElement | null>(null);

  // Sync activeLetter whenever parent's letter prop or modal open state changes
  useEffect(() => {
    if (letter) {
      const normalized = letter.trim().toUpperCase();
      if (normalized) {
        setActiveLetter(normalized);
      }
    }
  }, [letter, isOpen]);

  // Lock background page scroll & keep modal centered in viewport
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const scrollTimer = window.setTimeout(() => {
      activeLetterBtnRef.current?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }, 80);

    return () => {
      window.clearTimeout(scrollTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Scroll active letter chip into center when user switches letters inside modal
  useEffect(() => {
    if (!isOpen) return;
    activeLetterBtnRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeLetter, isOpen]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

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

      streamRef.current = mediaStream;
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      console.warn("Camera access error:", err);
      setCameraError(
        "Kamera belum dapat diakses langsung. Anda tetap bisa memilih foto dari galeri di bawah."
      );
    }
  };

  // Start Camera when modal opens or facingMode changes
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
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    };
  }, [isOpen, facingMode]);

  const handleSelectLetterInModal = (nextChar: string) => {
    const clean = nextChar.trim().toUpperCase();
    if (!clean || clean === activeLetter) return;
    triggerHaptic(25);
    playPopSound();
    setActiveLetter(clean);
    onLetterChange?.(clean);

    // If user already snapped an image for the previous letter, resume live camera for the new letter
    if (capturedImage) {
      setCapturedImage(null);
      startCamera(facingMode);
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
    const size = Math.min(video.videoWidth, video.videoHeight) || 420;

    canvas.width = 420;
    canvas.height = 420;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      const startX = (video.videoWidth - size) / 2;
      const startY = (video.videoHeight - size) / 2;

      if (facingMode === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }

      ctx.drawImage(video, startX, startY, size, size, 0, 0, 420, 420);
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
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
    }
    countdownTimerRef.current = window.setInterval(() => {
      count -= 1;
      if (count <= 0) {
        if (countdownTimerRef.current) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(null);
        takeSnapshot();
      } else {
        triggerHaptic(30);
        setCountdown(count);
      }
    }, 1000);
  };

  // Handle File Upload with automatic compression & input reset
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        const img = new Image();
        img.onload = () => {
          const maxDim = 420;
          let w = img.width || 420;
          let h = img.height || 420;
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
    const targetLetter = (activeLetter || "A").trim().toUpperCase();
    setIsProcessing(true);
    triggerHaptic([60, 40, 80]);
    playCelebrationSound();

    setCustomSignForLetter(targetLetter, capturedImage);
    setIsProcessing(false);
    onSaved(targetLetter);
    onClose();
  };

  if (!isOpen || typeof document === "undefined") return null;

  const upperLetter = (activeLetter || "A").trim().toUpperCase();
  const customDb = getCustomSignDatabase();
  const existingSignPhoto = getCustomSignForLetter(upperLetter);
  const letterGuide = ALPHABET_GUIDES[upperLetter];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Upload Foto Live Huruf ${upperLetter}`}
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fadeIn overflow-y-auto"
    >
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Centered Modal Container */}
      <div className="relative my-auto w-full max-w-md max-h-[92dvh] bg-white rounded-[1.75rem] sm:rounded-[2.25rem] shadow-2xl border-4 border-yellow-300 flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white border-b-2 border-blue-950 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 bg-yellow-400 text-slate-950 rounded-xl shadow-md flex items-center justify-center font-black font-mono text-xl shrink-0">
              {upperLetter}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black leading-tight truncate">
                Foto Live Isyarat Huruf &ldquo;{upperLetter}&rdquo;
              </h3>
              <p className="text-[11px] text-blue-200 font-medium truncate">
                {existingSignPhoto
                  ? `Ubah / perbarui foto database huruf ${upperLetter}`
                  : `Rekam foto database untuk huruf ${upperLetter}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-full transition-all cursor-pointer flex items-center justify-center shrink-0"
            title="Tutup Kamera"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Quick A-Z Letter Switcher Strip (allows checking/modifying any letter directly) */}
        <div className="px-3.5 sm:px-5 py-2 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">
              Pilih Huruf yang Diubah:
            </span>
            <span className="text-[10px] font-bold text-blue-700">
              Aktif: Huruf {upperLetter}
            </span>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
            {ALL_LETTERS.map((char) => {
              const isSelected = char === upperLetter;
              const hasSaved = Boolean(customDb[char]);
              return (
                <button
                  key={char}
                  ref={isSelected ? activeLetterBtnRef : null}
                  type="button"
                  onClick={() => handleSelectLetterInModal(char)}
                  className={`relative min-w-[32px] h-8 px-2 rounded-lg font-mono font-black text-xs transition-all cursor-pointer shrink-0 flex items-center justify-center ${
                    isSelected
                      ? "bg-yellow-400 text-slate-950 ring-2 ring-blue-700 shadow-xs"
                      : hasSaved
                      ? "bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {char}
                  {hasSaved && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3 flex flex-col items-center">
          {/* Existing Database Photo Reference + Finger Hint */}
          <div className="w-full flex items-center gap-2.5 p-2.5 rounded-2xl bg-blue-50/80 border border-blue-200">
            {existingSignPhoto ? (
              <img
                src={existingSignPhoto}
                alt={`Database huruf ${upperLetter} saat ini`}
                className="w-12 h-12 rounded-xl object-cover border-2 border-yellow-400 bg-white shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-blue-100 border border-blue-300 flex items-center justify-center shrink-0">
                <Hand className="w-5 h-5 text-blue-700" />
              </div>
            )}
            <div className="min-w-0 flex-1 text-left">
              <span className="text-[11px] font-black text-blue-950 block">
                {existingSignPhoto
                  ? `Foto Database Huruf "${upperLetter}" Saat Ini`
                  : `Panduan Isyarat Huruf "${upperLetter}"`}
              </span>
              <p className="text-[11px] text-slate-600 font-medium line-clamp-2 leading-snug">
                {letterGuide?.hand_sign_description ||
                  `Peragakan isyarat tangan huruf ${upperLetter} di tengah kotak.`}
              </p>
            </div>
          </div>

          {/* Camera Error Message */}
          {cameraError && (
            <div className="w-full p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* VIEWPORT AREA: Live Stream vs Captured Preview */}
          <div className="relative w-full aspect-square max-w-[285px] sm:max-w-[310px] bg-slate-900 rounded-3xl overflow-hidden shadow-inner border-2 border-blue-200 flex items-center justify-center">
            {!capturedImage ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover brightness-110 contrast-[1.04] ${
                    facingMode === "user" ? "-scale-x-100" : ""
                  }`}
                />

                {/* Hand Sign Position Guide Box */}
                <div className="absolute inset-4 border-2 border-dashed border-yellow-400/85 rounded-2xl pointer-events-none flex flex-col items-center justify-between p-2.5">
                  <span className="text-[10px] font-black uppercase text-yellow-300 bg-slate-950/75 px-2.5 py-0.5 rounded-full">
                    Posisikan Tangan di Tengah
                  </span>

                  <span className="text-xs font-black text-white bg-blue-900/85 border border-yellow-300/60 px-3 py-0.5 rounded-lg">
                    Target: Huruf {upperLetter}
                  </span>
                </div>

                {/* Countdown Overlay */}
                {countdown !== null && (
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-20">
                    <div className="w-20 h-20 bg-yellow-400 text-slate-950 rounded-full flex items-center justify-center text-4xl font-black shadow-2xl">
                      {countdown}
                    </div>
                  </div>
                )}

                {/* Flip Camera Button */}
                <button
                  type="button"
                  onClick={toggleFacingMode}
                  className="absolute top-2.5 right-2.5 p-2 bg-slate-950/75 hover:bg-slate-950/90 text-white rounded-full border border-white/20 active:scale-95 shadow-md cursor-pointer transition-all"
                  title="Ganti Kamera Depan/Belakang"
                >
                  <FlipHorizontal className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="relative w-full h-full flex items-center justify-center bg-white">
                <img
                  src={capturedImage}
                  alt={`Hasil Foto Isyarat ${upperLetter}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5 bg-emerald-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-lg shadow-md flex items-center gap-1">
                  <Check className="w-3 h-3 stroke-[3]" /> Siap Disimpan ke Huruf {upperLetter}
                </div>
              </div>
            )}
          </div>

          {/* CONTROLS AREA */}
          {!capturedImage ? (
            <div className="w-full flex flex-col items-center gap-2.5 pt-0.5">
              <div className="flex items-center justify-center gap-2.5 sm:gap-3 w-full">
                {/* 3-Second Timer Capture */}
                <button
                  type="button"
                  onClick={startCountdownCapture}
                  disabled={countdown !== null}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-blue-50 text-blue-900 font-bold text-xs rounded-2xl border border-slate-200 flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
                  title="Ambil foto dengan hitungan mundur 3 detik"
                >
                  <Timer className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Timer 3d</span>
                </button>

                {/* Main Shutter Snap Button */}
                <button
                  id="btn-shutter-live-cam"
                  type="button"
                  onClick={takeSnapshot}
                  disabled={countdown !== null}
                  className="w-15 h-15 bg-yellow-400 hover:bg-yellow-300 active:scale-90 rounded-full border-4 border-white shadow-xl flex items-center justify-center text-slate-950 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                  title={`Jepret Foto Huruf ${upperLetter}`}
                >
                  <Camera className="w-6 h-6 stroke-[2.5]" />
                </button>

                {/* Pick from gallery */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-blue-50 text-slate-800 font-bold text-xs rounded-2xl border border-slate-200 flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
                  title={`Pilih foto galeri untuk huruf ${upperLetter}`}
                >
                  <Upload className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>Galeri</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col gap-2 pt-0.5">
              <button
                id="btn-gunakan-foto-isyarat"
                type="button"
                onClick={handleSaveSign}
                disabled={isProcessing}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-black text-xs sm:text-sm rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Simpan Foto untuk Huruf &ldquo;{upperLetter}&rdquo;</span>
              </button>

              <button
                type="button"
                onClick={handleRetake}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-800 font-extrabold text-xs rounded-2xl flex items-center justify-center gap-1.5 border border-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Foto Ulang Huruf &ldquo;{upperLetter}&rdquo;</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-600 font-bold">
            Tersimpan ke Cloud untuk huruf <strong>{upperLetter}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-black text-xs rounded-xl cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
