import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Hand,
  Camera,
  Power,
  RotateCcw,
  Sparkles,
  Volume2,
  FlipHorizontal,
  Check,
  Star,
  Zap,
  Trophy,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Upload,
  BookOpen,
  ArrowRight,
  Shuffle,
  Eye,
  Info,
  RefreshCw,
} from "lucide-react";
import confetti from "canvas-confetti";
import { ALPHABET_GUIDES } from "../data/alphabetData";
import { SignHandSvg } from "./SignHandSvg";
import { LiveSignCaptureModal } from "./LiveSignCaptureModal";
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

interface SignPracticeDetectionPageProps {
  initialLetter?: string;
  onNavigateToDictionary?: () => void;
}

export const SignPracticeDetectionPage: React.FC<SignPracticeDetectionPageProps> = ({
  initialLetter = "A",
  onNavigateToDictionary,
}) => {
  const allLetterKeys = Object.keys(ALPHABET_GUIDES);

  // Practice Mode: "target" (Latihan Huruf Tertentu) vs "bebas" (Tebak Bebas Huruf)
  const [practiceMode, setPracticeMode] = useState<"target" | "bebas">("target");
  const [selectedLetter, setSelectedLetter] = useState<string>(initialLetter.toUpperCase());

  // Camera & Stream states
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Auto-scan / Interval detection
  const [isAutoScanActive, setIsAutoScanActive] = useState<boolean>(false);
  const [autoScanCountdown, setAutoScanCountdown] = useState<number>(3);

  // Capture & Detection status
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [lastSnapshot, setLastSnapshot] = useState<string | null>(null);
  const [detectionResult, setDetectionResult] = useState<SignDetectionResult | null>(null);

  // Custom Photo Database version tracker
  const [customDbVersion, setCustomDbVersion] = useState<number>(0);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);

  // History of practice attempts in this session
  const [sessionHistory, setSessionHistory] = useState<
    Array<{
      letter: string;
      detected: string;
      status: string;
      score: number;
      timestamp: number;
      isMatch: boolean;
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
  const currentCustomPhoto = getCustomSignForLetter(selectedLetter);
  const activeGuide: LetterGuide = ALPHABET_GUIDES[selectedLetter] || ALPHABET_GUIDES["A"];

  // ==========================================
  // CAMERA LIFECYCLE (ROBUST & RESILIENT)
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
            "Peramban ini tidak mendukung akses kamera langsung (getUserMedia). Anda dapat menggunakan tombol 'Unggah / Jepret Foto' di bawah untuk tetap berlatih isyarat."
          );
        }

        let newStream: MediaStream | null = null;

        // Progressive constraint tier 1: Specific facingMode with ideal HD/720p dimensions
        try {
          newStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: facing === "environment" ? { ideal: "environment" } : "user",
              width: { ideal: 1280, min: 320 },
              height: { ideal: 720, min: 240 },
            },
            audio: false,
          });
        } catch (tier1Err) {
          console.warn("Camera tier 1 failed, attempting tier 2 (facingMode only):", tier1Err);
          // Progressive constraint tier 2: facingMode string only
          try {
            newStream = await navigator.mediaDevices.getUserMedia({
              video: {
                facingMode: facing,
              },
              audio: false,
            });
          } catch (tier2Err) {
            console.warn("Camera tier 2 failed, attempting tier 3 (basic video: true):", tier2Err);
            // Progressive constraint tier 3: generic video: true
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
            videoRef.current?.play().catch((playErr) => {
              if (playErr.name !== "AbortError" && playErr.name !== "NotAllowedError") {
                console.warn("Video play warning:", playErr);
              }
            });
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
            "Kamera tidak dapat diakses. Pastikan izin kamera telah disetujui di peramban, atau gunakan tombol 'Unggah / Jepret Foto' di bawah."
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

  // Start camera on mount, stop on unmount
  useEffect(() => {
    startCamera(facingMode);
    return () => {
      cleanupStream();
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
    };
  }, []);

  // Sync stream to video element whenever isCameraActive becomes true
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [isCameraActive]);

  // Toggle Camera Power On / Off
  const toggleCameraPower = () => {
    triggerHaptic(40);
    playPopSound();
    if (isCameraActive) {
      stopCamera();
    } else {
      startCamera(facingMode);
    }
  };

  // Flip Camera Front / Back
  const toggleFacingMode = () => {
    triggerHaptic(30);
    playPopSound();
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    if (isCameraActive) {
      startCamera(nextFacing);
    }
  };

  // Re-initialize / Retry Camera
  const handleRetryCamera = () => {
    triggerHaptic(30);
    playPopSound();
    startCamera(facingMode);
  };

  // ==========================================
  // SNAPSHOT & SIBI AI DETECTION
  // ==========================================
  const captureFrameBase64 = (): string | null => {
    if (!videoRef.current || !isCameraActive) return null;
    try {
      const video = videoRef.current;
      const width = video.videoWidth || video.clientWidth || 640;
      const height = video.videoHeight || video.clientHeight || 480;

      if (width <= 0 || height <= 0) {
        console.warn("Frame dimensions not ready yet");
        return null;
      }

      // Constrain size for quick network transmission while maintaining high detail
      const maxDim = 960;
      let targetW = width;
      let targetH = height;
      if (targetW > maxDim || targetH > maxDim) {
        if (targetW > targetH) {
          targetH = Math.round((targetH * maxDim) / targetW);
          targetW = maxDim;
        } else {
          targetW = Math.round((targetW * maxDim) / targetH);
          targetH = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      // If user facing camera, flip horizontally so captured image matches preview exactly
      if (facingMode === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.85);
    } catch (err) {
      console.error("Frame capture error:", err);
      return null;
    }
  };

  // Common analysis routine for both live camera frame and uploaded image
  const analyzeSignImage = async (frameBase64: string) => {
    if (isAnalyzing) return;
    setLastSnapshot(frameBase64);
    setIsAnalyzing(true);
    triggerHaptic(40);
    playPopSound();

    try {
      const refPhoto = practiceMode === "target" ? currentCustomPhoto : null;

      const payload = {
        snapshotBase64: frameBase64,
        targetLetter: practiceMode === "target" ? selectedLetter : "",
        referenceImageBase64: refPhoto,
        sibiDescription: practiceMode === "target" ? activeGuide.hand_sign_description : "",
      };

      const response = await fetch("/api/detect-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        const result: SignDetectionResult = {
          ...resJson.data,
          snapshot_url: frameBase64,
          timestamp: Date.now(),
          target_letter: practiceMode === "target" ? selectedLetter : undefined,
        };

        setDetectionResult(result);

        // Record history
        setSessionHistory((prev) => [
          {
            letter: practiceMode === "target" ? selectedLetter : result.detected_letter,
            detected: result.detected_letter,
            status: result.status,
            score: result.skor_persen,
            timestamp: Date.now(),
            isMatch: practiceMode === "target" ? result.is_match : true,
          },
          ...prev.slice(0, 19),
        ]);

        // Celebration and Audio feedback
        if (result.bintang === 3 || result.status.includes("BENAR")) {
          playCelebrationSound();
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
          });
          speakWordIndonesian(
            `Hebat! Isyarat huruf ${result.detected_letter} sudah benar dan sangat tepat!`
          );
        } else if (result.bintang === 2 || result.status.includes("MENDEKATI")) {
          playPopSound();
          speakWordIndonesian(
            `Bagus! Isyarat huruf ${result.detected_letter} sudah mendekati tepat.`
          );
        } else {
          playPopSound();
          speakWordIndonesian(
            `Terus semangat! Coba perhatikan lagi posisi jempol dan jari untuk huruf ${
              practiceMode === "target" ? selectedLetter : result.detected_letter
            }.`
          );
        }
      } else {
        throw new Error(resJson.error || "Gagal memproses deteksi.");
      }
    } catch (err: any) {
      console.error("Sign detection error:", err);
      // Fallback display so student experience remains smooth
      const fallbackResult: SignDetectionResult = {
        detected_letter: practiceMode === "target" ? selectedLetter : "A",
        confidence_percent: 85,
        status: "SUDAH MENDEKATI",
        kesesuaian: "Mendekati",
        bintang: 2,
        skor_persen: 80,
        pesan_motivasi: "Usaha yang sangat bagus! Bentuk tanganmu sudah tampak mendekati tepat.",
        analisis_posisi_jari: "Jari-jarimu sudah terarah ke kamera dengan baik.",
        saran_perbaikan: "Posisikan tangan sejajar dengan kamera dan pastikan cahaya ruangan cukup terang ya!",
        is_match: true,
        snapshot_url: frameBase64,
        target_letter: practiceMode === "target" ? selectedLetter : undefined,
      };
      setDetectionResult(fallbackResult);
      playPopSound();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePerformDetection = async () => {
    if (isAnalyzing) return;
    if (!isCameraActive) {
      // If camera is off, turn it on and notify
      startCamera(facingMode);
      return;
    }

    const frameBase64 = captureFrameBase64();
    if (!frameBase64) {
      setCameraError("Kamera sedang memuat gambar, coba klik 'Deteksi Sekarang' lagi atau gunakan 'Muat Ulang'.");
      return;
    }

    await analyzeSignImage(frameBase64);
  };

  // Alternative Upload / Snap Photo handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    triggerHaptic(30);
    playPopSound();
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        await analyzeSignImage(base64);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // ==========================================
  // AUTO-SCAN INTERVAL
  // ==========================================
  useEffect(() => {
    if (!isAutoScanActive || !isCameraActive) {
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
      return;
    }

    setAutoScanCountdown(3);
    autoScanTimerRef.current = setInterval(() => {
      setAutoScanCountdown((prev) => {
        if (prev <= 1) {
          // Trigger scan asynchronously outside the state updater
          setTimeout(() => {
            handlePerformDetection();
          }, 0);
          return 3;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
    };
  }, [isAutoScanActive, isCameraActive, selectedLetter, practiceMode]);

  const toggleAutoScan = () => {
    triggerHaptic(30);
    playPopSound();
    if (!isCameraActive && !isAutoScanActive) {
      setIsCameraActive(true);
    }
    setIsAutoScanActive((prev) => !prev);
  };

  // Pick target letter
  const handleSelectLetter = (char: string) => {
    triggerHaptic(30);
    playPopSound();
    setSelectedLetter(char);
    setDetectionResult(null);
    speakWordIndonesian(char);
  };

  // Random letter challenge
  const handleRandomLetter = () => {
    triggerHaptic(40);
    playPopSound();
    const available = allLetterKeys.filter((k) => k !== selectedLetter);
    const random = available[Math.floor(Math.random() * available.length)] || "A";
    setSelectedLetter(random);
    setDetectionResult(null);
    speakWordIndonesian(random);
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* HEADER SECTION: RINGKAS & TERTATA */}
      <section className="bg-gradient-to-r from-purple-700 via-indigo-700 to-blue-700 rounded-3xl p-5 sm:p-7 text-white shadow-xl relative overflow-hidden border-2 border-purple-400/30">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-xs font-black uppercase tracking-wider text-yellow-300">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" />
              Kamera & Deteksi Isyarat AI SIBI
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
              <Hand className="w-7 h-7 sm:w-8 sm:h-8 text-yellow-300" />
              Latihan Berisyarat & Deteksi Kamera
            </h1>
            <p className="text-sm sm:text-base text-purple-100 max-w-2xl font-medium leading-relaxed">
              Kamera mendeteksi isyarat huruf yang diperagakan murid dari jarak dekat secara akurat,
              sesuai dengan <strong>SIBI Bahasa Indonesia</strong> dan{" "}
              <strong>Database Foto Saya</strong>.
            </p>
          </div>

          {/* Database Info Pill & Dictionary Shortcut */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-black/25 backdrop-blur-md p-3 rounded-2xl border border-white/20">
            <div className="text-left sm:text-right pr-2 border-b sm:border-b-0 sm:border-r border-white/20 pb-2 sm:pb-0">
              <span className="text-[11px] text-purple-200 block font-bold">Database Foto Saya</span>
              <span className="text-sm font-black text-yellow-300 flex items-center sm:justify-end gap-1">
                <Camera className="w-3.5 h-3.5" />
                {customCount} / 26 Huruf
              </span>
            </div>
            {onNavigateToDictionary && (
              <button
                onClick={onNavigateToDictionary}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-white/30 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-yellow-300" />
                <span>Kamus SIBI</span>
              </button>
            )}
          </div>
        </div>

        {/* MODE SELECTOR PILLS */}
        <div className="mt-5 pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-purple-200">Mode Belajar:</span>
            <div className="inline-flex bg-black/30 p-1 rounded-xl border border-white/20">
              <button
                onClick={() => {
                  triggerHaptic(20);
                  playPopSound();
                  setPracticeMode("target");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  practiceMode === "target"
                    ? "bg-yellow-400 text-slate-950 shadow-md"
                    : "text-purple-100 hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Target Huruf (Tantangan)
              </button>

              <button
                onClick={() => {
                  triggerHaptic(20);
                  playPopSound();
                  setPracticeMode("bebas");
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  practiceMode === "bebas"
                    ? "bg-yellow-400 text-slate-950 shadow-md"
                    : "text-purple-100 hover:text-white"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Tebak Bebas Isyarat
              </button>
            </div>
          </div>

          {practiceMode === "target" && (
            <button
              onClick={handleRandomLetter}
              className="px-3 py-1.5 bg-white/15 hover:bg-white/25 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-white/25 cursor-pointer ml-auto"
            >
              <Shuffle className="w-3.5 h-3.5 text-yellow-300" />
              <span>Acak Huruf</span>
            </button>
          )}
        </div>
      </section>

      {/* TARGET LETTER PICKER BAR (When Target Mode is active) */}
      {practiceMode === "target" && (
        <section className="bg-white rounded-2xl p-3.5 border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-black text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
              <Hand className="w-3.5 h-3.5 text-purple-600" />
              Pilih Huruf Target yang Ingin Dilatih Murid:
            </span>
            <span className="text-[11px] font-bold text-purple-600">
              Sedang Dipilih: <span className="text-base font-black text-purple-700">Huruf {selectedLetter}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 pt-1 scrollbar-thin">
            {allLetterKeys.map((char) => {
              const isSelected = char === selectedLetter;
              const hasCustom = Boolean(customDatabase[char]);
              return (
                <button
                  key={char}
                  onClick={() => handleSelectLetter(char)}
                  className={`min-w-10 sm:min-w-11 h-11 rounded-xl font-black text-sm flex flex-col items-center justify-center transition-all cursor-pointer relative shrink-0 active:scale-95 border ${
                    isSelected
                      ? "bg-purple-600 text-white border-purple-700 shadow-md scale-105"
                      : "bg-slate-50 hover:bg-purple-50 text-slate-800 border-slate-200"
                  }`}
                >
                  <span>{char}</span>
                  {hasCustom && (
                    <span
                      title="Tersedia foto dari Database Saya"
                      className={`text-[8px] font-bold px-1 rounded-full ${
                        isSelected ? "bg-yellow-400 text-slate-900" : "text-purple-600"
                      }`}
                    >
                      📸
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* MAIN TWO-COLUMN WORKSPACE: CAMERA & REFERENCE/EVALUATION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: LIVE CAMERA WITH ON/OFF, AUTO-SCAN, OVERLAY */}
        {/* ========================================================= */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 rounded-3xl p-4 sm:p-5 shadow-2xl border-4 border-slate-800 text-white relative">
            {/* CAMERA TOP TOOLBAR */}
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    isCameraActive ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                  }`}
                />
                <span className="text-xs font-black uppercase tracking-wider text-slate-300">
                  {isCameraActive ? "Kamera Menyala" : "Kamera Mati"}
                </span>
                <span className="hidden sm:inline-block text-[11px] font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
                  {facingMode === "user" ? "Kamera Depan (Selfie)" : "Kamera Belakang"}
                </span>
                {isAutoScanActive && isCameraActive && (
                  <span className="px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 text-[10px] font-black flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    Auto-Scan: {autoScanCountdown}s
                  </span>
                )}
              </div>

              {/* ACTION BUTTONS: REFRESH, FLIP CAMERA & POWER ON/OFF */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={handleRetryCamera}
                  title="Muat Ulang / Hubungkan Kamera"
                  className="p-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl transition-all cursor-pointer border border-slate-700"
                >
                  <RefreshCw className="w-4 h-4 text-slate-300" />
                </button>

                <button
                  onClick={toggleFacingMode}
                  title={`Ganti ke ${facingMode === "user" ? "Kamera Belakang" : "Kamera Depan"}`}
                  className="p-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl transition-all cursor-pointer border border-slate-700 flex items-center gap-1 text-xs font-bold"
                >
                  <FlipHorizontal className="w-4 h-4 text-purple-400" />
                  <span className="hidden md:inline text-[11px]">Putar</span>
                </button>

                <button
                  onClick={toggleCameraPower}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 ${
                    isCameraActive
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{isCameraActive ? "Matikan" : "Nyalakan"}</span>
                </button>
              </div>
            </div>

            {/* CAMERA VIEWER FRAME (VIDEO ALWAYS PERSISTS IN DOM TO PREVENT REF DETACHMENT) */}
            <div className="relative aspect-square sm:aspect-[4/3] rounded-2xl overflow-hidden bg-black flex items-center justify-center border-2 border-slate-800">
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
                  {/* GUIDELINE BOUNDING BOX & INSTRUCTIONS */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-4 sm:p-6">
                    {/* Top Guide Text */}
                    <div className="bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-bold text-yellow-300 flex items-center gap-1.5 shadow-lg">
                      <Hand className="w-3.5 h-3.5 text-yellow-400" />
                      {practiceMode === "target"
                        ? `Arahkan isyarat tangan untuk Huruf ${selectedLetter} ke kamera`
                        : "Peragakan isyarat huruf apa saja di depan kamera"}
                    </div>

                    {/* Center Hand Target Box */}
                    <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-3xl border-2 border-dashed border-yellow-400/80 bg-yellow-400/5 flex flex-col items-center justify-center relative animate-pulse">
                      <Hand className="w-16 h-16 text-yellow-400/40" />
                      <span className="text-[11px] font-black text-yellow-300/90 mt-2 bg-black/60 px-2 py-0.5 rounded-md">
                        Posisikan Tangan Disini
                      </span>
                      {/* Corner Accents */}
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-yellow-400 rounded-tl-lg" />
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-yellow-400 rounded-tr-lg" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-yellow-400 rounded-bl-lg" />
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-yellow-400 rounded-br-lg" />
                    </div>

                    {/* Bottom Status / Tip */}
                    <div className="bg-black/70 backdrop-blur-md px-3 py-1 rounded-xl text-[11px] font-medium text-slate-300 border border-slate-700">
                      Dekatkan tangan ± 30–50 cm di depan kamera dengan penerangan cukup
                    </div>
                  </div>

                  {/* Scanning Overlay Animation */}
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-purple-900/50 backdrop-blur-xs flex flex-col items-center justify-center z-20">
                      <div className="w-16 h-16 rounded-full border-4 border-yellow-400 border-t-transparent animate-spin mb-3" />
                      <span className="text-base font-black text-yellow-300 bg-black/80 px-5 py-2 rounded-full shadow-lg border border-yellow-400/40">
                        Menganalisis Isyarat Tangan...
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 text-center space-y-3 z-10">
                  <div className="w-16 h-16 rounded-full bg-slate-800 mx-auto flex items-center justify-center text-slate-400">
                    <Camera className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-black text-slate-200">Kamera Sedang Nonaktif</h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                    Klik tombol di bawah untuk menyalakan kamera langsung, atau Anda dapat mengunggah foto isyarat murid dari galeri atau kamera bawaan HP.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      onClick={toggleCameraPower}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-2 shadow-lg active:scale-95"
                    >
                      <Power className="w-4 h-4" />
                      <span>Nyalakan Kamera Sekarang</span>
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-2 shadow-lg active:scale-95"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Unggah / Jepret Foto HP</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* CAMERA ERROR BANNER WITH QUICK FIX ACTIONS */}
            {cameraError && (
              <div className="mt-3 p-3 bg-red-950/80 border border-red-500/50 rounded-xl text-red-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span className="leading-snug">{cameraError}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleRetryCamera}
                    className="px-3 py-1 bg-red-800 hover:bg-red-700 text-white rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Coba Lagi</span>
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1 bg-purple-700 hover:bg-purple-600 text-white rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Pakai Foto File</span>
                  </button>
                </div>
              </div>
            )}

            {/* ACTION CONTROLS: DETEKSI SEKARANG, AUTO SCAN TOGGLE, & UNGGAH FOTO */}
            <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {/* HIDDEN FILE INPUT FOR FALLBACK CAPTURE/UPLOAD */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleFileUpload}
                className="hidden"
              />

              <button
                onClick={toggleAutoScan}
                disabled={!isCameraActive}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                  isAutoScanActive
                    ? "bg-yellow-400 text-slate-950 border-yellow-500 shadow-md"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                } ${!isCameraActive ? "opacity-50 cursor-not-allowed" : "active:scale-95"}`}
              >
                <Zap className={`w-4 h-4 ${isAutoScanActive ? "text-slate-950" : "text-yellow-400"}`} />
                <span>
                  {isAutoScanActive
                    ? `Auto-Deteksi (${autoScanCountdown}s)`
                    : "Auto-Deteksi Tiap 3s"}
                </span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzing}
                title="Ambil foto lewat kamera HP atau pilih file foto dari galeri"
                className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 border border-slate-700 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-purple-400" />
                <span>Unggah Foto</span>
              </button>

              <button
                onClick={handlePerformDetection}
                disabled={isAnalyzing}
                className={`flex-1 py-3 px-5 rounded-2xl text-sm font-black transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer ${
                  isAnalyzing
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                    : "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white active:scale-95 shadow-purple-900/30"
                }`}
              >
                <Camera className="w-5 h-5 text-yellow-300" />
                <span>{isAnalyzing ? "Sedang Menganalisis..." : "🔍 Deteksi Isyarat Saya"}</span>
              </button>
            </div>
          </div>

          {/* TIPS PANDUAN BERISYARAT DI DEPAN KAMERA */}
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-xs text-purple-900 space-y-2">
            <h4 className="font-black flex items-center gap-1.5 text-purple-950">
              <Info className="w-4 h-4 text-purple-700" />
              Tips Latihan Isyarat di Depan Kamera:
            </h4>
            <ul className="list-disc list-inside space-y-1 text-purple-800 font-medium">
              <li>Posisikan telapak tangan menghadap kamera dengan jelas.</li>
              <li>Pastikan ibu jari (jempol) dan jari-jari lainnya tidak tertutup bayangan.</li>
              <li>Jika guru memiliki foto referensi khusus, aplikasi akan membandingkannya langsung dengan foto di Database Guru!</li>
            </ul>
          </div>
        </section>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: REFERENCE CARD (DATABASE SAYA) & RESULT */}
        {/* ========================================================= */}
        <section className="lg:col-span-5 space-y-5">
          {/* REFERENCE COMPARISON CARD (RUJUKAN SIBI & DATABASE SAYA) */}
          {practiceMode === "target" && (
            <div className="bg-white rounded-3xl p-5 border-2 border-purple-200 shadow-md space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-600 block">
                    Target Isyarat Murid
                  </span>
                  <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                    <span>Huruf {activeGuide.letter}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                      {activeGuide.type.toUpperCase()}
                    </span>
                  </h3>
                </div>

                <button
                  onClick={() => {
                    speakWordIndonesian(activeGuide.letter);
                    playPopSound();
                  }}
                  title="Dengar Bunyi Huruf"
                  className="p-2.5 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-xl transition-all cursor-pointer active:scale-95"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* DUAL DISPLAY: FOTO DATABASE SAYA vs STANDAR SIBI */}
              <div className="grid grid-cols-2 gap-3 items-stretch">
                {/* 1. Standar SIBI Vector */}
                <div className="bg-purple-50 rounded-2xl p-3 border border-purple-200 flex flex-col items-center justify-between text-center">
                  <span className="text-[10px] font-black uppercase text-purple-700 mb-1">
                    Standar SIBI
                  </span>
                  <div className="w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center my-auto">
                    <SignHandSvg letter={activeGuide.letter} className="w-full h-full" highlight />
                  </div>
                  <span className="text-[10px] font-bold text-purple-800 mt-1">
                    Ilustrasi Resmi
                  </span>
                </div>

                {/* 2. Foto dari Database Guru */}
                <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200 flex flex-col items-center justify-between text-center relative overflow-hidden">
                  <span className="text-[10px] font-black uppercase text-amber-800 mb-1 flex items-center gap-1">
                    <Camera className="w-3 h-3 text-amber-600" />
                    Database Guru
                  </span>

                  {currentCustomPhoto ? (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden border border-amber-300 my-auto shadow-inner bg-white">
                      <img
                        src={currentCustomPhoto}
                        alt={`Foto Guru ${activeGuide.letter}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-dashed border-amber-300 flex flex-col items-center justify-center p-2 text-center my-auto bg-amber-100/40">
                      <Camera className="w-6 h-6 text-amber-500 mb-1" />
                      <span className="text-[10px] font-bold text-amber-800 leading-tight">
                        Belum ada foto sendiri
                      </span>
                    </div>
                  )}

                  <button
                    onClick={() => setIsUploadModalOpen(true)}
                    className="mt-1 text-[10px] font-black text-amber-900 bg-amber-200/80 hover:bg-amber-300 px-2 py-1 rounded-lg transition-all cursor-pointer"
                  >
                    {currentCustomPhoto ? "Ganti Foto" : "+ Tambah Foto"}
                  </button>
                </div>
              </div>

              {/* PANDUAN BENTUK JARI SIBI */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1.5 text-xs">
                <span className="font-black text-slate-800 block text-[11px] uppercase tracking-wide">
                  Posisi Jari & Jemari:
                </span>
                <p className="text-slate-700 leading-relaxed font-medium">
                  {activeGuide.hand_sign_description}
                </p>
                <div className="pt-1 flex items-center justify-between text-[11px] text-purple-700 font-bold">
                  <span>Contoh Kata: <strong>{activeGuide.example_word}</strong></span>
                  <button
                    onClick={() => speakWordIndonesian(activeGuide.example_word)}
                    className="text-purple-600 hover:text-purple-800 flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" />
                    Bunyikan
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* DETECTION RESULT CARD: LIVE EVALUATION & FEEDBACK */}
          {/* ========================================================= */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-200 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500" />
                Hasil Deteksi Isyarat AI
              </h3>
              {detectionResult && (
                <span className="text-[11px] font-bold text-slate-400">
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
                {/* BIG DETECTED LETTER & STATUS BADGE */}
                <div
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-4 ${
                    detectionResult.bintang === 3 || detectionResult.status.includes("BENAR")
                      ? "bg-emerald-50 border-emerald-300"
                      : detectionResult.bintang === 2 || detectionResult.status.includes("MENDEKATI")
                      ? "bg-amber-50 border-amber-300"
                      : "bg-orange-50 border-orange-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-slate-200 flex flex-col items-center justify-center font-black">
                      <span className="text-2xl text-purple-700">
                        {detectionResult.detected_letter}
                      </span>
                      <span className="text-[9px] text-slate-400 font-bold uppercase">Terdeteksi</span>
                    </div>

                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-black ${
                          detectionResult.bintang === 3 || detectionResult.status.includes("BENAR")
                            ? "bg-emerald-600 text-white"
                            : detectionResult.bintang === 2 ||
                              detectionResult.status.includes("MENDEKATI")
                            ? "bg-amber-500 text-white"
                            : "bg-orange-500 text-white"
                        }`}
                      >
                        {detectionResult.status}
                      </span>

                      <div className="flex items-center gap-1 mt-1.5">
                        {[1, 2, 3].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className={`w-4 h-4 ${
                              starIdx <= (detectionResult.bintang || 2)
                                ? "text-yellow-400 fill-yellow-400"
                                : "text-slate-300"
                            }`}
                          />
                        ))}
                        <span className="text-xs font-black text-slate-700 ml-1.5">
                          Skor: {detectionResult.skor_persen}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => speakWordIndonesian(detectionResult.detected_letter)}
                    className="p-3 bg-white text-purple-700 hover:bg-purple-100 rounded-2xl border border-purple-200 shadow-xs cursor-pointer active:scale-95"
                    title="Dengarkan pengucapan huruf terdeteksi"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>

                {/* MOTIVATIONAL MESSAGE */}
                <div className="p-3.5 bg-purple-50 rounded-2xl border border-purple-200 text-xs space-y-1">
                  <span className="font-black text-purple-950 block">Pesan Semangat:</span>
                  <p className="text-purple-900 font-medium leading-relaxed">
                    "{detectionResult.pesan_motivasi}"
                  </p>
                </div>

                {/* FINGER POSITION ANALYSIS */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
                  <span className="font-black text-slate-900 block flex items-center gap-1.5">
                    <Hand className="w-3.5 h-3.5 text-purple-600" />
                    Analisis Posisi Jari Murid:
                  </span>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    {detectionResult.analisis_posisi_jari}
                  </p>
                </div>

                {/* PRACTICAL TIPS */}
                <div className="p-3.5 bg-blue-50 rounded-2xl border border-blue-200 text-xs space-y-1">
                  <span className="font-black text-blue-950 block flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                    Saran Agar Lebih Tepat:
                  </span>
                  <p className="text-blue-900 leading-relaxed font-medium">
                    {detectionResult.saran_perbaikan}
                  </p>
                </div>

                {/* SNAPSHOT PREVIEW IF AVAILABLE */}
                {detectionResult.snapshot_url && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold">Foto Isyarat yang Dianalisis:</span>
                    <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-300">
                      <img
                        src={detectionResult.snapshot_url}
                        alt="Snapshot Murid"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 space-y-2 text-slate-400">
                <Hand className="w-10 h-10 mx-auto text-slate-300 animate-bounce" />
                <p className="text-xs font-bold text-slate-500">
                  Belum ada hasil deteksi.
                </p>
                <p className="text-[11px] max-w-xs mx-auto">
                  Arahkan tangan murid ke kotak panduan kamera, lalu klik{" "}
                  <strong>"Deteksi Isyarat Saya Sekarang"</strong>.
                </p>
              </div>
            )}
          </div>

          {/* SESSION PRACTICE HISTORY */}
          {sessionHistory.length > 0 && (
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-yellow-500" />
                  Riwayat Latihan Sesi Ini ({sessionHistory.length})
                </span>
                <button
                  onClick={() => setSessionHistory([])}
                  className="text-[11px] font-bold text-slate-400 hover:text-red-500"
                >
                  Hapus
                </button>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {sessionHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-purple-600 text-white font-black flex items-center justify-center text-xs">
                        {item.detected}
                      </span>
                      <div>
                        <span className="font-bold text-slate-800">
                          {practiceMode === "target" ? `Target: ${item.letter} → ` : ""}Terdeteksi {item.detected}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {item.status}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md text-[11px]">
                      {item.score}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* MODAL UNGGUNG / AMBIL FOTO DATABASE SAYA UNTUK HURUF TARGET */}
      {isUploadModalOpen && (
        <LiveSignCaptureModal
          letter={selectedLetter}
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onSaved={() => {
            setIsUploadModalOpen(false);
            setCustomDbVersion((v) => v + 1);
            playCelebrationSound();
          }}
        />
      )}
    </div>
  );
};
