import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  X,
  Play,
  Pause,
  RotateCcw,
  Check,
  AlertCircle,
  FlipHorizontal,
  Sparkles,
  Video,
} from "lucide-react";
import { VideoSignItem } from "../types";
import { triggerHaptic, playPopSound } from "../utils/audioUtils";

interface VideoRecorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetItem: VideoSignItem | null;
  onSaveVideo: (item: VideoSignItem, videoDataUrl: string, videoBlob?: Blob | null) => void;
}

export const VideoRecorderModal: React.FC<VideoRecorderModalProps> = ({
  isOpen,
  onClose,
  targetItem,
  onSaveVideo,
}) => {
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  const [recordedDataUrl, setRecordedDataUrl] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoStreamRef = useRef<MediaStream | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordedBlobRef = useRef<Blob | null>(null);
  const recordTimerRef = useRef<any>(null);

  // Stop camera tracks cleanly
  const stopTracks = () => {
    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((tr) => tr.stop());
      videoStreamRef.current = null;
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Start Camera
  const startCamera = async () => {
    stopTracks();
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false, // video gestures do not need sound
      });
      videoStreamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        liveVideoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch (err: any) {
      console.error("Camera access error:", err);
      setErrorMsg("Kamera tidak dapat diakses. Pastikan izin kamera telah diberikan.");
    }
  };

  useEffect(() => {
    if (isOpen && !recordedBlobUrl) {
      startCamera();
    } else {
      stopTracks();
    }

    return () => {
      stopTracks();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    };
  }, [isOpen, facingMode, recordedBlobUrl]);

  // Start Countdown then Record
  const handleStartRecordingFlow = () => {
    triggerHaptic(30);
    playPopSound();
    setCountdown(3);

    let count = 3;
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
        triggerHaptic(20);
      } else {
        clearInterval(interval);
        setCountdown(null);
        startActualRecording();
      }
    }, 900);
  };

  const startActualRecording = () => {
    if (!videoStreamRef.current) return;
    try {
      chunksRef.current = [];
      let mimeType = "video/webm";
      if (MediaRecorder.isTypeSupported("video/webm;codecs=vp8")) {
        mimeType = "video/webm;codecs=vp8";
      } else if (MediaRecorder.isTypeSupported("video/mp4")) {
        mimeType = "video/mp4";
      }

      const recorder = new MediaRecorder(videoStreamRef.current, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      const convertBlobToDataUrl = (blob: Blob): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === "string") {
              resolve(reader.result);
            } else {
              reject(new Error("Gagal mengonversi video"));
            }
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      };

      recorder.onstop = () => {
        const fullBlob = new Blob(chunksRef.current, { type: mimeType });
        recordedBlobRef.current = fullBlob;
        const blobUrl = URL.createObjectURL(fullBlob);
        setRecordedBlobUrl(blobUrl);

        // Convert blob to base64 DataURL for permanent storage
        convertBlobToDataUrl(fullBlob)
          .then((dUrl) => {
            setRecordedDataUrl(dUrl);
          })
          .catch((e) => {
            console.warn("Pre-conversion warning:", e);
          });

        stopTracks();
      };

      recorder.start(100);
      setIsRecording(true);
      setRecordingSeconds(0);
      triggerHaptic(50);

      // Timer with auto-stop at 5 seconds
      let sec = 0;
      recordTimerRef.current = setInterval(() => {
        sec += 1;
        setRecordingSeconds(sec);
        if (sec >= 5) {
          stopActualRecording();
        }
      }, 1000);
    } catch (err: any) {
      console.error("Recording start error:", err);
      setErrorMsg("Perekaman video gagal dimulai pada browser ini.");
    }
  };

  const stopActualRecording = () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    triggerHaptic(40);
  };

  const handleRetake = () => {
    triggerHaptic(20);
    if (recordedBlobUrl) {
      try {
        URL.revokeObjectURL(recordedBlobUrl);
      } catch {}
    }
    recordedBlobRef.current = null;
    setRecordedBlobUrl(null);
    setRecordedDataUrl(null);
    setRecordingSeconds(0);
    startCamera();
  };

  const handleSave = async () => {
    if (!targetItem) return;
    setIsSaving(true);
    try {
      let finalDataUrl = recordedDataUrl;
      if (!finalDataUrl && recordedBlobRef.current) {
        const reader = new FileReader();
        finalDataUrl = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(recordedBlobRef.current!);
        });
      }

      if (!finalDataUrl && !recordedBlobUrl) {
        setIsSaving(false);
        return;
      }

      triggerHaptic(50);
      playPopSound();
      onSaveVideo(targetItem, finalDataUrl || recordedBlobUrl!, recordedBlobRef.current);
      handleClose();
    } catch (err) {
      console.error("Save error:", err);
      setErrorMsg("Gagal menyimpan video. Coba rekam ulang.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    stopTracks();
    recordedBlobRef.current = null;
    setRecordedBlobUrl(null);
    setRecordedDataUrl(null);
    setCountdown(null);
    setIsRecording(false);
    setIsSaving(false);
    onClose();
  };

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border-2 border-slate-700 rounded-3xl max-w-lg w-full my-auto overflow-hidden shadow-2xl flex flex-col animate-scaleUp">
        {/* MODAL HEADER */}
        <div className="px-5 py-4 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-600 flex items-center justify-center text-white">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                Rekam Video Isyarat Sendiri
              </h3>
              <p className="text-xs text-slate-400">
                Kosa Kata: <strong className="text-yellow-400">{targetItem?.kata}</strong> ({targetItem?.spok_label})
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CAMERA / PREVIEW VIEWPORT */}
        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
          {recordedBlobUrl ? (
            // REVIEW RECORDED VIDEO
            <video
              ref={previewVideoRef}
              src={recordedBlobUrl}
              autoPlay
              loop
              playsInline
              controls
              className="w-full h-full object-contain"
            />
          ) : (
            // LIVE CAMERA
            <>
              <video
                ref={liveVideoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  facingMode === "user" ? "scale-x-[-1]" : ""
                }`}
              />

              {/* Viewfinder Guide Box */}
              <div className="absolute inset-8 border-2 border-dashed border-yellow-400/60 rounded-2xl pointer-events-none flex flex-col items-center justify-between p-3">
                <span className="text-[11px] font-bold text-yellow-300 bg-black/60 px-2 py-0.5 rounded-md">
                  Posisikan tangan & wajah di dalam kotak
                </span>
                <span className="text-[10px] text-slate-300 bg-black/60 px-2 py-0.5 rounded-md">
                  Durasi isyarat: 3 - 5 detik
                </span>
              </div>

              {/* Countdown Overlay */}
              {countdown !== null && (
                <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center z-20">
                  <span className="text-7xl font-black text-yellow-400 animate-ping">
                    {countdown}
                  </span>
                  <span className="text-white text-sm font-bold mt-3">
                    Bersiap memperagakan isyarat...
                  </span>
                </div>
              )}

              {/* Recording In-Progress Banner */}
              {isRecording && (
                <div className="absolute top-4 left-4 bg-rose-600/90 text-white px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg text-xs font-black animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  <span>MEREKAM ({recordingSeconds}/5s)</span>
                </div>
              )}
            </>
          )}

          {errorMsg && (
            <div className="absolute inset-4 bg-rose-950/90 text-rose-200 p-4 rounded-2xl flex flex-col items-center justify-center text-center text-xs">
              <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
              <p className="font-bold">{errorMsg}</p>
              <button
                onClick={startCamera}
                className="mt-3 px-3 py-1.5 bg-rose-700 hover:bg-rose-600 text-white rounded-xl font-bold cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}
        </div>

        {/* BOTTOM CONTROLS */}
        <div className="p-4 bg-slate-800/80 border-t border-slate-700 flex flex-col gap-3">
          {recordedBlobUrl ? (
            // ACTIONS AFTER RECORDING
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={handleRetake}
                className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Rekam Ulang</span>
              </button>

              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-md"
              >
                {isSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menyimpan & Mempublikasikan...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Simpan & Publikasikan Video</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            // ACTIONS WHILE CAMERA IS ACTIVE
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setFacingMode((prev) => (prev === "user" ? "environment" : "user"))}
                disabled={isRecording}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                <span>Ganti Kamera</span>
              </button>

              {isRecording ? (
                <button
                  onClick={stopActualRecording}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer active:scale-95 animate-pulse"
                >
                  <span className="w-3 h-3 bg-white rounded-xs" />
                  <span>Selesai Merekam ({recordingSeconds}s)</span>
                </button>
              ) : (
                <button
                  onClick={handleStartRecordingFlow}
                  disabled={!cameraActive || countdown !== null}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700 text-white rounded-2xl text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer active:scale-95 transition-all"
                >
                  <Video className="w-4 h-4" />
                  <span>Mulai Rekam (3.. 2.. 1..)</span>
                </button>
              )}
            </div>
          )}

          {/* Pedagogy tip */}
          <div className="text-[11px] text-slate-400 text-center">
            Tips: Pastikan latar belakang terang dan tangan memperagakan isyarat SIBI secara tenang.
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
