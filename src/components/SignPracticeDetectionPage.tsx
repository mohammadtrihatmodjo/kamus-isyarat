import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Hand,
  Camera,
  Power,
  Sparkles,
  Volume2,
  FlipHorizontal,
  Star,
  Zap,
  Trophy,
  AlertCircle,
  CheckCircle2,
  Upload,
  BookOpen,
  Info,
  RefreshCw,
  Eye,
} from "lucide-react";
import confetti from "canvas-confetti";
import { ALPHABET_GUIDES } from "../data/alphabetData";
import { SignHandSvg } from "./SignHandSvg";
import { LetterGuide, SignDetectionResult } from "../types";
import {
  getCustomSignForLetter,
  getCustomSignDatabase,
} from "../utils/customSignDatabase";
import {
  speakWordIndonesian,
  playPopSound,
  playCelebrationSound,
  triggerHaptic,
} from "../utils/audioUtils";
import { recordStudentActivity } from "../utils/studentProgress";

interface SignPracticeDetectionPageProps {
  initialLetter?: string;
  onNavigateToDictionary?: () => void;
}

const FIST_COMPARISON_GUIDE: Array<{
  letter: string;
  badge: string;
  rule: string;
}> = [
  {
    letter: "A",
    badge: "Jempol di Luar",
    rule: "4 jari rapat menghadap depan, jempol tegak lurus di SAMPING LUAR telunjuk.",
  },
  {
    letter: "T",
    badge: "Telunjuk Atas Jempol",
    rule: "Kepalan menyamping: jempol berdiri tegak dan 1 jari telunjuk melengkung menutup rapat di atas ujung jempol.",
  },
  {
    letter: "N",
    badge: "2 Jari + Jempol Sela",
    rule: "2 jari (telunjuk & tengah) dilipat turun, ujung jempol menyembul jelas di celah antara jari tengah & manis.",
  },
  {
    letter: "M",
    badge: "3 Jari Berjajar",
    rule: "3 jari (telunjuk, tengah, manis) dilipat turun berjajar di atas jempol, kelingking di samping luar.",
  },
  {
    letter: "S",
    badge: "Jempol di Depan",
    rule: "4 jari mengepal rapat dulu, jempol melintang di DEPAN permukaan buku jari.",
  },
];

