import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  FlipHorizontal,
  Maximize2,
  Volume2,
  Sparkles,
  Info,
  Clock,
  Layers,
  Video,
  Camera,
  Upload,
} from "lucide-react";
import { VideoSignItem } from "../types";
import { SibiMotionCanvas } from "./SibiMotionCanvas";
import { playPopSound, triggerHaptic } from "../utils/audioUtils";

interface SibiVideoPlayerProps {
  item: VideoSignItem;
  autoPlay?: boolean;
  onEnded?: () => void;
  onUploadCustomVideo?: (item: VideoSignItem) => void;
  onRecordCustomVideo?: (item: VideoSignItem) => void;
  compact?: boolean;
}

export const SibiVideoPlayer: React.FC<SibiVideoPlayerProps> = ({
  item,
  autoPlay = true,
  onEnded,
  onUploadCustomVideo,
  onRecordCustomVideo,
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [speed, setSpeed] = useState<number>(1.0);
  const [isMirrored, setIsMirrored] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sync playback speed when changed
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Handle video element timeupdate & ended
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100);
      }
    };

    const handleEnded = () => {
      if (isLooping) {
        video.currentTime = 0;
        video.play().catch(() => {});
      } else {
        setIsPlaying(false);
        if (onEnded) onEnded();
      }
    };

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", handleEnded);
    };
  }, [isLooping, onEnded]);

  const togglePlay = () => {
    triggerHaptic(20);
    playPopSound();
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const restartVideo = () => {
    triggerHaptic(30);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      setIsPlaying(true);
    }
  };

  const toggleFullscreen = () => {
    triggerHaptic(20);
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleSpeakWord = () => {
    triggerHaptic(20);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(item.kata.toLowerCase());
      utterance.lang = "id-ID";
      utterance.rate = speed <= 0.5 ? 0.7 : 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  if (!item) {
    return (
      <div className="bg-slate-900 rounded-3xl p-6 text-center text-slate-400 text-sm">
        Memuat video isyarat...
      </div>
    );
  }

  // Badge color based on SPOK role
  const spokColor =
    item.spok === "S"
      ? "bg-blue-600 text-white"
      : item.spok === "P"
      ? "bg-emerald-600 text-white"
      : item.spok === "O"
      ? "bg-amber-500 text-slate-950 font-black"
      : "bg-purple-600 text-white";

  const spokBorder =
    item.spok === "S"
      ? "border-blue-400"
      : item.spok === "P"
      ? "border-emerald-400"
      : item.spok === "O"
      ? "border-amber-400"
      : "border-purple-400";

  return (
    <div
      ref={containerRef}
      className={`bg-slate-900 rounded-3xl overflow-hidden border-2 border-slate-700 shadow-xl flex flex-col transition-all ${
        compact ? "p-3" : "p-4 sm:p-5"
      }`}
    >
      {/* HEADER BAR: Word Name, SPOK Tag, Pronounce */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-xl text-xs font-black tracking-wider uppercase shadow-xs ${spokColor}`}
          >
            {item.spok} • {item.spok_label.split(" ")[0]}
          </span>
          <span className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-1.5">
            {item.emoji && <span className="text-lg">{item.emoji}</span>}
            {item.kata}
          </span>
          {item.suku_kata && (
            <span className="hidden sm:inline-block text-xs font-bold text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-lg border border-slate-700">
              {item.suku_kata}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {item.is_custom && (
            <span className="px-2 py-0.5 bg-yellow-400 text-slate-950 font-black text-[10px] rounded-lg">
              Video Guru
            </span>
          )}
          <button
            onClick={handleSpeakWord}
            title="Dengarkan Suara Pengucapan"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-yellow-300 rounded-xl transition-all cursor-pointer active:scale-95 border border-slate-700 flex items-center gap-1 text-xs font-bold"
          >
            <Volume2 className="w-4 h-4" />
            <span className="hidden sm:inline">Suara</span>
          </button>
        </div>
      </div>

      {/* VIDEO STAGE CONTAINER */}
      <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center group">
        {item.video_url ? (
          <video
            ref={videoRef}
            src={item.video_url}
            autoPlay={isPlaying}
            loop={isLooping}
            playsInline
            muted
            className={`w-full h-full object-cover transition-transform duration-200 ${
              isMirrored ? "scale-x-[-1]" : ""
            }`}
          />
        ) : (
          <SibiMotionCanvas
            gesturePreset={item.gesture_preset}
            word={item.kata}
            syllables={item.suku_kata}
            isPlaying={isPlaying}
            speed={speed}
            isMirrored={isMirrored}
            className="w-full h-full object-contain"
          />
        )}

        {/* Floating Mirror Indicator Badge */}
        {isMirrored && (
          <div className="absolute top-3 right-3 bg-blue-600/90 backdrop-blur-xs text-white text-[10px] font-black px-2.5 py-1 rounded-xl shadow-md border border-blue-400 flex items-center gap-1">
            <FlipHorizontal className="w-3 h-3" />
            <span>Mode Cermin (Tiru dengan Tangan Kanan)</span>
          </div>
        )}

        {/* Overlay Center Play Button when paused */}
        {!isPlaying && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 m-auto w-16 h-16 bg-blue-600/90 hover:bg-blue-500 text-white rounded-full flex items-center justify-center shadow-2xl backdrop-blur-xs cursor-pointer active:scale-90 transition-all border-2 border-white/50"
            title="Putar Video"
          >
            <Play className="w-8 h-8 fill-current ml-1" />
          </button>
        )}

        {/* Bottom Floating Progress line (if real video) */}
        {item.video_url && (
          <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-800/80">
            <div
              className="h-full bg-gradient-to-r from-yellow-400 to-emerald-400 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {/* CONTROLS TOOLBAR */}
      <div className="mt-3 bg-slate-800/90 rounded-2xl p-2.5 border border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Play / Pause, Restart */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={togglePlay}
            className={`p-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
              isPlaying
                ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Putar</span>
              </>
            )}
          </button>

          <button
            onClick={restartVideo}
            title="Putar dari Awal"
            className="p-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl transition-all cursor-pointer active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Center: Speed Control (0.5x, 0.75x, 1.0x) */}
        <div className="flex items-center gap-1 bg-slate-900/80 px-2 py-1 rounded-xl border border-slate-700">
          <Clock className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
          <span className="text-[10px] font-bold text-slate-400 mr-1 hidden sm:inline">Kecepatan:</span>
          {[0.5, 0.75, 1.0].map((s) => (
            <button
              key={s}
              onClick={() => {
                triggerHaptic(20);
                setSpeed(s);
              }}
              className={`px-2 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                speed === s
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Right: Mirror toggle, Loop, Fullscreen */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              triggerHaptic(20);
              setIsMirrored((prev) => !prev);
            }}
            title="Cerminkan Video agar pas dengan tangan murid"
            className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 border transition-all cursor-pointer active:scale-95 ${
              isMirrored
                ? "bg-blue-600 text-white border-blue-500"
                : "bg-slate-700/80 hover:bg-slate-600 text-slate-300 border-slate-600"
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span className="text-[11px] font-bold hidden sm:inline">Cermin</span>
          </button>

          <button
            onClick={toggleFullscreen}
            title="Layar Penuh"
            className="p-2 bg-slate-700/80 hover:bg-slate-600 text-slate-300 rounded-xl transition-all cursor-pointer active:scale-95 border border-slate-600"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* PEDAGOGICAL INSTRUCTION CARD BELOW VIDEO */}
      {!compact && (
        <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
          {/* Hand sign guide */}
          <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700 text-xs">
            <div className="flex items-center gap-1.5 font-black text-yellow-400 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gerakan Isyarat SIBI:</span>
            </div>
            <p className="text-slate-200 leading-relaxed font-medium">
              {item.deskripsi_isyarat}
            </p>
          </div>

          {/* Lip shape guide */}
          <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700 text-xs">
            <div className="flex items-center gap-1.5 font-black text-emerald-400 mb-1">
              <Info className="w-3.5 h-3.5" />
              <span>Bentuk Bibir & Artikulasi:</span>
            </div>
            <p className="text-slate-200 leading-relaxed font-medium">
              {item.panduan_bibir}
            </p>
          </div>
        </div>
      )}

      {/* QUICK ACTIONS: Rekam Video Sendiri / Unggah Video */}
      {!compact && (
        <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-400 flex items-center gap-1">
            <Video className="w-3.5 h-3.5 text-blue-400" />
            <span>Guru/Orang Tua bisa mengganti dengan video isyarat asli sendiri.</span>
          </div>

          <div className="flex items-center gap-2">
            {onRecordCustomVideo && (
              <button
                onClick={() => onRecordCustomVideo(item)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Rekam Video Saya</span>
              </button>
            )}

            {onUploadCustomVideo && (
              <button
                onClick={() => onUploadCustomVideo(item)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Video Berkas</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
