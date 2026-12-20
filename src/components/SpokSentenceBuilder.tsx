import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sparkles,
  Repeat,
  Info,
  Edit2,
  BookOpen,
} from "lucide-react";
import { VideoSignItem, SPOKCategory } from "../types";
import {
  PRESET_SPOK_SENTENCES,
  PRESET_VIDEO_VOCABULARY,
  preloadVideoAsset,
} from "../utils/videoSignDatabase";
import { SibiVideoPlayer } from "./SibiVideoPlayer";
import {
  triggerHaptic,
  playPopSound,
  playSuccessSound,
} from "../utils/audioUtils";
import { recordStudentActivity } from "../utils/studentProgress";
import confetti from "canvas-confetti";

interface SpokSentenceBuilderProps {
  vocabularies: VideoSignItem[];
  defaultSpeed?: number;
  defaultMirrored?: boolean;
  onSettingsChange?: (patch: {
    defaultPlaybackSpeed?: number;
    defaultMirrored?: boolean;
  }) => void;
  onUploadCustomVideo: (item: VideoSignItem) => void;
  onRecordCustomVideo: (item: VideoSignItem) => void;
  onDeleteCustomVideo?: (item: VideoSignItem) => Promise<void> | void;
}

function refreshSlotSelection(
  prev: VideoSignItem | null,
  slotItems: VideoSignItem[],
  preferredId?: string
): VideoSignItem | null {
  if (slotItems.length === 0) return null;
  if (prev) {
    const match = slotItems.find(
      (v) =>
        v.id === prev.id ||
        v.kata.trim().toUpperCase() === prev.kata.trim().toUpperCase()
    );
    if (match) return match;
  }
  if (preferredId) {
    const pref = slotItems.find((v) => v.id === preferredId);
    if (pref) return pref;
  }
  return slotItems[0];
}

