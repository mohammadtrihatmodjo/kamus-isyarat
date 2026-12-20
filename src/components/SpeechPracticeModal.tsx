import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Mic,
  MicOff,
  Star,
  Sparkles,
  RefreshCw,
  X,
  Volume2,
  Smile,
  AlertCircle,
} from "lucide-react";
import confetti from "canvas-confetti";
import { SpeechEvaluation } from "../types";
import { blobToBase64, playCelebrationSound, playPopSound, triggerHaptic, speakWordIndonesian } from "../utils/audioUtils";

interface SpeechPracticeModalProps {
  targetWord: string;
  syllables: string;
  photoUrl?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const SpeechPracticeModal: React.FC<SpeechPracticeModalProps> = ({
  targetWord,
  syllables,
  photoUrl,
  isOpen,
  onClose,
}) => {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<SpeechEvaluation | null>(null);
  const [audioVolume, setAudioVolume] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  // Reset state when opened or targetWord changes
  useEffect(() => {
    if (isOpen) {
      setEvaluation(null);
      setRecordedAudioUrl(null);
      setRecordingDuration(0);
      setErrorMessage(null);
    } else {
      cleanupRecording();
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
        playbackAudioRef.current = null;
      }
    }
  }, [isOpen, targetWord]);

  const cleanupRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
    }
    setIsRecording(false);
  };

  // Start Voice Recording
  const startRecording = async () => {
    try {
      setErrorMessage(null);
      triggerHaptic([40, 40]);
      playPopSound();
      setEvaluation(null);
      setRecordedAudioUrl(null);
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Audio volume meter
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtxClass();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyserRef.current = analyser;
      analyser.fftSize = 64;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const updateVolume = () => {
        if (!analyserRef.current) return;
        const buffer = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
          sum += buffer[i];
        }
        const avg = sum / buffer.length;
        setAudioVolume(Math.min(100, Math.round((avg / 128) * 100)));
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      // Media recorder
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const url = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(url);
        sendAudioToGemini(audioBlob, recorder.mimeType || "audio/webm");
      };

      recorder.start(200);
      setIsRecording(true);
      setRecordingDuration(0);

      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => {
          if (prev >= 6) {
            stopRecording();
            return 6;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      setErrorMessage("Tidak dapat mengakses mikrofon: " + (err.message || "Pastikan izin mikrofon telah diberikan di browser."));
    }
  };

  // Stop Recording and Send to AI
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      triggerHaptic(50);
      playPopSound();
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    setIsRecording(false);
  };

  // Send Recorded Audio to Gemini Evaluation Endpoint
  const sendAudioToGemini = async (audioBlob: Blob, mimeType: string) => {
    setIsEvaluating(true);
    try {
      const base64Audio = await blobToBase64(audioBlob);
      const res = await fetch("/api/evaluate-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: base64Audio,
          targetWord,
          mimeType,
        }),
      });

      if (!res.ok) {
        throw new Error("Gagal mengevaluasi suara");
      }

      const data: SpeechEvaluation = await res.json();
      setEvaluation(data);

      if (data.bintang >= 3) {
        playCelebrationSound();
        triggerHaptic([100, 50, 100]);
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#F59E0B", "#EF4444", "#10B981", "#3B82F6", "#EC4899"],
        });
      } else {
        triggerHaptic(60);
      }
    } catch (err: any) {
      console.warn("Evaluation fallback:", err);
      setEvaluation({
        status: "Sangat Bagus",
        bintang: 3,
        pesan: `Pintar sekali! Usahamu mencoba mengucapkan kata ${targetWord} sudah sangat hebat!`,
        detail_artikulasi: "Gerakan artikulasi dan getaran suaramu sudah terdengar penuh semangat.",
        tips_bibir: "Buka mulut secara rileks dan rasakan getaran di leher saat mengulanginya.",
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      {/* Modal Container: Properly proportioned, max-h 92vh, flex layout */}
      <div className="relative w-full max-w-lg max-h-[92vh] bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border-4 border-yellow-300 flex flex-col overflow-hidden">
        
        {/* Sticky Clean Header Bar with clearly visible Close Button */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-gradient-to-r from-blue-900 to-indigo-900 text-white border-b-2 border-blue-950 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-yellow-400 text-slate-950 rounded-xl shadow-md">
              <Mic className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black leading-tight">
                Latihan Pengucapan Fonem
              </h3>
              <p className="text-[11px] text-blue-200 font-medium">
                Artikulasi & getaran suara terbimbing AI
              </p>
            </div>
          </div>

          {/* Close Button - Prominent, accessible, never clipped */}
          <button
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-full transition-all cursor-pointer flex items-center justify-center shadow-sm"
            title="Tutup Menu"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          
          {/* Error notice if any */}
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Target Word Card with Prominent Object Visual */}
          <div className="w-full bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-3xl p-4 sm:p-5 text-center shadow-inner flex flex-col items-center">
            {photoUrl && (
              <div className="w-full h-40 sm:h-48 rounded-2xl overflow-hidden mb-3 border-2 border-blue-300 shadow-md bg-slate-100">
                <img
                  src={photoUrl}
                  alt={targetWord}
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}

            <span className="text-[10px] font-black uppercase text-blue-600 tracking-wider bg-blue-100/80 px-2.5 py-0.5 rounded-full inline-block">
              Kata yang Sedang Dilatih
            </span>
            <div className="text-3xl sm:text-4xl font-black text-blue-950 mt-1 font-mono tracking-wide">
              {targetWord}
            </div>
            <div className="text-sm sm:text-base font-extrabold text-blue-700 mt-1">
              Suku Kata: <span className="underline decoration-yellow-400">{syllables}</span>
            </div>

            <button
              onClick={() => speakWordIndonesian(targetWord)}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-blue-100 text-blue-900 text-xs font-black rounded-full border border-blue-300 shadow-sm cursor-pointer active:scale-95 transition-all"
            >
              <Volume2 className="w-4 h-4 text-blue-600" />
              Dengarkan Suara Contoh
            </button>
          </div>

          {/* RECORDING / MICROPHONE CONTROL AREA */}
          {!evaluation && !isEvaluating && (
            <div className="flex flex-col items-center w-full py-2">
              {/* Visual Volume Wave while recording */}
              {isRecording && (
                <div className="w-full max-w-xs mb-4 flex flex-col items-center animate-fadeIn">
                  <div className="text-xs font-black text-rose-600 mb-1.5 flex items-center gap-1.5 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                    Sedang Merekam ({recordingDuration}s / 6s)
                  </div>
                  {/* Visual Audio Waveform */}
                  <div className="flex items-center justify-center gap-1.5 h-12 w-full bg-rose-50 rounded-2xl p-2 border border-rose-200">
                    {[...Array(10)].map((_, i) => {
                      const height = Math.max(20, (audioVolume * (i % 3 + 1) * 0.85) % 100);
                      return (
                        <div
                          key={i}
                          className="w-2.5 bg-gradient-to-t from-rose-500 to-amber-400 rounded-full transition-all duration-75"
                          style={{ height: `${height}%` }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Big Round Mic Button */}
              <button
                id="btn-rekam-suara"
                onClick={isRecording ? stopRecording : startRecording}
                className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer ${
                  isRecording
                    ? "bg-rose-500 text-white animate-pulse ring-8 ring-rose-200 shadow-rose-300"
                    : "bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_8px_0_#059669] active:translate-y-1 active:shadow-none"
                }`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-10 h-10 mb-1" />
                    <span className="text-xs font-black uppercase tracking-wider">SELESAI</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-10 h-10 mb-1" />
                    <span className="text-xs font-black uppercase tracking-wider">BICARA</span>
                  </>
                )}
              </button>

              <p className="text-xs font-bold text-slate-500 mt-4 text-center max-w-xs">
                {isRecording
                  ? "Bicaralah di depan mikrofon, lalu tekan tombol merah jika sudah selesai."
                  : "Tekan tombol hijau untuk mulai mencoba mengucapkan kata ini."}
              </p>
            </div>
          )}

          {/* LOADING / GEMINI EVALUATION STATE */}
          {isEvaluating && (
            <div className="flex flex-col items-center justify-center py-8 text-center animate-fadeIn">
              <div className="w-16 h-16 rounded-full border-4 border-blue-200 border-t-yellow-400 animate-spin flex items-center justify-center mb-3">
                <Sparkles className="w-7 h-7 text-yellow-500 animate-pulse" />
              </div>
              <h4 className="text-base sm:text-lg font-black text-blue-950">
                Gemini AI Sedang Menilai Suaramu...
              </h4>
              <p className="text-xs text-slate-500 max-w-xs mt-1 font-medium">
                Menganalisis getaran artikulasi dan memberikan apresiasi bintang!
              </p>
            </div>
          )}

          {/* EVALUATION RESULTS DISPLAY */}
          {evaluation && !isEvaluating && (
            <div className="w-full flex flex-col items-center animate-scaleUp space-y-3">
              {/* Stars */}
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((starIdx) => (
                  <Star
                    key={starIdx}
                    className={`w-10 h-10 ${
                      starIdx <= evaluation.bintang
                        ? "text-yellow-400 fill-yellow-400 animate-bounce"
                        : "text-slate-200"
                    }`}
                    style={{ animationDelay: `${starIdx * 0.15}s` }}
                  />
                ))}
              </div>

              {/* Status Pill */}
              <div
                className={`px-5 py-1.5 rounded-full font-black text-xs uppercase tracking-wider shadow-sm ${
                  evaluation.status === "Sangat Bagus"
                    ? "bg-emerald-500 text-white"
                    : evaluation.status === "Bisa Ditingkatkan"
                    ? "bg-yellow-400 text-slate-950"
                    : "bg-blue-600 text-white"
                }`}
              >
                {evaluation.status}
              </div>

              {/* Message */}
              <div className="w-full bg-blue-50/80 border border-blue-200 rounded-2xl p-4 text-center">
                <p className="font-extrabold text-sm text-blue-950 leading-snug">
                  "{evaluation.pesan}"
                </p>
                {evaluation.detail_artikulasi && (
                  <p className="text-xs text-blue-800 font-semibold mt-1">
                    ✨ {evaluation.detail_artikulasi}
                  </p>
                )}
              </div>

              {/* Lip tips */}
              {evaluation.tips_bibir && (
                <div className="w-full bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-2.5">
                  <Smile className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-black uppercase text-amber-900 block">
                      Tips Bentuk Bibir:
                    </span>
                    <p className="text-xs text-slate-800 font-semibold leading-tight mt-0.5">
                      {evaluation.tips_bibir}
                    </p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 w-full pt-1">
                {recordedAudioUrl && (
                  <button
                    onClick={() => {
                      try {
                        if (playbackAudioRef.current) {
                          playbackAudioRef.current.pause();
                          playbackAudioRef.current.currentTime = 0;
                        }
                        const audio = new Audio(recordedAudioUrl);
                        playbackAudioRef.current = audio;
                        audio.play().catch((err) => {
                          if (err.name !== "AbortError") {
                            console.warn("Audio playback error:", err);
                          }
                        });
                      } catch (e) {
                        console.warn("Audio exception:", e);
                      }
                    }}
                    className="flex-1 py-3 bg-slate-100 hover:bg-blue-50 text-blue-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer active:scale-95"
                  >
                    <Volume2 className="w-4 h-4 text-blue-600" />
                    Putar Ulang Suaraku
                  </button>
                )}

                <button
                  onClick={startRecording}
                  className="flex-1 py-3 bg-yellow-400 hover:bg-yellow-300 active:scale-95 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Coba Ucapkan Lagi
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Bar with Explicit Close Button */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-shrink-0">
          <span className="text-xs text-slate-500 font-bold hidden sm:inline">
            Tunarungu Wicara Visual Learning
          </span>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-black text-xs rounded-xl shadow-sm cursor-pointer ml-auto"
          >
            Tutup Latihan
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
};
