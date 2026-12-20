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
  Video,
  Camera,
  Upload,
  Trash2,
} from "lucide-react";
import { VideoSignItem } from "../types";
import { SibiMotionCanvas } from "./SibiMotionCanvas";
import {
  isImageMediaUrl,
  getVideoPosterUrl,
  getVideoMp4FallbackUrl,
} from "../utils/videoSignDatabase";
import { playPopSound, triggerHaptic } from "../utils/audioUtils";

interface SibiVideoPlayerProps {
  item: VideoSignItem;
  autoPlay?: boolean;
  defaultSpeed?: number;
  defaultMirrored?: boolean;
  onSettingsChange?: (patch: {
    defaultPlaybackSpeed?: number;
    defaultMirrored?: boolean;
  }) => void;
  onEnded?: () => void;
  onUploadCustomVideo?: (item: VideoSignItem) => void;
  onRecordCustomVideo?: (item: VideoSignItem) => void;
  onDeleteCustomVideo?: (item: VideoSignItem) => Promise<void> | void;
  compact?: boolean;
  hideHeader?: boolean;
}

export const SibiVideoPlayer: React.FC<SibiVideoPlayerProps> = ({
  item,
  autoPlay = true,
  defaultSpeed = 1.0,
  defaultMirrored = false,
  onSettingsChange,
  onEnded,
  onUploadCustomVideo,
  onRecordCustomVideo,
  onDeleteCustomVideo,
  compact = false,
  hideHeader = false,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [speed, setSpeed] = useState<number>(defaultSpeed);
  const [isMirrored, setIsMirrored] = useState<boolean>(defaultMirrored);
  const [isLooping] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0);
  const [isVideoReady, setIsVideoReady] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const hasUserVideo = Boolean(item?.video_url && item.video_url.trim());
  const isImageUrl = isImageMediaUrl(item?.video_url);
  const posterUrl = getVideoPosterUrl(item?.video_url);
  const mp4FallbackUrl = getVideoMp4FallbackUrl(item?.video_url);

  const preferMp4First =
    typeof navigator !== "undefined" &&
    /iPad|iPhone|iPod|Safari/.test(navigator.userAgent) &&
    !/Chrome|Chromium|Edg/.test(navigator.userAgent);

  // Sync cross-device settings when updated from Cloud
  useEffect(() => {
    if (typeof defaultSpeed === "number" && defaultSpeed > 0) {
      setSpeed(defaultSpeed);
    }
  }, [defaultSpeed]);

  useEffect(() => {
    setIsMirrored(Boolean(defaultMirrored));
  }, [defaultMirrored]);

  // Reset playback state cleanly when switching words or video URLs
  useEffect(() => {
    setProgress(0);
    setConfirmDelete(false);
    setIsPlaying(autoPlay);
    const vid = videoRef.current;
    if (vid) {
      setIsVideoReady(vid.readyState >= 2);
      vid.playbackRate = speed;
      if (autoPlay) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    } else {
      setIsVideoReady(false);
    }
  }, [item?.id, item?.video_url, autoPlay]);

  // Sync playback speed on HTMLVideoElement
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, item?.video_url]);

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
  }, [isLooping, onEnded, item?.video_url]);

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
    } else {
      document.exitFullscreen?.().catch(() => {});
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

  const handleChangeSpeed = (nextSpeed: number) => {
    triggerHaptic(20);
    setSpeed(nextSpeed);
    onSettingsChange?.({ defaultPlaybackSpeed: nextSpeed });
  };

  const handleToggleMirror = () => {
    triggerHaptic(20);
    const nextMirror = !isMirrored;
    setIsMirrored(nextMirror);
    onSettingsChange?.({ defaultMirrored: nextMirror });
  };

  if (!item) {
    return (
      <div className="bg-slate-900 rounded-3xl p-6 text-center text-slate-400 text-sm">
        Memuat video isyarat...
      </div>
    );
  }

  const spokLabelShort = (item.spok_label || "").split(" ")[0] || item.spok;

  return (
    <div
      ref={containerRef}
      className={`bg-slate-900 rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-700 shadow-lg flex flex-col transition-all ${
        compact ? "p-2.5 sm:p-3.5" : "p-3 sm:p-4"
      }`}
    >
      {/* HEADER BAR: Word Name, Clean Unboxed Metadata, Pronounce */}
      {!hideHeader && (
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <span className="text-amber-300 font-bold">
                {item.spok} · {spokLabelShort}
              </span>
              {item.suku_kata && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{item.suku_kata}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className={hasUserVideo ? "text-emerald-400" : "text-slate-400"}>
                {hasUserVideo ? "Video Saya" : "Animasi Cadangan"}
              </span>
            </div>
            <div className="text-lg sm:text-2xl font-black text-white tracking-tight flex items-center gap-1.5 truncate">
              {item.emoji && <span className="text-base sm:text-lg">{item.emoji}</span>}
              <span className="truncate">{item.kata}</span>
            </div>
          </div>

          <button
            onClick={handleSpeakWord}
            title="Dengarkan Suara Pengucapan"
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl transition-all cursor-pointer active:scale-95 border border-slate-700 flex items-center gap-1.5 text-xs font-bold shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span className="hidden sm:inline">Suara</span>
          </button>
        </div>
      )}

      {/* VIDEO STAGE CONTAINER: Instant Poster Frame + Preloaded Stream (Zero Black Screen!) */}
      <div className="relative w-full aspect-video bg-slate-800 rounded-2xl overflow-hidden border border-slate-700 flex items-center justify-center group">
        {hasUserVideo ? (
          isImageUrl ? (
            <img
              src={item.video_url}
              alt={`Isyarat SIBI ${item.kata}`}
              className={`w-full h-full object-contain bg-slate-900 transition-transform duration-200 ${
                isMirrored ? "scale-x-[-1]" : ""
              }`}
            />
          ) : (
            <>
              {/* Instant cached first-frame poster stays visible until video frame paints — zero black flash */}
              {posterUrl && !isVideoReady && (
                <img
                  src={posterUrl}
                  alt={`Pratinjau ${item.kata}`}
                  className={`absolute inset-0 w-full h-full object-cover pointer-events-none select-none ${
                    isMirrored ? "scale-x-[-1]" : ""
                  }`}
                />
              )}
              <video
                key={item.video_url}
                ref={videoRef}
                poster={posterUrl || undefined}
                preload="auto"
                autoPlay={isPlaying}
                loop={isLooping}
                playsInline
                muted
                onLoadedData={(ev) => {
                  ev.currentTarget.playbackRate = speed;
                  setIsVideoReady(true);
                }}
                onCanPlay={() => setIsVideoReady(true)}
                onPlaying={() => setIsVideoReady(true)}
                className={`relative z-[1] w-full h-full object-cover transition-opacity duration-150 ${
                  isMirrored ? "scale-x-[-1]" : ""
                } ${isVideoReady || !posterUrl ? "opacity-100" : "opacity-0"}`}
              >
                {preferMp4First && mp4FallbackUrl ? (
                  <>
                    <source src={mp4FallbackUrl} type="video/mp4" />
                    <source src={item.video_url} />
                  </>
                ) : (
                  <>
                    <source src={item.video_url} />
                    {mp4FallbackUrl && mp4FallbackUrl !== item.video_url && (
                      <source src={mp4FallbackUrl} type="video/mp4" />
                    )}
                  </>
                )}
              </video>
            </>
          )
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

        {/* Mirror Indicator */}
        {isMirrored && (
          <div className="absolute top-2.5 right-2.5 z-[2] bg-slate-950/80 backdrop-blur-xs text-blue-200 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1">
            <FlipHorizontal className="w-3 h-3 text-blue-400" />
            <span>Mode Cermin</span>
          </div>
        )}

        {/* Overlay Center Play Button when paused */}
        {!isPlaying && !isImageUrl && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 z-[2] m-auto w-14 h-14 sm:w-16 sm:h-16 bg-blue-600/90 hover:bg-blue-500 text-white rounded-full flex items-center justify-center shadow-2xl backdrop-blur-xs cursor-pointer active:scale-90 transition-all border-2 border-white/50"
            title="Putar Video"
          >
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
          </button>
        )}

        {/* Bottom Progress Bar (for real video stream) */}
        {hasUserVideo && !isImageUrl && (
          <div className="absolute bottom-0 inset-x-0 z-[2] h-1.5 bg-slate-800/80">
            <div
              className="h-full bg-emerald-400 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {/* CONTROLS TOOLBAR (Synced across devices) */}
      <div className="mt-3 bg-slate-800/90 rounded-2xl p-2 sm:p-2.5 border border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Play / Pause, Restart */}
        <div className="flex items-center gap-1.5">
          {!isImageUrl && (
            <>
              <button
                onClick={togglePlay}
                className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                  isPlaying
                    ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                    : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs"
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
                className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl transition-all cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Center: Speed Control (0.5x, 0.75x, 1.0x) - Synced across devices */}
        {!isImageUrl && (
          <div className="flex items-center gap-1 bg-slate-900/80 px-2 py-1 rounded-xl border border-slate-700 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
            <span className="text-[10px] font-sans font-semibold text-slate-400 mr-1 hidden sm:inline">
              Kecepatan:
            </span>
            {[0.5, 0.75, 1.0].map((s) => (
              <button
                key={s}
                onClick={() => handleChangeSpeed(s)}
                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  speed === s
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        )}

        {/* Right: Mirror toggle & Fullscreen */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleToggleMirror}
            title="Cerminkan Video (sinkron di semua perangkat)"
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
          <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700 text-xs">
            <div className="flex items-center gap-1.5 font-black text-amber-300 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gerakan Isyarat SIBI</span>
            </div>
            <p className="text-slate-200 leading-relaxed font-medium">
              {item.deskripsi_isyarat}
            </p>
          </div>

          <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700 text-xs">
            <div className="flex items-center gap-1.5 font-black text-emerald-400 mb-1">
              <Info className="w-3.5 h-3.5" />
              <span>Bentuk Bibir &amp; Artikulasi</span>
            </div>
            <p className="text-slate-200 leading-relaxed font-medium">
              {item.panduan_bibir}
            </p>
          </div>
        </div>
      )}

      {/* QUICK ACTIONS: Rekam / Unggah / Hapus Video */}
      {!compact && (
        <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span>
              {hasUserVideo
                ? "Menampilkan video asli buatan Anda (sinkron di semua perangkat)."
                : "Video asli telah dihapus/kosong — menampilkan animasi cadangan."}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRecordCustomVideo && (
              <button
                onClick={() => onRecordCustomVideo(item)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{hasUserVideo ? "Rekam Ulang" : "Rekam Video"}</span>
              </button>
            )}

            {onUploadCustomVideo && (
              <button
                onClick={() => onUploadCustomVideo(item)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Video</span>
              </button>
            )}

            {hasUserVideo && onDeleteCustomVideo && (
              confirmDelete ? (
                <div className="flex items-center gap-1.5 bg-rose-950/80 border border-rose-500/60 px-2.5 py-1 rounded-xl">
                  <span className="text-[11px] font-bold text-rose-200">
                    Hapus video?
                  </span>
                  <button
                    disabled={isDeleting}
                    onClick={async () => {
                      setIsDeleting(true);
                      try {
                        await onDeleteCustomVideo(item);
                      } finally {
                        setIsDeleting(false);
                        setConfirmDelete(false);
                      }
                    }}
                    className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-black cursor-pointer"
                  >
                    {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                  </button>
                  <button
                    disabled={isDeleting}
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-0.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-rose-950 text-rose-300 border border-slate-700 hover:border-rose-600 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                  title="Hapus video buatan Anda"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