export const SignPracticeDetectionPage: React.FC<SignPracticeDetectionPageProps> = ({
  onNavigateToDictionary,
}) => {
  // Camera & Stream states
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Auto-scan / Interval detection
  const [isAutoScanActive, setIsAutoScanActive] = useState<boolean>(false);
  const [autoScanCountdown, setAutoScanCountdown] = useState<number>(4);

  // Capture & Detection status
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [detectionResult, setDetectionResult] = useState<SignDetectionResult | null>(null);

  // Custom Photo Database version tracker
  const [, setCustomDbVersion] = useState<number>(0);

  // History of free-guess detections in this session
  const [sessionHistory, setSessionHistory] = useState<
    Array<{
      detected: string;
      status: string;
      score: number;
      confidence: number;
      timestamp: number;
    }>
  >([]);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const autoScanTimerRef = useRef<any>(null);

  // Listen to custom database updates
  useEffect(() => {
    const handleDbUpdate = () => {
      setCustomDbVersion((v) => v + 1);
    };
    window.addEventListener("sibi_sign_updated", handleDbUpdate);
    return () => window.removeEventListener("sibi_sign_updated", handleDbUpdate);
  }, []);

  const customDatabase = getCustomSignDatabase();
  const customCount = Object.keys(customDatabase).length;

  // ==========================================
  // CAMERA LIFECYCLE
  // ==========================================
  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      } catch (err) {
        console.warn("Error stopping stream tracks:", err);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (facing: "user" | "environment" = facingMode) => {
      try {
        cleanupStream();
        setCameraError(null);

        if (!navigator?.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error(
            "Peramban ini tidak mendukung akses kamera langsung. Gunakan tombol 'Unggah Foto' di bawah untuk mendeteksi isyarat."
          );
        }

        let newStream: MediaStream | null = null;

        try {
          newStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: facing === "environment" ? { ideal: "environment" } : "user",
              width: { ideal: 1280, min: 480 },
              height: { ideal: 720, min: 360 },
            },
            audio: false,
          });
        } catch {
          try {
            newStream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: facing },
              audio: false,
            });
          } catch {
            newStream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          }
        }

        if (!newStream) {
          throw new Error("Gagal memperoleh aliran video kamera.");
        }

        streamRef.current = newStream;
        setIsCameraActive(true);

        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
          videoRef.current.muted = true;
          videoRef.current.setAttribute("playsinline", "true");
          videoRef.current.setAttribute("webkit-playsinline", "true");
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(() => {});
          };
          videoRef.current.play().catch(() => {});
        }
      } catch (err: any) {
        console.warn("Camera init error:", err);
        cleanupStream();
        setIsCameraActive(false);
        setIsAutoScanActive(false);
        setCameraError(
          err.message ||
            "Kamera tidak dapat diakses. Pastikan izin kamera disetujui atau gunakan tombol 'Unggah Foto'."
        );
      }
    },
    [facingMode, cleanupStream]
  );

  const stopCamera = useCallback(() => {
    cleanupStream();
    setIsCameraActive(false);
    setIsAutoScanActive(false);
  }, [cleanupStream]);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      cleanupStream();
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [isCameraActive]);

  const toggleCameraPower = () => {
    triggerHaptic(40);
    playPopSound();
    if (isCameraActive) {
      stopCamera();
    } else {
      startCamera(facingMode);
    }
  };

  const toggleFacingMode = () => {
    triggerHaptic(30);
    playPopSound();
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    if (isCameraActive) {
      startCamera(nextFacing);
    }
  };

  const handleRetryCamera = () => {
    triggerHaptic(30);
    playPopSound();
    startCamera(facingMode);
  };

  // ==========================================
  // FAST DUAL-SCALE SNAPSHOT (~80KB TOTAL: 640px FULL + 512px SHARP HAND CROP)
  // ==========================================
  const extractDualFramesFromSource = (
    source: HTMLVideoElement | HTMLImageElement,
    srcWidth: number,
    srcHeight: number,
    mirrorHorizontal: boolean
  ): { fullBase64: string; zoomedCropBase64: string } | null => {
    if (srcWidth <= 0 || srcHeight <= 0) return null;

    // 1. Full wrist & orientation context frame (max 640px, ~40KB JPEG)
    const maxDim = 640;
    let targetW = srcWidth;
    let targetH = srcHeight;
    if (targetW > maxDim || targetH > maxDim) {
      if (targetW > targetH) {
        targetH = Math.round((targetH * maxDim) / targetW);
        targetW = maxDim;
      } else {
        targetW = Math.round((targetW * maxDim) / targetH);
        targetH = maxDim;
      }
    }

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = targetW;
    fullCanvas.height = targetH;
    const fullCtx = fullCanvas.getContext("2d");
    if (!fullCtx) return null;

    fullCtx.imageSmoothingEnabled = true;
    fullCtx.imageSmoothingQuality = "high";
    if (mirrorHorizontal) {
      fullCtx.translate(targetW, 0);
      fullCtx.scale(-1, 1);
    }
    fullCtx.drawImage(source, 0, 0, targetW, targetH);
    const fullBase64 = fullCanvas.toDataURL("image/jpeg", 0.8);

    // 2. High-detail center hand crop extracted directly from native source resolution into 512x512 (~38KB JPEG)
    // Central 78% square keeps outer index finger & thumb slot crystal clear for T, M, N, A, S
    const rawCropSide = Math.round(Math.min(srcWidth, srcHeight) * 0.78);
    const rawSx = Math.max(0, Math.round((srcWidth - rawCropSide) / 2));
    const rawSy = Math.max(0, Math.round((srcHeight - rawCropSide) / 2));

    const cropCanvas = document.createElement("canvas");
    cropCanvas.width = 512;
    cropCanvas.height = 512;
    const cropCtx = cropCanvas.getContext("2d");
    let zoomedCropBase64 = fullBase64;
    if (cropCtx) {
      cropCtx.imageSmoothingEnabled = true;
      cropCtx.imageSmoothingQuality = "high";
      if (mirrorHorizontal) {
        cropCtx.translate(512, 0);
        cropCtx.scale(-1, 1);
      }
      cropCtx.drawImage(
        source,
        rawSx,
        rawSy,
        rawCropSide,
        rawCropSide,
        0,
        0,
        512,
        512
      );
      zoomedCropBase64 = cropCanvas.toDataURL("image/jpeg", 0.84);
    }

    return { fullBase64, zoomedCropBase64 };
  };

  const captureDualFrames = (): { fullBase64: string; zoomedCropBase64: string } | null => {
    if (!videoRef.current || !isCameraActive) return null;
    try {
      const video = videoRef.current;
      const width = video.videoWidth || video.clientWidth || 640;
      const height = video.videoHeight || video.clientHeight || 480;
      return extractDualFramesFromSource(
        video,
        width,
        height,
        facingMode === "user"
      );
    } catch (err) {
      console.error("Frame capture error:", err);
      return null;
    }
  };

  // Analyze Free Sign Image (Tebak Bebas Isyarat SIBI A–Z)
  const analyzeSignImage = async (fullBase64: string, zoomedCropBase64?: string) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    triggerHaptic(40);
    playPopSound();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000);

    try {
      const response = await fetch("/api/detect-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          snapshotBase64: fullBase64,
          zoomedCropBase64: zoomedCropBase64 || null,
        }),
        signal: controller.signal,
      });

      const resJson = await response.json();
      if (!response.ok || !resJson.success || !resJson.data) {
        throw new Error(
          resJson.error || "Gagal menganalisis gambar isyarat. Silakan coba klik Deteksi lagi."
        );
      }

      const result: SignDetectionResult = {
        ...resJson.data,
        snapshot_url: zoomedCropBase64 || fullBase64,
        timestamp: Date.now(),
      };

      setDetectionResult(result);

      if (result.hand_detected === false || result.detected_letter === "-") {
        playPopSound();
        speakWordIndonesian(
          "Tangan belum terlihat di kamera. Ayo angkat tanganmu ke kotak tengah layar."
        );
        return;
      }

      // Record in local session history
      setSessionHistory((prev) => [
        {
          detected: result.detected_letter,
          status: result.status,
          score: result.skor_persen,
          confidence: result.confidence_percent,
          timestamp: Date.now(),
        },
        ...prev.slice(0, 19),
      ]);

      // Record to Teacher Progress Dashboard when student is logged in
      recordStudentActivity({
        targetWord: `Isyarat Huruf ${result.detected_letter}`,
        activityType: "kuis_sibi",
        kategori: "Tebak Bebas Isyarat SIBI",
        skor: result.skor_persen || 85,
        status:
          result.skor_persen >= 85
            ? "Sangat Bagus"
            : result.skor_persen >= 70
            ? "Bagus"
            : "Perlu Bimbingan",
        bintang: result.bintang || 2,
        catatanDetail: `Terdeteksi Huruf ${result.detected_letter} (${result.confidence_percent}% keyakinan). ${result.analisis_posisi_jari}`,
      });

      // Audio & Confetti Feedback
      if (result.bintang === 3 || result.status.includes("BENAR")) {
        playCelebrationSound();
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.6 },
        });
        speakWordIndonesian(
          `Terdeteksi huruf ${result.detected_letter}! Bentuk isyarat tanganmu sudah sangat jelas dan tepat!`
        );
      } else if (result.bintang === 2 || result.status.includes("MENDEKATI")) {
        playPopSound();
        speakWordIndonesian(
          `Terdeteksi huruf ${result.detected_letter}. Bentuk jarimu sudah mendekati tepat.`
        );
      } else {
        playPopSound();
        speakWordIndonesian(
          `Terdeteksi mendekati huruf ${result.detected_letter}. Perhatikan saran posisi jari di layar ya.`
        );
      }
    } catch (err: any) {
      console.error("Sign detection error:", err);
      const isTimeout = err?.name === "AbortError";
      setAnalysisError(
        isTimeout
          ? "Koneksi internet sedang lambat. Silakan tekan Tebak Isyarat Sekarang sekali lagi."
          : err.message ||
              "Koneksi analisis sedang sibuk. Pastikan tangan terlihat terang lalu klik Deteksi Isyarat lagi."
      );
    } finally {
      clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  const handlePerformDetection = async () => {
    if (isAnalyzing) return;
    if (!isCameraActive) {
      startCamera(facingMode);
      return;
    }

    const frames = captureDualFrames();
    if (!frames) {
      setCameraError(
        "Kamera sedang menyiapkan gambar, coba klik 'Tebak Isyarat Sekarang' sekali lagi."
      );
      return;
    }

    await analyzeSignImage(frames.fullBase64, frames.zoomedCropBase64);
  };

  // Compress multi-megapixel mobile camera photos into fast ~80KB dual-scale frames before sending
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    triggerHaptic(30);
    playPopSound();

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const frames = extractDualFramesFromSource(
          img,
          img.naturalWidth || img.width || 640,
          img.naturalHeight || img.height || 480,
          false
        );
        URL.revokeObjectURL(objectUrl);
        if (frames) {
          await analyzeSignImage(frames.fullBase64, frames.zoomedCropBase64);
        }
      } catch {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        if (base64) {
          await analyzeSignImage(base64);
        }
      };
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  };

  // ==========================================
  // AUTO-SCAN INTERVAL
  // ==========================================
  useEffect(() => {
    if (!isAutoScanActive || !isCameraActive) {
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
      return;
    }

    setAutoScanCountdown(4);
    autoScanTimerRef.current = setInterval(() => {
      setAutoScanCountdown((prev) => {
        if (prev <= 1) {
          setTimeout(() => {
            handlePerformDetection();
          }, 0);
          return 4;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
    };
  }, [isAutoScanActive, isCameraActive]);

  const toggleAutoScan = () => {
    triggerHaptic(30);
    playPopSound();
    if (!isCameraActive && !isAutoScanActive) {
      setIsCameraActive(true);
    }
    setIsAutoScanActive((prev) => !prev);
  };

  const detectedLetterKey =
    detectionResult?.detected_letter && ALPHABET_GUIDES[detectionResult.detected_letter]
      ? detectionResult.detected_letter
      : null;
  const detectedGuide: LetterGuide | null = detectedLetterKey
    ? ALPHABET_GUIDES[detectedLetterKey]
    : null;
  const detectedTeacherPhoto = detectedLetterKey
    ? getCustomSignForLetter(detectedLetterKey)
    : null;

  return (
    <div className="space-y-4 sm:space-y-6 pb-8 animate-in fade-in duration-300">
      {/* HEADER SECTION: TEBAK BEBAS ISYARAT SIBI (PROPORTIONAL ON MOBILE & DESKTOP) */}
      <section className="bg-gradient-to-r from-indigo-800 via-indigo-700 to-blue-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-md relative overflow-hidden border border-indigo-400/30">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-amber-300 flex-wrap">
              <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Tebak Bebas Isyarat SIBI (A–Z)</span>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-200">Akurasi Tinggi A, T, N, M, S</span>
            </div>
            <h1 className="text-lg sm:text-2xl md:text-3xl font-black tracking-tight flex items-center gap-2">
              <Hand className="w-5 h-5 sm:w-7 sm:h-7 text-amber-300 shrink-0" />
              <span>Tebak Bebas Isyarat Tangan AI</span>
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100 max-w-2xl font-medium leading-relaxed">
              Peragakan abjad SIBI (A–Z) di depan kamera. Sistem memeriksa sela jari dan posisi ibu jari agar{" "}
              <strong>Huruf T, M, N, S, dan A</strong> terbaca tepat.
            </p>
          </div>

          {/* Database Info & Dictionary Shortcut */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5 bg-slate-950/35 px-3 py-2 sm:p-3 rounded-xl sm:rounded-2xl border border-white/15 shrink-0">
            <div className="text-left sm:text-right pr-2 sm:border-r border-white/15">
              <span className="text-[10px] sm:text-[11px] text-indigo-200 block font-semibold">
                Foto Guru
              </span>
              <span className="text-xs sm:text-sm font-black text-amber-300 tabular-nums">
                {customCount} / 26 Huruf
              </span>
            </div>
            {onNavigateToDictionary && (
              <button
                onClick={onNavigateToDictionary}
                className="min-h-[38px] px-3 py-1.5 bg-white/15 hover:bg-white/25 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-white/25 cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                <span>Kamus SIBI</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* MAIN TWO-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: LIVE CAMERA WITH HIGH-DETAIL HAND FOCUS BOX  */}
        {/* ========================================================= */}
        <section className="lg:col-span-7 space-y-3.5 sm:space-y-4">
          <div className="bg-slate-900 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-lg border border-slate-800 text-white relative">
            {/* CAMERA TOP TOOLBAR */}
            <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-800 gap-2">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-300 font-bold min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isCameraActive ? "bg-emerald-400" : "bg-rose-500"
                  }`}
                />
                <span className="truncate">{isCameraActive ? "Kamera Aktif" : "Kamera Nonaktif"}</span>
                {isAutoScanActive && isCameraActive && (
                  <span className="text-amber-300 font-black tabular-nums shrink-0">
                    · Auto {autoScanCountdown}d
                  </span>
                )}
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={handleRetryCamera}
                  title="Muat Ulang Kamera"
                  className="min-h-[38px] min-w-[38px] p-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl transition-all cursor-pointer border border-slate-700 flex items-center justify-center"
                >
                  <RefreshCw className="w-4 h-4 text-slate-300" />
                </button>

                <button
                  onClick={toggleFacingMode}
                  title={`Ganti ke ${facingMode === "user" ? "Kamera Belakang" : "Kamera Depan"}`}
                  className="min-h-[38px] px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl transition-all cursor-pointer border border-slate-700 flex items-center gap-1 text-xs font-bold whitespace-nowrap"
                >
                  <FlipHorizontal className="w-4 h-4 text-indigo-400" />
                  <span className="hidden sm:inline text-[11px]">Putar</span>
                </button>

                <button
                  onClick={toggleCameraPower}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap ${
                    isCameraActive
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{isCameraActive ? "OFF" : "ON"}</span>
                </button>
              </div>
            </div>

            {/* CAMERA VIEWER FRAME - CLEAN & UNCLUTTERED ON MOBILE */}
            <div className="relative aspect-[4/3] max-h-[280px] sm:max-h-none w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center border border-slate-800">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`w-full h-full object-cover ${
                  isCameraActive ? "block" : "hidden"
                } ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
              />

              {isCameraActive ? (
                <>
                  {/* PROPORTIONAL GUIDELINE BOUNDING BOX */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-2.5 sm:p-4">
                    <div className="bg-slate-950/75 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/15 text-[10px] sm:text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
                      <span>Arahkan tangan di dalam kotak fokus</span>
                    </div>

                    {/* Center High-Detail Hand Target Box (Sized proportionally for mobile & desktop) */}
                    <div className="w-36 h-36 sm:w-56 sm:h-56 rounded-2xl sm:rounded-3xl border-2 border-dashed border-amber-400/85 bg-amber-400/5 flex flex-col items-center justify-end pb-2 relative my-auto">
                      <span className="text-[9px] sm:text-[11px] font-black text-amber-200 bg-slate-950/75 px-2 py-0.5 rounded-md">
                        Zona Fokus Jari
                      </span>
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-3 border-l-3 border-amber-400 rounded-tl-lg" />
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-3 border-r-3 border-amber-400 rounded-tr-lg" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-3 border-l-3 border-amber-400 rounded-bl-lg" />
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-3 border-r-3 border-amber-400 rounded-br-lg" />
                    </div>
                  </div>

                  {/* Scanning Overlay */}
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-indigo-950/65 backdrop-blur-xs flex flex-col items-center justify-center z-20 p-3 text-center">
                      <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full border-4 border-amber-400 border-t-transparent animate-spin mb-2.5" />
                      <span className="text-xs sm:text-sm font-black text-amber-300 bg-slate-950/90 px-4 py-1.5 rounded-xl border border-amber-400/30">
                        Menganalisis Sela Jari &amp; Jempol...
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-5 text-center space-y-2.5 z-10">
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 mx-auto flex items-center justify-center text-slate-400">
                    <Camera className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-slate-200">Kamera Sedang Nonaktif</h3>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      onClick={toggleCameraPower}
                      className="min-h-[42px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Power className="w-4 h-4" />
                      <span>Nyalakan Kamera</span>
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[42px] px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Unggah Foto</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Concise Tip Below Camera Frame (Doesn't block camera on mobile) */}
            <p className="mt-2 text-[11px] text-slate-300 leading-snug text-center">
              Tips <strong>Huruf T, N, M</strong>: hadapkan punggung jari/celah jempol ke arah kamera agar terbaca tajam.
            </p>

            {/* CAMERA / API ERROR BANNER */}
            {(cameraError || analysisError) && (
              <div className="mt-2.5 p-2.5 bg-rose-950/85 border border-rose-500/40 rounded-xl text-rose-100 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="leading-snug">{analysisError || cameraError}</span>
                </div>
                <button
                  onClick={() => {
                    setAnalysisError(null);
                    if (cameraError) handleRetryCamera();
                    else handlePerformDetection();
                  }}
                  className="min-h-[36px] px-3 py-1.5 bg-rose-800 hover:bg-rose-700 text-white rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Ulang</span>
                </button>
              </div>
            )}

            {/* ERGONOMIC MOBILE + DESKTOP ACTION CONTROLS */}
            <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* Primary CTA First on Mobile for Instant Thumb Reach */}
              <button
                onClick={handlePerformDetection}
                disabled={isAnalyzing}
                className={`sm:order-3 flex-1 min-h-[46px] py-2.5 px-4 rounded-xl sm:rounded-2xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer ${
                  isAnalyzing
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-500 text-white active:scale-98"
                }`}
              >
                <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
                <span>{isAnalyzing ? "Menganalisis Jari..." : "Tebak Isyarat Sekarang"}</span>
              </button>

              {/* Secondary Tools in Compact 2-Column Row on Mobile */}
              <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:order-1">
                <button
                  onClick={toggleAutoScan}
                  disabled={!isCameraActive}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer border whitespace-nowrap ${
                    isAutoScanActive
                      ? "bg-amber-400 text-slate-950 border-amber-500"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                  } ${!isCameraActive ? "opacity-50 cursor-not-allowed" : "active:scale-95"}`}
                >
                  <Zap className={`w-3.5 h-3.5 shrink-0 ${isAutoScanActive ? "text-slate-950" : "text-amber-400"}`} />
                  <span>
                    {isAutoScanActive ? `Auto (${autoScanCountdown}d)` : "Auto 4d"}
                  </span>
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAnalyzing}
                  className="min-h-[42px] px-3 py-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 border border-slate-700 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Foto</span>
                </button>
              </div>
            </div>
          </div>

          {/* ANATOMICAL COMPARISON CARD: PANDUAN KHUSUS A, T, N, M, S */}
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 space-y-2.5 shadow-2xs">
            <div className="border-b border-slate-100 pb-2">
              <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Panduan Kepalan SIBI: Bedakan Huruf A, T, N, M, dan S</span>
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FIST_COMPARISON_GUIDE.map((item) => (
                <div
                  key={item.letter}
                  className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center gap-1"
                >
                  <span className="text-xs font-black text-indigo-950">Huruf {item.letter}</span>
                  <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center">
                    <SignHandSvg letter={item.letter} className="w-11 h-11 sm:w-13 sm:h-13" animate={false} />
                  </div>
                  <span className="text-[10px] font-extrabold text-indigo-700 leading-tight">
                    {item.badge}
                  </span>
                  <p className="text-[10px] text-slate-600 leading-snug">{item.rule}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: LIVE AI DETECTION RESULT & SIBI COMPARISON  */}
        {/* ========================================================= */}
        <section className="lg:col-span-5 space-y-4 sm:space-y-5">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-3.5 sm:space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>Hasil Tebak Bebas AI</span>
              </h3>
              {detectionResult && (
                <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                  {new Date(detectionResult.timestamp || Date.now()).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
              )}
            </div>

            {detectionResult ? (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* DETECTED LETTER HERO */}
                <div
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                    detectionResult.hand_detected === false
                      ? "bg-slate-50 border-slate-300"
                      : detectionResult.bintang === 3 || detectionResult.status.includes("BENAR")
                      ? "bg-emerald-50 border-emerald-300"
                      : detectionResult.bintang === 2 || detectionResult.status.includes("MENDEKATI")
                      ? "bg-amber-50 border-amber-300"
                      : "bg-orange-50 border-orange-300"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl bg-white shadow-xs border border-slate-200 flex flex-col items-center justify-center font-black shrink-0">
                      <span className="text-3xl text-indigo-700 leading-none">
                        {detectionResult.detected_letter}
                      </span>
                      <span className="text-[9px] text-slate-500 font-bold mt-1">Terdeteksi</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap text-xs font-black">
                        <span
                          className={
                            detectionResult.bintang === 3 || detectionResult.status.includes("BENAR")
                              ? "text-emerald-800"
                              : detectionResult.bintang === 2 ||
                                detectionResult.status.includes("MENDEKATI")
                              ? "text-amber-800"
                              : "text-orange-800"
                          }
                        >
                          {detectionResult.status}
                        </span>
                        {detectionResult.confidence_percent > 0 && (
                          <span className="text-slate-500 font-bold tabular-nums">
                            · Akurasi {detectionResult.confidence_percent}%
                          </span>
                        )}
                      </div>

                      {detectionResult.hand_detected !== false && (
                        <div className="flex items-center gap-1">
                          {[1, 2, 3].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-4 h-4 ${
                                starIdx <= (detectionResult.bintang || 2)
                                  ? "text-amber-400 fill-amber-400"
                                  : "text-slate-300"
                              }`}
                            />
                          ))}
                          <span className="text-xs font-black text-slate-700 ml-1 tabular-nums">
                            Nilai {detectionResult.skor_persen}%
                          </span>
                        </div>
                      )}

                      {detectionResult.alternatif_huruf &&
                        detectionResult.alternatif_huruf.trim() !== "" &&
                        detectionResult.alternatif_huruf !== detectionResult.detected_letter && (
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Kemiripan terdekat: Huruf{" "}
                            <strong className="text-slate-900">
                              {detectionResult.alternatif_huruf}
                            </strong>
                          </p>
                        )}
                    </div>
                  </div>

                  {detectedLetterKey && (
                    <button
                      onClick={() => speakWordIndonesian(`Huruf ${detectedLetterKey}`)}
                      className="p-3 bg-white text-indigo-700 hover:bg-indigo-50 rounded-2xl border border-indigo-200 cursor-pointer active:scale-95 shrink-0"
                      title="Dengarkan bunyi huruf"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {/* ANATOMICAL THUMB-TUCK DETAIL */}
                {detectionResult.posisi_ibu_jari_detail && (
                  <div className="p-3.5 bg-indigo-50/70 rounded-2xl border border-indigo-200 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-indigo-950">
                        Deteksi Letak Ibu Jari (Jempol):
                      </span>
                      {typeof detectionResult.jumlah_jari_menutup_atas_jempol === "number" &&
                        ["A", "E", "M", "N", "S", "T"].includes(detectionResult.detected_letter) && (
                          <span className="text-[11px] font-bold text-indigo-800 tabular-nums">
                            {detectionResult.jumlah_jari_menutup_atas_jempol} jari di atas jempol
                          </span>
                        )}
                    </div>
                    <p className="text-indigo-900 font-medium leading-relaxed">
                      {detectionResult.posisi_ibu_jari_detail}
                    </p>
                  </div>
                )}

                {/* VISUAL REFERENCE OF DETECTED LETTER */}
                {detectedGuide && (
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-800">
                        Bentuk Standar SIBI Huruf {detectedGuide.letter}
                      </span>
                      <button
                        onClick={() => speakWordIndonesian(detectedGuide.example_word)}
                        className="text-indigo-700 hover:text-indigo-900 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Contoh: {detectedGuide.example_word}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center p-1.5 shrink-0">
                        {detectedTeacherPhoto ? (
                          <img
                            src={detectedTeacherPhoto}
                            alt={`Isyarat ${detectedGuide.letter}`}
                            className="w-full h-full object-cover rounded-xl"
                          />
                        ) : (
                          <SignHandSvg
                            letter={detectedGuide.letter}
                            className="w-16 h-16"
                            highlight
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {detectedGuide.hand_sign_description}
                      </p>
                    </div>
                  </div>
                )}

                {/* FINGER POSITION ANALYSIS */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
                  <span className="font-black text-slate-900 flex items-center gap-1.5">
                    <Hand className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Analisis Jari Murid:</span>
                  </span>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    {detectionResult.analisis_posisi_jari}
                  </p>
                </div>

                {/* PRACTICAL IMPROVEMENT TIPS */}
                <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 text-xs space-y-1">
                  <span className="font-black text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Pesan &amp; Saran Perbaikan:</span>
                  </span>
                  <p className="text-emerald-900 font-semibold">
                    &ldquo;{detectionResult.pesan_motivasi}&rdquo;
                  </p>
                  <p className="text-emerald-800 leading-relaxed font-medium pt-0.5">
                    {detectionResult.saran_perbaikan}
                  </p>
                </div>

                {/* ZOOMED HAND SNAPSHOT PREVIEW */}
                {detectionResult.snapshot_url && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold">Area Zoom Tangan yang Dianalisis:</span>
                    <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-300 bg-slate-900">
                      <img
                        src={detectionResult.snapshot_url}
                        alt="Zoom Tangan Murid"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-10 space-y-2.5 text-slate-500">
                <Hand className="w-10 h-10 mx-auto text-indigo-400" />
                <p className="text-sm font-black text-slate-700">
                  Siap Menebak Isyarat Tanganmu!
                </p>
                <p className="text-xs max-w-xs mx-auto leading-relaxed">
                  Peragakan huruf abjad SIBI apa saja di kotak tengah kamera, lalu tekan{" "}
                  <strong>&ldquo;Tebak Isyarat Sekarang&rdquo;</strong>.
                </p>
              </div>
            )}
          </div>

          {/* SESSION PRACTICE HISTORY */}
          {sessionHistory.length > 0 && (
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <span>Riwayat Tebak Bebas Sesi Ini ({sessionHistory.length})</span>
                </span>
                <button
                  onClick={() => setSessionHistory([])}
                  className="text-[11px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  Bersihkan
                </button>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {sessionHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-black flex items-center justify-center text-xs">
                        {item.detected}
                      </span>
                      <div>
                        <span className="font-bold text-slate-900">
                          Terdeteksi Huruf {item.detected}
                        </span>
                        <span className="block text-[10px] text-slate-500">
                          {item.status} · Keyakinan {item.confidence}%
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-indigo-700 tabular-nums text-xs">
                      {item.score}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
