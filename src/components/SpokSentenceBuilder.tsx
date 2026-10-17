import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sparkles,
  ChevronRight,
  Layers,
  ArrowRight,
  CheckCircle2,
  Repeat,
  Info,
  Edit2,
  Plus,
  BookOpen,
  Clock,
  Shuffle,
} from "lucide-react";
import { VideoSignItem, SPOKCategory } from "../types";
import { PRESET_SPOK_SENTENCES, PRESET_VIDEO_VOCABULARY } from "../utils/videoSignDatabase";
import { SibiVideoPlayer } from "./SibiVideoPlayer";
import { triggerHaptic, playPopSound, playSuccessSound } from "../utils/audioUtils";
import confetti from "canvas-confetti";

interface SpokSentenceBuilderProps {
  vocabularies: VideoSignItem[];
  onUploadCustomVideo: (item: VideoSignItem) => void;
  onRecordCustomVideo: (item: VideoSignItem) => void;
}

export const SpokSentenceBuilder: React.FC<SpokSentenceBuilderProps> = ({
  vocabularies,
  onUploadCustomVideo,
  onRecordCustomVideo,
}) => {
  // Safe vocabulary source: fall back to PRESET_VIDEO_VOCABULARY if empty or loading
  const safeVocabularies =
    vocabularies && vocabularies.length > 0 ? vocabularies : PRESET_VIDEO_VOCABULARY;

  // Vocabulary lookup by SPOK
  const subjekItems = safeVocabularies.filter((v) => v && v.spok === "S");
  const predikatItems = safeVocabularies.filter((v) => v && v.spok === "P");
  const objekItems = safeVocabularies.filter((v) => v && v.spok === "O");
  const keteranganItems = safeVocabularies.filter((v) => v && v.spok === "K");

  // Default active sentence slots: S - P - O - K
  const [selectedSubjek, setSelectedSubjek] = useState<VideoSignItem>(
    () => subjekItems[0] || PRESET_VIDEO_VOCABULARY[0]
  );
  const [selectedPredikat, setSelectedPredikat] = useState<VideoSignItem>(
    () => predikatItems[0] || PRESET_VIDEO_VOCABULARY[8]
  );
  const [selectedObjek, setSelectedObjek] = useState<VideoSignItem | null>(
    () => objekItems[0] || PRESET_VIDEO_VOCABULARY[16]
  );
  const [selectedKeterangan, setSelectedKeterangan] = useState<VideoSignItem | null>(
    () => keteranganItems[0] || PRESET_VIDEO_VOCABULARY[24]
  );

  // Sync state if initial was ever falsy or when vocabularies change
  useEffect(() => {
    setSelectedSubjek((prev) => prev || subjekItems[0] || PRESET_VIDEO_VOCABULARY[0]);
    setSelectedPredikat((prev) => prev || predikatItems[0] || PRESET_VIDEO_VOCABULARY[8]);
    setSelectedObjek((prev) => prev || objekItems[0] || PRESET_VIDEO_VOCABULARY[16]);
    setSelectedKeterangan((prev) => prev || keteranganItems[0] || PRESET_VIDEO_VOCABULARY[24]);
  }, [vocabularies]);

  // Slot active toggle (user can disable K if they want simple SPO or SP)
  const [hasObjek, setHasObjek] = useState<boolean>(true);
  const [hasKeterangan, setHasKeterangan] = useState<boolean>(true);

  // Sequential Playback State
  const [isPlayingSentence, setIsPlayingSentence] = useState<boolean>(false);
  const [activeWordIndex, setActiveWordIndex] = useState<number>(0);
  const [isLooping, setIsLooping] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [activePresetId, setActivePresetId] = useState<string>("sent-1");

  // Modal word selector state
  const [editingSlot, setEditingSlot] = useState<SPOKCategory | null>(null);

  // Active sentence words list (only include defined non-null items)
  const activeWords: { slot: SPOKCategory; item: VideoSignItem }[] = [
    ...(selectedSubjek ? [{ slot: "S" as SPOKCategory, item: selectedSubjek }] : []),
    ...(selectedPredikat ? [{ slot: "P" as SPOKCategory, item: selectedPredikat }] : []),
    ...(hasObjek && selectedObjek ? [{ slot: "O" as SPOKCategory, item: selectedObjek }] : []),
    ...(hasKeterangan && selectedKeterangan ? [{ slot: "K" as SPOKCategory, item: selectedKeterangan }] : []),
  ];

  // The item currently showing in the video player
  const currentPlayingWord =
    activeWords[activeWordIndex]?.item ||
    activeWords[0]?.item ||
    selectedSubjek ||
    PRESET_VIDEO_VOCABULARY[0];

  const sequenceTimerRef = useRef<any>(null);

  // Handle sequential playback timing
  useEffect(() => {
    if (!isPlayingSentence) {
      if (sequenceTimerRef.current) clearTimeout(sequenceTimerRef.current);
      return;
    }

    const currentItem = activeWords[activeWordIndex]?.item;
    // Word display duration adjusted by speed
    const baseDuration = (currentItem?.duration_seconds || 2.5) * 1000;
    const duration = baseDuration / playbackSpeed;

    sequenceTimerRef.current = setTimeout(() => {
      if (activeWordIndex < activeWords.length - 1) {
        // Advance to next word
        setActiveWordIndex((prev) => prev + 1);
        triggerHaptic(20);
      } else {
        // Sentence finished!
        if (isLooping) {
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
        }
      }
    }, duration);

    return () => {
      if (sequenceTimerRef.current) clearTimeout(sequenceTimerRef.current);
    };
  }, [isPlayingSentence, activeWordIndex, activeWords.length, playbackSpeed, isLooping]);

  const handleStartSentencePlayback = () => {
    triggerHaptic(30);
    playPopSound();
    setActiveWordIndex(0);
    setIsPlayingSentence(true);
  };

  const handlePauseSentencePlayback = () => {
    triggerHaptic(20);
    setIsPlayingSentence(false);
  };

  const handleSelectWordInTimeline = (index: number) => {
    triggerHaptic(20);
    playPopSound();
    setActiveWordIndex(index);
    // Don't force pause, let user stay or resume from here
  };

  const handleApplyPreset = (preset: (typeof PRESET_SPOK_SENTENCES)[0]) => {
    triggerHaptic(30);
    playPopSound();
    setActivePresetId(preset.id);

    const s = safeVocabularies.find((v) => v.id === preset.subjekId) || subjekItems[0] || PRESET_VIDEO_VOCABULARY[0];
    const p = safeVocabularies.find((v) => v.id === preset.predikatId) || predikatItems[0] || PRESET_VIDEO_VOCABULARY[8];
    const o = safeVocabularies.find((v) => v.id === preset.objekId) || objekItems[0] || PRESET_VIDEO_VOCABULARY[16];
    const k = safeVocabularies.find((v) => v.id === preset.keteranganId) || keteranganItems[0] || PRESET_VIDEO_VOCABULARY[24];

    if (s) setSelectedSubjek(s);
    if (p) setSelectedPredikat(p);
    if (o) setSelectedObjek(o);
    if (k) setSelectedKeterangan(k);
    setHasObjek(true);
    setHasKeterangan(true);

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
      const utterance = new SpeechSynthesisUtterance(sentenceText.toLowerCase());
      utterance.lang = "id-ID";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Build full sentence text safely
  const fullSentenceString = activeWords
    .filter((w) => Boolean(w?.item?.kata))
    .map((w) => w.item.kata)
    .join(" ");
  const fullSyllableString = activeWords
    .filter((w) => Boolean(w?.item?.suku_kata))
    .map((w) => w.item.suku_kata)
    .join(" • ");

  return (
    <div className="w-full flex flex-col gap-6">
      {/* SECTION 1: TOP INTRO & PRESET SELECTOR */}
      <div className="w-full bg-white rounded-3xl p-4 sm:p-5 border-2 border-blue-200 shadow-sm flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 inline-block mb-1">
              Tata Bahasa SIBI • Struktur SPOK
            </span>
            <h2 className="text-lg sm:text-xl font-black text-blue-950 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-500 fill-yellow-400" />
              Susun & Putar Kalimat Isyarat Berurutan
            </h2>
            <p className="text-xs text-slate-600 font-medium">
              Gabungkan kosa kata menjadi kalimat utuh. Video isyarat akan diputar kata demi kata secara berurutan agar murid paham pola kalimat bahasa Indonesia.
            </p>
          </div>

          <button
            onClick={handleSpeakSentence}
            className="px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-xs flex-shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span>Suara Kalimat</span>
          </button>
        </div>

        {/* Quick Preset Buttons */}
        <div className="mt-1 pt-3 border-t border-slate-100 flex flex-col gap-2">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            Pilih Contoh Kalimat SPOK:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_SPOK_SENTENCES.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handleApplyPreset(preset)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 border ${
                  activePresetId === preset.id
                    ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                    : "bg-slate-100 hover:bg-white text-slate-700 border-slate-200"
                }`}
              >
                <span>{preset.judul}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2: 2-COLUMN MAIN STAGE (LEFT: VIDEO PLAYER, RIGHT: SPOK SLOTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: THE CINEMA SEQUENTIAL VIDEO PLAYER (Col 7) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-slate-950 rounded-3xl p-4 sm:p-5 border-2 border-slate-800 shadow-2xl">
            {/* Top Bar above Cinema */}
            <div className="flex items-center justify-between gap-2 mb-3 text-white">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-black tracking-wider uppercase text-emerald-400">
                  Layar Pemutar Video Kalimat
                </span>
              </div>
              <div className="text-xs font-bold text-slate-400">
                Kata ke-{activeWordIndex + 1} dari {activeWords.length}
              </div>
            </div>

            {/* Video Player Component */}
            {currentPlayingWord && (
              <SibiVideoPlayer
                item={currentPlayingWord}
                autoPlay={isPlayingSentence}
                onUploadCustomVideo={onUploadCustomVideo}
                onRecordCustomVideo={onRecordCustomVideo}
              />
            )}

            {/* SENTENCE PLAYBACK CONTROLS */}
            <div className="mt-4 bg-slate-900 rounded-2xl p-3 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              {/* Play / Pause entire sentence */}
              <div className="flex items-center gap-2">
                {isPlayingSentence ? (
                  <button
                    onClick={handlePauseSentencePlayback}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-md"
                  >
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Jeda Kalimat</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStartSentencePlayback}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-md"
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
                  className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all cursor-pointer active:scale-95"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Loop toggle */}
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
            <div className="mt-4 bg-slate-900 rounded-2xl p-3 border border-slate-800">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                Garis Waktu Per Kata (Klik untuk melihat video isyarat kata tertentu):
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeWords.map((w, idx) => {
                  if (!w || !w.item) return null;
                  const isActive = activeWordIndex === idx;
                  const tagColor =
                    w.slot === "S"
                      ? "bg-blue-600"
                      : w.slot === "P"
                      ? "bg-emerald-600"
                      : w.slot === "O"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-purple-600";

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectWordInTimeline(idx)}
                      className={`p-2 rounded-xl text-left transition-all cursor-pointer border relative ${
                        isActive
                          ? "bg-slate-800 border-yellow-400 ring-2 ring-yellow-400/50 shadow-md scale-102"
                          : "bg-slate-950/60 border-slate-800 hover:border-slate-700 opacity-80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.2 rounded-md text-white ${tagColor}`}
                        >
                          {w.slot}
                        </span>
                        {isActive && (
                          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
                        )}
                      </div>
                      <div className="text-sm font-black text-white truncate">
                        {w.item?.kata || ""}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {w.item?.suku_kata || ""}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SPOK INTERACTIVE SLOTS CONFIGURATION (Col 5) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Active Sentence Banner */}
          <div className="bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-3xl p-5 border-2 border-blue-800 shadow-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-yellow-300 bg-yellow-950/60 px-2.5 py-0.5 rounded-md border border-yellow-700/50 inline-block mb-1.5">
              Kalimat Terangkai:
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
              "{fullSentenceString}"
            </h3>
            <p className="text-xs text-blue-200 mt-1 font-medium">
              Ejaan Suku Kata: <span className="font-bold text-yellow-200">{fullSyllableString}</span>
            </p>
          </div>

          {/* SPOK Slot Cards */}
          <div className="flex flex-col gap-3">
            
            {/* 1. SLOT SUBJEK (S) */}
            {selectedSubjek && (
              <div className="bg-white rounded-2xl p-4 border-2 border-blue-200 shadow-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-base shadow-xs flex-shrink-0">
                    S
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                      Subjek (Pelaku)
                    </div>
                    <div className="text-base font-black text-slate-900 flex items-center gap-1">
                      {selectedSubjek.emoji && <span>{selectedSubjek.emoji}</span>}
                      {selectedSubjek.kata}
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      {selectedSubjek.suku_kata} • {selectedSubjek.deskripsi_isyarat?.slice(0, 36)}...
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setEditingSlot("S")}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-blue-200"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            )}

            {/* 2. SLOT PREDIKAT (P) */}
            {selectedPredikat && (
              <div className="bg-white rounded-2xl p-4 border-2 border-emerald-200 shadow-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-xs flex-shrink-0">
                    P
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                      Predikat (Kata Kerja/Aktivitas)
                    </div>
                    <div className="text-base font-black text-slate-900 flex items-center gap-1">
                      {selectedPredikat.emoji && <span>{selectedPredikat.emoji}</span>}
                      {selectedPredikat.kata}
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      {selectedPredikat.suku_kata} • {selectedPredikat.deskripsi_isyarat?.slice(0, 36)}...
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setEditingSlot("P")}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-emerald-200"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            )}

            {/* 3. SLOT OBJEK (O) */}
            {selectedObjek && (
              <div className="bg-white rounded-2xl p-4 border-2 border-amber-200 shadow-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-base shadow-xs flex-shrink-0">
                    O
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                      Objek (Sasaran/Benda)
                    </div>
                    <div className="text-base font-black text-slate-900 flex items-center gap-1">
                      {selectedObjek.emoji && <span>{selectedObjek.emoji}</span>}
                      {selectedObjek.kata}
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      {selectedObjek.suku_kata} • {selectedObjek.deskripsi_isyarat?.slice(0, 36)}...
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setEditingSlot("O")}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-amber-200"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            )}

            {/* 4. SLOT KETERANGAN (K) */}
            {selectedKeterangan && (
              <div className="bg-white rounded-2xl p-4 border-2 border-purple-200 shadow-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-base shadow-xs flex-shrink-0">
                    K
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">
                      Keterangan (Waktu/Tempat)
                    </div>
                    <div className="text-base font-black text-slate-900 flex items-center gap-1">
                      {selectedKeterangan.emoji && <span>{selectedKeterangan.emoji}</span>}
                      {selectedKeterangan.kata}
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      {selectedKeterangan.suku_kata} • {selectedKeterangan.deskripsi_isyarat?.slice(0, 36)}...
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setEditingSlot("K")}
                  className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer active:scale-95 border border-purple-200"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            )}
          </div>

          {/* Educational Note */}
          <div className="bg-blue-50/80 rounded-2xl p-4 border border-blue-200 text-xs text-blue-900">
            <h4 className="font-black mb-1 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-600" />
              Pola SPOK untuk Murid Tunarungu:
            </h4>
            <p className="leading-relaxed text-blue-800 font-medium">
              Bahasa isyarat SIBI mengajarkan struktur kalimat lengkap (Subjek - Predikat - Objek - Keterangan) yang selaras dengan kaidah tata bahasa tulis Bahasa Indonesia, membantu murid dalam menyusun karangan dan membaca buku secara runtut.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: SELECT WORD FOR SLOT (S, P, O, K) */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-blue-300 max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-scaleUp">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-[10px] font-black uppercase text-blue-600">
                  Pilih Kosa Kata Kategori:
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Slot {editingSlot === "S" ? "Subjek (Pelaku)" : editingSlot === "P" ? "Predikat (Aktivitas)" : editingSlot === "O" ? "Objek (Sasaran)" : "Keterangan (Waktu/Tempat)"}
                </h3>
              </div>
              <button
                onClick={() => setEditingSlot(null)}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {/* Word List Grid */}
            <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {safeVocabularies
                .filter((v) => v && v.spok === editingSlot)
                .map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      triggerHaptic(20);
                      playPopSound();
                      if (editingSlot === "S") setSelectedSubjek(item);
                      if (editingSlot === "P") setSelectedPredikat(item);
                      if (editingSlot === "O") setSelectedObjek(item);
                      if (editingSlot === "K") setSelectedKeterangan(item);
                      setEditingSlot(null);
                    }}
                    className="p-3 rounded-2xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-left transition-all cursor-pointer flex flex-col gap-1 active:scale-98"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base font-black text-slate-900 flex items-center gap-1.5">
                        {item.emoji && <span>{item.emoji}</span>}
                        {item.kata}
                      </span>
                      {item.is_custom && (
                        <span className="text-[9px] bg-yellow-400 text-slate-950 font-black px-1.5 py-0.2 rounded-md">
                          Video Guru
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      {item.suku_kata}
                    </span>
                    <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                      {item.deskripsi_isyarat}
                    </p>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
