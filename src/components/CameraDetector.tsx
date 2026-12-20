import React, { useRef, useState, useEffect, useCallback } from "react";
import { Camera, RefreshCw, Upload, Sparkles, Image as ImageIcon, VideoOff, Power, Check } from "lucide-react";
import { IdentifiedObject, SampleObject } from "../types";
import { SAMPLE_OBJECTS } from "../data/alphabetData";
import { playPopSound, triggerHaptic } from "../utils/audioUtils";

interface CameraDetectorProps {
  onObjectDetected: (obj: IdentifiedObject, photoUrl: string) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
  isTabActive?: boolean;
}

export const CameraDetector: React.FC<CameraDetectorProps> = ({
  onObjectDetected,
  isLoading,
  setIsLoading,
  isTabActive = true,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const [cameraFacing, setCameraFacing] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [isCameraEnabled, setIsCameraEnabled] = useState<boolean>(true);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  // Stop camera tracks cleanly
  const stopCamera = useCallback(() => {
    triggerHaptic(30);
    playPopSound();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsCameraEnabled(false);
  }, []);

  // Initialize or restart camera
  const startCamera = useCallback(async (facing: "environment" | "user") => {
    try {
      setCameraError(null);
      setDetectionError(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facing === "environment" ? { ideal: "environment" } : "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = newStream;
      setIsCameraActive(true);
      setIsCameraEnabled(true);

      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch((err) => {
            if (err.name !== "AbortError" && err.name !== "NotAllowedError") {
              console.warn("Video play error:", err);
            }
          });
        };
      }
    } catch (err: any) {
      console.warn("Camera access error:", err);
      setCameraError(
        "Kamera tidak dapat diakses langsung. Kamu bisa mengunggah foto benda atau memilih contoh di bawah!"
      );
      setIsCameraActive(false);
      setIsCameraEnabled(false);
    }
  }, []);

  const turnOnCamera = useCallback(() => {
    triggerHaptic(30);
    playPopSound();
    setIsCameraEnabled(true);
    startCamera(cameraFacing);
  }, [cameraFacing, startCamera]);

  // Lifecycle when tab is active or facing changes
  useEffect(() => {
    if (!isTabActive || !isCameraEnabled) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setIsCameraActive(false);
      return;
    }

    startCamera(cameraFacing);

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setIsCameraActive(false);
    };
  }, [isTabActive, isCameraEnabled, cameraFacing, startCamera]);

  // Flip front/back camera
  const toggleCameraFacing = () => {
    triggerHaptic(40);
    playPopSound();
    setCameraFacing((prev) => (prev === "environment" ? "user" : "environment"));
  };

  // Compress any HTMLVideoElement or uploaded mobile image File to a crisp ~40KB 640px JPEG
  const resizeSourceToFastJpeg = (
    source: HTMLVideoElement | HTMLImageElement,
    srcWidth: number,
    srcHeight: number,
    mirrorHorizontal: boolean = false
  ): string => {
    const maxDim = 640;
    let targetW = srcWidth || 640;
    let targetH = srcHeight || 480;
    if (targetW > maxDim || targetH > maxDim) {
      if (targetW > targetH) {
        targetH = Math.round((targetH * maxDim) / targetW);
        targetW = maxDim;
      } else {
        targetW = Math.round((targetW * maxDim) / targetH);
        targetH = maxDim;
      }
    }

    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (mirrorHorizontal) {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, 0, 0, targetW, targetH);
    ctx.restore();

    return canvas.toDataURL("image/jpeg", 0.78);
  };

  // Identify object via Gemini API backend (fast ~1.5-2.5s mobile pipeline)
  const identifyImage = async (base64Image: string) => {
    setIsLoading(true);
    setDetectionError(null);
    setCapturedPreview(base64Image);
    triggerHaptic(60);
    playPopSound();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000);

    try {
      const res = await fetch("/api/identify-object", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64Image,
          mimeType: "image/jpeg",
        }),
        signal: controller.signal,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal mengenali benda");
      }

      const data: IdentifiedObject = json.data;
      data.foto_url = base64Image;
      data.waktu = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

      triggerHaptic([50, 50, 100]);
      onObjectDetected(data, base64Image);
    } catch (err: any) {
      console.warn("Object identification error:", err);
      const isTimeout = err?.name === "AbortError";
      setDetectionError(
        isTimeout
          ? "Koneksi internet sedang lambat. Silakan ketuk FOTO BENDA sekali lagi."
          : err.message || "Belum dapat mengenali benda. Pastikan pencahayaan cukup terang atau coba benda lain!"
      );
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  // Capture snapshot from live video feed (downscaled to 640px ~40KB for instant mobile upload)
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const dataUrl = resizeSourceToFastJpeg(
      video,
      video.videoWidth || 640,
      video.videoHeight || 480,
      cameraFacing === "user"
    );
    if (dataUrl) {
      identifyImage(dataUrl);
    }
  };

  // Handle uploaded / mobile-camera-captured photo (compresses 12MP-50MP HP photos to ~45KB in <15ms!)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const compressedDataUrl = resizeSourceToFastJpeg(
          img,
          img.naturalWidth || img.width || 640,
          img.naturalHeight || img.height || 480,
          false
        );
        URL.revokeObjectURL(objectUrl);
        if (compressedDataUrl) {
          identifyImage(compressedDataUrl);
        }
      } catch {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          identifyImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  };

  // Use Preset Sample
  const handlePickSample = (sample: SampleObject) => {
    triggerHaptic(40);
    playPopSound();
    onObjectDetected(
      {
        nama: sample.nama,
        suku_kata: sample.suku_kata,
        ejaan: sample.ejaan,
        kategori: sample.kategori,
        deskripsi_singkat: sample.deskripsi_singkat,
        panduan_bibir_ringkas: sample.panduan_bibir_ringkas,
        foto_url: sample.image_url,
        waktu: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
      },
      sample.image_url
    );
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Hidden canvas for snapshotting */}
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Top Camera Header Bar with Explicit ON/OFF Switch */}
      <div className="w-full flex items-center justify-between mb-2.5 px-1">
        <div className="flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-black uppercase tracking-wider text-blue-950">
            Kamera Pemindai Benda
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              isCameraActive ? "bg-green-500 animate-pulse" : "bg-slate-400"
            }`}
          />
        </div>

        {/* Explicit ON/OFF Switch Button */}
        <button
          onClick={isCameraActive ? stopCamera : turnOnCamera}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border shadow-xs transition-all cursor-pointer active:scale-95 ${
            isCameraActive
              ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300"
              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
          }`}
          title={isCameraActive ? "Matikan kamera agar hemat daya & LED mati" : "Nyalakan kamera untuk memindai benda"}
        >
          <Power className="w-3.5 h-3.5" />
          <span>{isCameraActive ? "Matikan Kamera (OFF)" : "Nyalakan Kamera (ON)"}</span>
        </button>
      </div>

      {/* Main Camera Viewport Card - Proportional on Mobile & Desktop */}
      <div className="relative w-full h-52 sm:h-72 md:h-80 bg-slate-950 rounded-2xl sm:rounded-3xl overflow-hidden shadow-md border-2 sm:border-4 border-white group">
        {isCameraActive ? (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${cameraFacing === "user" ? "-scale-x-100" : ""}`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-slate-900 to-slate-950 text-slate-200">
            <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-2 border border-white/10">
              <VideoOff className="w-6 h-6 text-yellow-400" />
            </div>
            <p className="font-black text-xs sm:text-base max-w-xs text-white leading-tight">
              {cameraError ? "KAMERA TIDAK DAPAT DIAKSES" : "KAMERA SEDANG DIMATIKAN (OFF)"}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 max-w-xs mt-1">
              {cameraError || "Tekan tombol di bawah untuk menyalakan kembali atau unggah foto."}
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-3">
              <button
                onClick={turnOnCamera}
                className="min-h-[38px] px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-sm active:translate-y-0.5 transition-all cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" /> Nyalakan
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-sm active:translate-y-0.5 transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Unggah Foto
              </button>
            </div>
          </div>
        )}

        {/* Live Indicator Overlay */}
        {isCameraActive && (
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-0.5 bg-red-500/90 backdrop-blur-sm rounded-full text-white text-[10px] sm:text-[11px] font-black shadow-2xs pointer-events-none">
            <div className="w-2 h-2 bg-white rounded-full animate-ping" />
            LIVE
          </div>
        )}

        {/* Viewfinder Target Overlay with Yellow Corner Accents */}
        {isCameraActive && !isLoading && (
          <div className="absolute inset-4 sm:inset-8 border border-white/20 rounded-2xl pointer-events-none flex items-center justify-center">
            <div className="absolute -top-0.5 -left-0.5 w-5 h-5 border-t-3 border-l-3 border-yellow-400 rounded-tl-lg"></div>
            <div className="absolute -top-0.5 -right-0.5 w-5 h-5 border-t-3 border-r-3 border-yellow-400 rounded-tr-lg"></div>
            <div className="absolute -bottom-0.5 -left-0.5 w-5 h-5 border-b-3 border-l-3 border-yellow-400 rounded-bl-lg"></div>
            <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 border-b-3 border-r-3 border-yellow-400 rounded-br-lg"></div>

            <span className="text-[10px] sm:text-[11px] font-black tracking-wide uppercase text-yellow-300 bg-slate-950/80 px-3 py-1 rounded-full shadow backdrop-blur-sm border border-yellow-400/30">
              Arahkan Benda ke Sini
            </span>
          </div>
        )}

        {/* Camera Controls Top Right */}
        {isCameraActive && !isLoading && (
          <div className="absolute top-3 right-3 flex gap-1.5 pointer-events-auto">
            <button
              onClick={toggleCameraFacing}
              title="Putar Kamera Depan / Belakang"
              className="p-2 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md text-yellow-400 rounded-xl border border-white/20 active:scale-95 transition-transform cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Pilih dari Galeri Foto"
              className="p-2 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md text-yellow-400 rounded-xl border border-white/20 active:scale-95 transition-transform cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <button
              onClick={stopCamera}
              title="Matikan Kamera Sekarang"
              className="p-2 bg-rose-600/90 hover:bg-rose-600 backdrop-blur-md text-white rounded-xl border border-white/20 active:scale-95 transition-transform cursor-pointer"
            >
              <Power className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading / AI Thinking Overlay with Instant Frozen Snapshot Preview */}
        {isLoading && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white z-20">
            {capturedPreview && (
              <img
                src={capturedPreview}
                alt="Foto Benda"
                className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
              />
            )}
            <div className="relative z-10 flex flex-col items-center">
              <div className="relative mb-2.5">
                <div className="w-12 h-12 rounded-full border-3 border-yellow-400/30 border-t-yellow-400 animate-spin flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
                </div>
              </div>
              <h3 className="text-sm sm:text-lg font-black text-yellow-400 tracking-wide mb-0.5">
                MENGENALI BENDA...
              </h3>
              <p className="text-[11px] sm:text-xs text-blue-100 max-w-xs font-medium leading-relaxed">
                Menyiapkan nama benda, suku kata, dan panduan bibir...
              </p>
            </div>
          </div>
        )}
      </div>

      {/* PRIMARY ACTION BUTTON: "FOTO BENDA" */}
      <div className="w-full max-w-md -mt-4 z-10 flex flex-col items-center px-3">
        <button
          id="btn-foto-benda"
          onClick={isCameraActive ? capturePhoto : () => fileInputRef.current?.click()}
          disabled={isLoading}
          className="min-h-[44px] px-6 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-full font-black text-sm sm:text-base shadow-[0_4px_0_#D1A100] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 border-2 border-white cursor-pointer"
        >
          <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 stroke-[2.5]" />
          <span>FOTO BENDA</span>
        </button>

        {/* Inline Error Toast/Banner */}
        {detectionError && (
          <div className="w-full mt-3 bg-red-50 border border-red-200 text-red-900 rounded-2xl p-3.5 flex items-start gap-2.5 shadow-sm animate-fadeIn">
            <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-red-600 font-bold text-xs">
              !
            </div>
            <div className="flex-1 text-xs">
              <p className="font-bold text-red-950 mb-0.5">Perhatian</p>
              <p className="text-red-800 leading-relaxed">{detectionError}</p>
            </div>
            <button
              onClick={() => setDetectionError(null)}
              className="text-xs font-bold text-red-700 hover:text-red-900 px-2 py-0.5 bg-red-100 hover:bg-red-200 rounded-lg cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </div>

      {/* QUICK PRESET SAMPLES */}
      <div className="w-full mt-4 px-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> Contoh Benda (Klik Untuk Coba):
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {SAMPLE_OBJECTS.map((sample) => (
            <button
              key={sample.nama}
              onClick={() => handlePickSample(sample)}
              className="flex-shrink-0 flex items-center gap-2 bg-white hover:bg-blue-50 border border-blue-100 hover:border-blue-300 px-3 py-2 rounded-xl shadow-sm hover:shadow transition-all text-left group cursor-pointer"
            >
              <span className="text-xl">{sample.emoji}</span>
              <div>
                <div className="font-black text-xs text-blue-950 group-hover:text-blue-700">{sample.nama}</div>
                <div className="text-[10px] font-bold text-blue-500">{sample.suku_kata}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
