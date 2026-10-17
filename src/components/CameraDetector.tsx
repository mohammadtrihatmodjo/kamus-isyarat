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

  // Identify object via Gemini API backend
  const identifyImage = async (base64Image: string) => {
    setIsLoading(true);
    setDetectionError(null);
    setCapturedPreview(base64Image);
    triggerHaptic(60);
    playPopSound();

    try {
      const res = await fetch("/api/identify-object", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64Image,
          mimeType: "image/jpeg",
        }),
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
      setDetectionError(
        err.message || "Belum dapat mengenali benda. Pastikan pencahayaan cukup terang atau coba benda lain!"
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Capture snapshot from video feed
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Mirror if user facing
      if (cameraFacing === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      identifyImage(dataUrl);
    }
  };

  // Handle uploaded photo
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      identifyImage(base64);
    };
    reader.readAsDataURL(file);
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

      {/* Main Camera Viewport Card - Clean, Proportional 16:10 / 4:3 Frame */}
      <div className="relative w-full h-64 sm:h-72 md:h-80 bg-slate-950 rounded-3xl overflow-hidden shadow-lg border-4 border-white group">
        {isCameraActive ? (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${cameraFacing === "user" ? "-scale-x-100" : ""}`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-slate-900 to-slate-950 text-slate-200">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mb-2.5 border border-white/10">
              <VideoOff className="w-7 h-7 text-yellow-400" />
            </div>
            <p className="font-black text-sm sm:text-base max-w-xs text-white leading-tight">
              {cameraError ? "KAMERA TIDAK DAPAT DIAKSES" : "KAMERA SEDANG DIMATIKAN (OFF)"}
            </p>
            <p className="text-xs text-slate-400 max-w-xs mt-1">
              {cameraError || "Lampu kamera mati & hemat daya. Tekan tombol di bawah untuk menyalakan kembali."}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 mt-4">
              <button
                onClick={turnOnCamera}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-md active:translate-y-0.5 transition-all cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" /> Nyalakan Kamera (ON)
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-md active:translate-y-0.5 transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Unggah Foto Benda
              </button>
            </div>
          </div>
        )}

        {/* Live Indicator Overlay */}
        {isCameraActive && (
          <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 px-3 py-1 bg-red-500/90 backdrop-blur-sm rounded-full text-white text-[11px] font-black shadow-sm pointer-events-none">
            <div className="w-2 h-2 bg-white rounded-full animate-ping" />
            LIVE
          </div>
        )}

        {/* Viewfinder Target Overlay with Yellow Corner Accents */}
        {isCameraActive && !isLoading && (
          <div className="absolute inset-5 sm:inset-8 border border-white/20 rounded-2xl pointer-events-none flex items-center justify-center">
            {/* 4 Corner brackets */}
            <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-3 border-l-3 border-yellow-400 rounded-tl-lg"></div>
            <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-3 border-r-3 border-yellow-400 rounded-tr-lg"></div>
            <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-3 border-l-3 border-yellow-400 rounded-bl-lg"></div>
            <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-3 border-r-3 border-yellow-400 rounded-br-lg"></div>

            <span className="text-[11px] font-black tracking-wide uppercase text-yellow-300 bg-slate-950/80 px-3.5 py-1 rounded-full shadow backdrop-blur-sm border border-yellow-400/30">
              Arahkan Benda ke Sini
            </span>
          </div>
        )}

        {/* Camera Controls Top Right */}
        {isCameraActive && !isLoading && (
          <div className="absolute top-3.5 right-3.5 flex gap-1.5 pointer-events-auto">
            <button
              onClick={toggleCameraFacing}
              title="Putar Kamera Depan / Belakang"
              className="p-2 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md text-yellow-400 rounded-xl border border-white/20 active:scale-95 transition-transform cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Pilih dari Galeri Foto"
              className="p-2 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md text-yellow-400 rounded-xl border border-white/20 active:scale-95 transition-transform cursor-pointer shadow-sm"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <button
              onClick={stopCamera}
              title="Matikan Kamera Sekarang"
              className="p-2 bg-rose-600/90 hover:bg-rose-600 backdrop-blur-md text-white rounded-xl border border-white/20 active:scale-95 transition-transform cursor-pointer shadow-sm"
            >
              <Power className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading / AI Thinking Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center text-white z-20">
            <div className="relative mb-3">
              <div className="w-14 h-14 rounded-full border-3 border-yellow-400/30 border-t-yellow-400 animate-spin flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse" />
              </div>
            </div>
            <h3 className="text-base sm:text-lg font-black text-yellow-400 tracking-wide mb-0.5">
              MEMINDAI BENDA DENGAN AI...
            </h3>
            <p className="text-xs text-blue-100 max-w-xs font-medium leading-relaxed">
              Mendeteksi nama benda, pemenggalan suku kata, dan isyarat SIBI untukmu!
            </p>
          </div>
        )}
      </div>

      {/* PRIMARY ACTION BUTTON: "FOTO BENDA" (Fit & Proportional) */}
      <div className="w-full max-w-md -mt-5 z-10 flex flex-col items-center px-4">
        <button
          id="btn-foto-benda"
          onClick={isCameraActive ? capturePhoto : () => fileInputRef.current?.click()}
          disabled={isLoading}
          className="px-7 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-full font-black text-base sm:text-lg shadow-[0_5px_0_#D1A100] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2.5 border-3 border-white cursor-pointer"
        >
          <Camera className="w-5 h-5 text-slate-950 stroke-[2.5]" />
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