export const SpokSentenceBuilder: React.FC<SpokSentenceBuilderProps> = ({
  vocabularies,
  defaultSpeed = 1.0,
  defaultMirrored = false,
  onSettingsChange,
  onUploadCustomVideo,
  onRecordCustomVideo,
  onDeleteCustomVideo,
}) => {
  // Strictly use effective vocabularies passed from parent; fall back to presets only if completely empty
  const safeVocabularies =
    vocabularies && vocabularies.length > 0
      ? vocabularies
      : PRESET_VIDEO_VOCABULARY;

  const subjekItems = safeVocabularies.filter((v) => v && v.spok === "S");
  const predikatItems = safeVocabularies.filter((v) => v && v.spok === "P");
  const objekItems = safeVocabularies.filter((v) => v && v.spok === "O");
  const keteranganItems = safeVocabularies.filter((v) => v && v.spok === "K");

  const [selectedSubjek, setSelectedSubjek] = useState<VideoSignItem | null>(
    () => refreshSlotSelection(null, subjekItems, "s-saya")
  );
  const [selectedPredikat, setSelectedPredikat] =
    useState<VideoSignItem | null>(() =>
      refreshSlotSelection(null, predikatItems, "p-belajar")
    );
  const [selectedObjek, setSelectedObjek] = useState<VideoSignItem | null>(() =>
    refreshSlotSelection(null, objekItems, "o-buku")
  );
  const [selectedKeterangan, setSelectedKeterangan] =
    useState<VideoSignItem | null>(() =>
      refreshSlotSelection(null, keteranganItems, "k-di-sekolah")
    );

  // Always refresh selected items with latest objects from safeVocabularies (so real video_url replaces any initial placeholder!)
  useEffect(() => {
    setSelectedSubjek((prev) =>
      refreshSlotSelection(prev, subjekItems, "s-saya")
    );
    setSelectedPredikat((prev) =>
      refreshSlotSelection(prev, predikatItems, "p-belajar")
    );
    setSelectedObjek((prev) =>
      refreshSlotSelection(prev, objekItems, "o-buku")
    );
    setSelectedKeterangan((prev) =>
      refreshSlotSelection(prev, keteranganItems, "k-di-sekolah")
    );
  }, [vocabularies]);

  const [hasObjek, setHasObjek] = useState<boolean>(true);
  const [hasKeterangan, setHasKeterangan] = useState<boolean>(true);

  const [isPlayingSentence, setIsPlayingSentence] = useState<boolean>(false);
  const [activeWordIndex, setActiveWordIndex] = useState<number>(0);
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string>("sent-1");
  const [editingSlot, setEditingSlot] = useState<SPOKCategory | null>(null);

  const playbackSpeed = defaultSpeed || 1.0;

  // Build active sentence word list strictly from available non-null slots
  const activeWords: { slot: SPOKCategory; item: VideoSignItem }[] = [
    ...(selectedSubjek ? [{ slot: "S" as SPOKCategory, item: selectedSubjek }] : []),
    ...(selectedPredikat
      ? [{ slot: "P" as SPOKCategory, item: selectedPredikat }]
      : []),
    ...(hasObjek && selectedObjek
      ? [{ slot: "O" as SPOKCategory, item: selectedObjek }]
      : []),
    ...(hasKeterangan && selectedKeterangan
      ? [{ slot: "K" as SPOKCategory, item: selectedKeterangan }]
      : []),
  ];

  // Fallback if no SPOK category matched (e.g., single custom word)
  const fallbackWord = safeVocabularies[0] || PRESET_VIDEO_VOCABULARY[0];
  const currentPlayingWord =
    activeWords[activeWordIndex]?.item ||
    activeWords[0]?.item ||
    fallbackWord;

  // Filter preset sentences to those whose words exist in safeVocabularies
  const availablePresets = PRESET_SPOK_SENTENCES.filter((preset) => {
    const hasS = safeVocabularies.some((v) => v.id === preset.subjekId);
    const hasP = safeVocabularies.some((v) => v.id === preset.predikatId);
    return hasS && hasP;
  });

  const sequenceTimerRef = useRef<any>(null);
  const playerStageRef = useRef<HTMLDivElement | null>(null);

  // Preload all active SPOK sentence words so sequential playback & timeline clicks are instant
  useEffect(() => {
    activeWords.forEach((w) => {
      if (w?.item?.video_url) {
        preloadVideoAsset(w.item.video_url);
      }
    });
  }, [
    selectedSubjek?.video_url,
    selectedPredikat?.video_url,
    selectedObjek?.video_url,
    selectedKeterangan?.video_url,
    hasObjek,
    hasKeterangan,
  ]);

  useEffect(() => {
    if (!isPlayingSentence || activeWords.length === 0) {
      if (sequenceTimerRef.current) clearTimeout(sequenceTimerRef.current);
      return;
    }

    const currentItem = activeWords[activeWordIndex]?.item;
    const baseSeconds = currentItem?.video_url
      ? Math.max(currentItem.duration_seconds || 3.2, 3.2)
      : currentItem?.duration_seconds || 2.5;
    const duration = (baseSeconds * 1000) / playbackSpeed;

    sequenceTimerRef.current = setTimeout(() => {
      if (activeWordIndex < activeWords.length - 1) {
        setActiveWordIndex((prev) => prev + 1);
        triggerHaptic(20);
      } else if (isLooping) {
        setActiveWordIndex(0);
        triggerHaptic(20);
      } else {
        setIsPlayingSentence(false);
        playSuccessSound();
        try {
          confetti({
            particleCount: 40,
            spread: 60,
            origin: { y: 0.7 },
          });
        } catch {}

        try {
          const sentenceText = activeWords.map((w) => w.item.kata).join(" ");
          recordStudentActivity({
            targetWord: sentenceText || "KALIMAT SPOK",
            activityType: "video_spok",
            kategori: "Rangkaian Kalimat SPOK Video",
            skor: 92,
            status: "Sangat Bagus",
            bintang: 3,
            catatanDetail: `Murid menyelesaikan latihan peragaan video isyarat bersambung untuk kalimat: "${sentenceText}".`,
            audioDurationSeconds: Math.round(activeWords.length * 3),
          });
        } catch (e) {
          console.warn("Could not record spok sentence practice:", e);
        }
      }
    }, duration);

    return () => {
      if (sequenceTimerRef.current) clearTimeout(sequenceTimerRef.current);
    };
  }, [
    isPlayingSentence,
    activeWordIndex,
    activeWords.length,
    playbackSpeed,
    isLooping,
  ]);

  const centerPlayerStageIfNeeded = () => {
    const el = playerStageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleStartSentencePlayback = () => {
    triggerHaptic(30);
    playPopSound();
    setActiveWordIndex(0);
    setIsPlayingSentence(true);
    centerPlayerStageIfNeeded();
  };

  const handlePauseSentencePlayback = () => {
    triggerHaptic(20);
    setIsPlayingSentence(false);
  };

  const handleSelectWordInTimeline = (index: number) => {
    triggerHaptic(20);
    playPopSound();
    setActiveWordIndex(index);
    centerPlayerStageIfNeeded();
  };

  const handleApplyPreset = (preset: (typeof PRESET_SPOK_SENTENCES)[0]) => {
    triggerHaptic(30);
    playPopSound();
    setActivePresetId(preset.id);

    const s =
      safeVocabularies.find((v) => v.id === preset.subjekId) ||
      subjekItems[0] ||
      null;
    const p =
      safeVocabularies.find((v) => v.id === preset.predikatId) ||
      predikatItems[0] ||
      null;
    const o =
      safeVocabularies.find((v) => v.id === preset.objekId) ||
      objekItems[0] ||
      null;
    const k =
      safeVocabularies.find((v) => v.id === preset.keteranganId) ||
      keteranganItems[0] ||
      null;

    setSelectedSubjek(s);
    setSelectedPredikat(p);
    setSelectedObjek(o);
    setSelectedKeterangan(k);
    setHasObjek(Boolean(o));
    setHasKeterangan(Boolean(k));

    setActiveWordIndex(0);
    setIsPlayingSentence(false);
  };

  const handleSpeakSentence = () => {
    triggerHaptic(20);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const sentenceText = activeWords
        .filter((w) => Boolean(w?.item?.kata))
        .map((w) => w.item.kata)
        .join(" ");
      if (!sentenceText) return;
      const utterance = new SpeechSynthesisUtterance(
        sentenceText.toLowerCase()
      );
      utterance.lang = "id-ID";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  const fullSentenceString = activeWords
    .filter((w) => Boolean(w?.item?.kata))
    .map((w) => w.item.kata)
    .join(" ");
  const fullSyllableString = activeWords
    .filter((w) => Boolean(w?.item?.suku_kata))
    .map((w) => w.item.suku_kata)
    .join(" · ");

  return (
    <div className="w-full flex flex-col gap-5">
      {/* SECTION 1: TOP INTRO & PRESET SELECTOR */}
      <div className="w-full bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-blue-200 shadow-2xs flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="text-[11px] font-bold text-blue-700 mb-0.5">
              Tata Bahasa SIBI · Struktur Kalimat SPOK
            </div>
            <h2 className="text-base sm:text-xl font-black text-blue-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
              <span>Susun &amp; Putar Kalimat Video Berurutan</span>
            </h2>
            <p className="text-xs text-slate-600 font-medium">
              Gabungkan video kosa kata menjadi kalimat utuh dan putar berurutan kata demi kata.
            </p>
          </div>

          <button
            onClick={handleSpeakSentence}
            className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span>Suara Kalimat</span>
          </button>
        </div>

        {/* Quick Preset Buttons */}
        {availablePresets.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              <span>Contoh Kalimat SPOK Siap Putar:</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {availablePresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => handleApplyPreset(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
                    activePresetId === preset.id
                      ? "bg-blue-600 text-white border-blue-700 shadow-2xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                  }`}
                >
                  {preset.judul}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: 2-COLUMN MAIN STAGE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: SEQUENTIAL VIDEO PLAYER (Col 7) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div
            ref={playerStageRef}
            className="bg-slate-950 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-800 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 mb-3 text-white">
              <span className="text-xs font-bold text-emerald-400">
                Layar Pemutar Kalimat Video
              </span>
              {activeWords.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  Kata {Math.min(activeWordIndex + 1, activeWords.length)} / {activeWords.length}
                </span>
              )}
            </div>

            {currentPlayingWord && (
              <SibiVideoPlayer
                item={currentPlayingWord}
                autoPlay={true}
                defaultSpeed={defaultSpeed}
                defaultMirrored={defaultMirrored}
                onSettingsChange={onSettingsChange}
                onUploadCustomVideo={onUploadCustomVideo}
                onRecordCustomVideo={onRecordCustomVideo}
                onDeleteCustomVideo={onDeleteCustomVideo}
              />
            )}

            {/* SENTENCE PLAYBACK CONTROLS */}
            <div className="mt-3.5 bg-slate-900 rounded-2xl p-2.5 sm:p-3 border border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                {isPlayingSentence ? (
                  <button
                    onClick={handlePauseSentencePlayback}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Jeda Kalimat</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStartSentencePlayback}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Putar Kalimat Berurutan</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    triggerHaptic(20);
                    setActiveWordIndex(0);
                    setIsPlayingSentence(true);
                  }}
                  title="Ulangi dari kata pertama"
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all cursor-pointer active:scale-95"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => {
                  triggerHaptic(20);
                  setIsLooping((prev) => !prev);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  isLooping
                    ? "bg-blue-600 text-white border-blue-500"
                    : "bg-slate-800 text-slate-400 border-slate-700 hover:text-white"
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Ulangi Terus</span>
              </button>
            </div>

            {/* WORD-BY-WORD INTERACTIVE TIMELINE */}
            {activeWords.length > 0 && (
              <div className="mt-3.5 bg-slate-900 rounded-2xl p-3 border border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 block mb-2">
                  Garis Waktu Per Kata (Klik kata untuk memutar videonya):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {activeWords.map((w, idx) => {
                    if (!w || !w.item) return null;
                    const isActive = activeWordIndex === idx;
                    return (
                      <button
                        key={`${w.slot}-${w.item.id}`}
                        onClick={() => handleSelectWordInTimeline(idx)}
                        className={`p-2 rounded-xl text-left transition-all cursor-pointer border ${
                          isActive
                            ? "bg-slate-800 border-amber-400 ring-1 ring-amber-400/50"
                            : "bg-slate-950/60 border-slate-800 hover:border-slate-700 opacity-85"
                        }`}
                      >
                        <div className="text-[10px] font-bold text-amber-300 mb-0.5">
                          {w.slot} · {w.item.video_url ? "Video" : "Animasi"}
                        </div>
                        <div className="text-sm font-black text-white truncate">
                          {w.item.kata}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {w.item.suku_kata}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: SPOK INTERACTIVE SLOTS CONFIGURATION (Col 5) */}
        <div className="lg:col-span-5 flex flex-col gap-3.5">
          {/* Active Sentence Banner */}
          <div className="bg-blue-950 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-blue-800 shadow-sm">
            <div className="text-[11px] font-semibold text-amber-300 mb-1">
              Kalimat Terangkai
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-white tracking-tight leading-snug">
              &ldquo;{fullSentenceString || "Pilih Kosa Kata"}&rdquo;
            </h3>
            {fullSyllableString && (
              <p className="text-xs text-blue-200 mt-1 font-medium">
                Suku Kata: <span className="font-bold text-amber-200">{fullSyllableString}</span>
              </p>
            )}
          </div>

          {/* SPOK Slot Cards */}
          <div className="flex flex-col gap-2.5">
            {selectedSubjek && subjekItems.length > 0 && (
              <div className="bg-white rounded-2xl p-3.5 border border-blue-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm shrink-0">
                    S
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-blue-700">
                      Subjek (Pelaku)
                    </div>
                    <div className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {selectedSubjek.emoji && `${selectedSubjek.emoji} `}
                      {selectedSubjek.kata}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setEditingSlot("S")}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-blue-200 shrink-0"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            )}

            {selectedPredikat && predikatItems.length > 0 && (
              <div className="bg-white rounded-2xl p-3.5 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shrink-0">
                    P
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-emerald-700">
                      Predikat (Aktivitas)
                    </div>
                    <div className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {selectedPredikat.emoji && `${selectedPredikat.emoji} `}
                      {selectedPredikat.kata}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setEditingSlot("P")}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-emerald-200 shrink-0"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            )}

            {selectedObjek && objekItems.length > 0 && (
              <div className="bg-white rounded-2xl p-3.5 border border-amber-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm shrink-0">
                    O
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-amber-800">
                      Objek (Sasaran/Benda)
                    </div>
                    <div className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {hasObjek
                        ? `${selectedObjek.emoji ? `${selectedObjek.emoji} ` : ""}${selectedObjek.kata}`
                        : "Nonaktif"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setHasObjek((v) => !v)}
                    className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    {hasObjek ? "Sembunyikan" : "Pakai"}
                  </button>
                  {hasObjek && (
                    <button
                      onClick={() => setEditingSlot("O")}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-amber-200"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Ganti</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {selectedKeterangan && keteranganItems.length > 0 && (
              <div className="bg-white rounded-2xl p-3.5 border border-purple-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-sm shrink-0">
                    K
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-purple-700">
                      Keterangan (Waktu/Tempat)
                    </div>
                    <div className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {hasKeterangan
                        ? `${selectedKeterangan.emoji ? `${selectedKeterangan.emoji} ` : ""}${selectedKeterangan.kata}`
                        : "Nonaktif"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setHasKeterangan((v) => !v)}
                    className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    {hasKeterangan ? "Sembunyikan" : "Pakai"}
                  </button>
                  {hasKeterangan && (
                    <button
                      onClick={() => setEditingSlot("K")}
                      className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-purple-200"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Ganti</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="bg-blue-50/80 rounded-2xl p-3.5 border border-blue-200 text-xs text-blue-900">
            <h4 className="font-black mb-1 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Pola SPOK untuk Murid Tunarungu</span>
            </h4>
            <p className="leading-relaxed text-blue-800 font-medium">
              Struktur kalimat lengkap (Subjek · Predikat · Objek · Keterangan) selaras dengan kaidah Bahasa Indonesia dan langsung memutar koleksi video Anda.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: SELECT WORD FOR SLOT (S, P, O, K) - PORTAL CENTERED */}
      {editingSlot &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setEditingSlot(null)}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl border border-blue-300 max-w-xl w-full max-h-[85dvh] my-auto flex flex-col overflow-hidden shadow-2xl animate-scaleUp"
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div>
                  <div className="text-[11px] font-bold text-blue-700">
                    Pilih Video Kosa Kata
                  </div>
                  <h3 className="text-base font-black text-slate-900">
                    Slot{" "}
                    {editingSlot === "S"
                      ? "Subjek (Pelaku)"
                      : editingSlot === "P"
                      ? "Predikat (Aktivitas)"
                      : editingSlot === "O"
                      ? "Objek (Sasaran)"
                      : "Keterangan (Waktu/Tempat)"}
                  </h3>
                </div>
                <button
                  onClick={() => setEditingSlot(null)}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Tutup
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {safeVocabularies
                  .filter((v) => v && v.spok === editingSlot)
                  .map((item) => (
                    <button
                      key={item.id}
                      onMouseEnter={() => {
                        if (item.video_url) preloadVideoAsset(item.video_url);
                      }}
                      onTouchStart={() => {
                        if (item.video_url) preloadVideoAsset(item.video_url);
                      }}
                      onClick={() => {
                        triggerHaptic(20);
                        playPopSound();
                        if (item.video_url) preloadVideoAsset(item.video_url);
                        if (editingSlot === "S") setSelectedSubjek(item);
                        if (editingSlot === "P") setSelectedPredikat(item);
                        if (editingSlot === "O") setSelectedObjek(item);
                        if (editingSlot === "K") setSelectedKeterangan(item);
                        setEditingSlot(null);
                        setTimeout(centerPlayerStageIfNeeded, 80);
                      }}
                      className="p-3 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-left transition-all cursor-pointer flex flex-col gap-1 active:scale-98"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-black text-slate-900 flex items-center gap-1.5">
                          {item.emoji && <span>{item.emoji}</span>}
                          <span>{item.kata}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {item.video_url ? "Video Saya" : "Animasi"}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        {item.suku_kata}
                      </span>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        {item.deskripsi_isyarat}
                      </p>
                    </button>
                  ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
