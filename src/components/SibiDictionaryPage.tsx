import React, { useState, useRef, useEffect } from "react";
import {
  Hand,
  Volume2,
  Search,
  Sparkles,
  Camera,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Check,
  Upload,
  ArrowRight,
  Smile,
  Mic,
  Eye,
  BookOpen,
} from "lucide-react";
import { ALPHABET_GUIDES } from "../data/alphabetData";
import { SignHandSvg } from "./SignHandSvg";
import { MouthShapeSvg } from "./MouthShapeSvg";
import { LiveSignCaptureModal } from "./LiveSignCaptureModal";
import { speakWordIndonesian, playPopSound, triggerHaptic } from "../utils/audioUtils";
import { LetterGuide, IdentifiedObject } from "../types";
import {
  getCustomSignForLetter,
  setCustomSignForLetter,
  removeCustomSignForLetter,
  getCustomSignDatabase,
} from "../utils/customSignDatabase";

interface SibiDictionaryPageProps {
  onPracticeWord?: (word: IdentifiedObject) => void;
  onPracticeSignWithCamera?: (letter: string) => void;
}

export const SibiDictionaryPage: React.FC<SibiDictionaryPageProps> = ({
  onPracticeWord,
  onPracticeSignWithCamera,
}) => {
  const allLetterKeys = Object.keys(ALPHABET_GUIDES);
  const [selectedLetterKey, setSelectedLetterKey] = useState<string>("A");
  const [filterType, setFilterType] = useState<"semua" | "vokal" | "konsonan" | "kustom">("semua");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isAnimated, setIsAnimated] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [customSignVersion, setCustomSignVersion] = useState<number>(0);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isLiveCaptureOpen, setIsLiveCaptureOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setCustomSignVersion((v) => v + 1);
    };
    window.addEventListener("sibi_sign_updated", handleUpdate);
    return () => window.removeEventListener("sibi_sign_updated", handleUpdate);
  }, []);

  const customDb = getCustomSignDatabase();

  const filteredLetters = allLetterKeys.filter((char) => {
    const guide = ALPHABET_GUIDES[char];
    if (filterType === "vokal" && guide.type !== "vokal") return false;
    if (filterType === "konsonan" && guide.type !== "konsonan") return false;
    if (filterType === "kustom" && !customDb[char]) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchLetter = char.toLowerCase() === q;
      const matchName = guide.name.toLowerCase().includes(q);
      const matchExample = guide.example_word.toLowerCase().includes(q);
      if (!matchLetter && !matchName && !matchExample) return false;
    }
    return true;
  });

  const selectedGuide: LetterGuide = ALPHABET_GUIDES[selectedLetterKey] || ALPHABET_GUIDES["A"];
  const currentCustomImage = getCustomSignForLetter(selectedLetterKey);

  const handlePickLetter = (char: string) => {
    triggerHaptic(30);
    playPopSound();
    setSelectedLetterKey(char);
    speakWordIndonesian(char);

    const showcase = document.getElementById("sibi-letter-spotlight");
    if (showcase) {
      showcase.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOpenLiveCaptureForLetter = (char: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    triggerHaptic(35);
    playPopSound();
    setSelectedLetterKey(char);
    setIsLiveCaptureOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const targetLetter = selectedLetterKey;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 440;
        let w = img.width || 440;
        let h = img.height || 440;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        const finalDataUrl = ctx
          ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL("image/jpeg", 0.88))
          : result;
        setCustomSignForLetter(targetLetter, finalDataUrl);
        setSaveFeedback(`Foto isyarat untuk huruf "${targetLetter}" berhasil disimpan ke database!`);
        setTimeout(() => setSaveFeedback(null), 3500);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleResetToDefault = () => {
    removeCustomSignForLetter(selectedLetterKey);
    triggerHaptic(40);
    playPopSound();
    setSaveFeedback(`Huruf "${selectedLetterKey}" dikembalikan ke isyarat standar SIBI.`);
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handlePracticeExample = () => {
    if (!onPracticeWord) return;
    triggerHaptic(40);
    playPopSound();
    onPracticeWord({
      nama: selectedGuide.example_word,
      suku_kata: selectedGuide.example_word.split("").join(" - "),
      ejaan: selectedGuide.example_word.split("").join(" - "),
      kategori: "Kamus SIBI",
      deskripsi_singkat: `Kata contoh untuk huruf isyarat ${selectedGuide.letter}`,
      panduan_bibir_ringkas: selectedGuide.lip_guide,
    });
  };

  return (
    <div className="w-full flex flex-col gap-6 animate-fadeIn pb-12">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      {/* TOP HERO HEADER BANNER */}
      <div className="w-full bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-md border-2 border-yellow-300 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-11 h-11 sm:w-14 sm:h-14 bg-yellow-400 text-slate-950 rounded-2xl flex items-center justify-center shadow-md flex-shrink-0">
            <Hand className="w-6 h-6 sm:w-8 sm:h-8 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-2xl md:text-3xl font-black tracking-tight leading-tight">
              Kamus Abjad Isyarat SIBI (A - Z)
            </h2>
            <p className="text-xs sm:text-sm text-blue-200 mt-0.5 max-w-xl font-medium">
              Panduan isyarat jari tangan, gerakan bibir, dan getaran suara untuk setiap abjad Indonesia.
            </p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsAnimated(!isAnimated)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 border transition-all cursor-pointer ${
              isAnimated
                ? "bg-emerald-500 hover:bg-emerald-600 border-emerald-400 text-white"
                : "bg-white/10 hover:bg-white/20 border-white/20 text-white"
            }`}
            title="Nyalakan atau matikan animasi gerakan jari"
          >
            {isAnimated ? <Play className="w-3.5 h-3.5 fill-white" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isAnimated ? "Animasi Aktif" : "Animasi Diam"}</span>
          </button>
        </div>
      </div>

      {saveFeedback && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. SPOTLIGHT CARD (TAMPILAN HURUF DIPILIH - FIT MOBILE & DESKTOP)        */}
      {/* ========================================================================= */}
      <div
        id="sibi-letter-spotlight"
        className="w-full bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-blue-200 shadow-sm flex flex-col gap-4 sm:gap-6"
      >
        {/* Header Spotlight */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-100 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-13 h-13 sm:w-18 sm:h-18 bg-gradient-to-br from-blue-700 via-indigo-800 to-blue-950 text-white rounded-2xl sm:rounded-3xl flex items-center justify-center text-3xl sm:text-4xl font-black font-mono shadow-sm border-2 border-yellow-300 shrink-0">
              {selectedGuide.letter}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-2xl font-black text-blue-950">
                  {selectedGuide.name}
                </h3>
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                    selectedGuide.type === "vokal"
                      ? "bg-amber-100 text-amber-800 border-amber-300"
                      : "bg-blue-100 text-blue-800 border-blue-300"
                  }`}
                >
                  {selectedGuide.type === "vokal" ? "Huruf Vokal" : "Konsonan"}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-blue-700 mt-0.5 flex items-center gap-1.5">
                <span>Contoh:</span>
                <span className="underline decoration-yellow-400 font-black text-blue-950 text-sm sm:text-base">
                  {selectedGuide.example_word}
                </span>
              </p>
            </div>
          </div>

          {/* Audio & Action Buttons (2-col grid on mobile, inline wrap on sm+) */}
          <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:flex-wrap">
            <button
              onClick={() => {
                triggerHaptic(40);
                playPopSound();
                speakWordIndonesian(selectedGuide.letter);
              }}
              className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-2xl border-2 border-blue-200 shadow-sm flex items-center gap-2 text-xs font-black cursor-pointer active:scale-95 transition-all"
            >
              <Volume2 className="w-4 h-4 text-blue-700" />
              <span>Bunyi Huruf "{selectedGuide.letter}"</span>
            </button>

            <button
              onClick={() => {
                triggerHaptic(40);
                playPopSound();
                speakWordIndonesian(selectedGuide.example_word);
              }}
              className="px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-2xl font-black shadow-sm flex items-center gap-2 text-xs cursor-pointer active:scale-95 transition-all"
            >
              <Volume2 className="w-4 h-4 text-slate-950" />
              <span>Lafalkan "{selectedGuide.example_word}"</span>
            </button>

            {onPracticeSignWithCamera && (
              <button
                onClick={() => {
                  triggerHaptic(40);
                  playPopSound();
                  onPracticeSignWithCamera(selectedGuide.letter);
                }}
                className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl font-black shadow-md flex items-center gap-2 text-xs cursor-pointer active:scale-95 transition-all"
                title="Buka halaman Tebak Bebas Isyarat AI dengan kamera"
              >
                <Hand className="w-4 h-4 text-yellow-300" />
                <span>Tebak Bebas Isyarat AI</span>
              </button>
            )}

            {onPracticeWord && (
              <button
                onClick={handlePracticeExample}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black shadow-sm flex items-center gap-2 text-xs cursor-pointer active:scale-95 transition-all"
                title="Buka studio latihan artikulasi untuk kata ini"
              >
                <Mic className="w-4 h-4 text-yellow-300" />
                <span>Latih Kata Ini</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 2-COLUMN BIG SHOWCASE: Hand Sign (Left) + Detailed Guides (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          {/* LEFT: SIBI HAND SIGN DISPLAY (Proportional on Mobile, Large on Desktop) */}
          <div className="lg:col-span-6 bg-gradient-to-b from-amber-50/80 via-white to-blue-50/60 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border-2 border-yellow-300 shadow-inner flex flex-col items-center justify-between relative overflow-hidden">
            {/* Top Toolbar in Visual Card */}
            <div className="w-full flex items-center justify-between mb-2 z-10 gap-2">
              <span className="text-[11px] sm:text-xs font-black text-amber-950 flex items-center gap-1.5">
                <Hand className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                <span>Bentuk Jari SIBI</span>
              </span>

              {/* Zoom Buttons */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                  className="p-1 text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-all"
                  title="Perkecil"
                >
                  <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <span className="text-[10px] font-black text-slate-700 px-1 font-mono tabular-nums">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(1.6, z + 0.2))}
                  className="p-1 text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-all"
                  title="Perbesar"
                >
                  <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>

            {/* HAND SIGN CANVAS */}
            <div className="w-full flex-1 flex items-center justify-center py-2 sm:py-4 min-h-[195px] sm:min-h-[320px] relative">
              <div
                style={{ transform: `scale(${zoomLevel})` }}
                className="transition-transform duration-200 ease-out flex items-center justify-center"
              >
                {currentCustomImage ? (
                  <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border-3 border-yellow-400 shadow-lg bg-white max-w-[240px] sm:max-w-[360px]">
                    <img
                      src={currentCustomImage}
                      alt={`Foto Isyarat Huruf ${selectedGuide.letter}`}
                      className="w-48 h-48 sm:w-80 sm:h-80 object-cover"
                    />
                  </div>
                ) : (
                  <div className="relative p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-white border-2 sm:border-4 border-amber-300 shadow-md flex items-center justify-center">
                    <SignHandSvg
                      letter={selectedGuide.letter}
                      className="w-44 h-44 sm:w-76 sm:h-76 md:w-84 md:h-84"
                      highlight
                      animate={isAnimated}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions: Custom Camera / Upload / Reset */}
            <div className="w-full pt-4 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2 z-10">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleOpenLiveCaptureForLetter(selectedGuide.letter)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-95"
                >
                  <Camera className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Foto Live Huruf {selectedGuide.letter}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold border border-slate-300 flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-600" />
                  <span>Unggah Foto {selectedGuide.letter}</span>
                </button>
              </div>

              {currentCustomImage && (
                <button
                  onClick={handleResetToDefault}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke SIBI Asli</span>
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: PEDAGOGICAL GUIDES & LIP ARTICULATION (Col 6) */}
          <div className="lg:col-span-6 flex flex-col gap-4 justify-between">
            
            {/* Step-by-Step Finger Placement Card */}
            <div className="bg-white rounded-3xl p-5 border-2 border-blue-200 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
                <span className="text-xs font-black uppercase text-blue-950 flex items-center gap-1.5 tracking-wider">
                  <Hand className="w-4 h-4 text-blue-600" />
                  Langkah Gerakan Jari Tangan SIBI:
                </span>
                <span className="text-[10px] font-black bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full">
                  SIBI Standar
                </span>
              </div>

              <div className="p-4 bg-amber-50/80 rounded-2xl border-2 border-amber-200">
                <p className="text-sm sm:text-base font-extrabold text-amber-950 leading-relaxed">
                  {selectedGuide.hand_sign_description}
                </p>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-700">💡 Tips untuk Murid:</p>
                <p>
                  Posisikan telapak tangan setinggi dada menghadap ke depan lawan bicara agar bentuk jari terlihat jelas dan tegas.
                </p>
              </div>
            </div>

            {/* Lip Articulation & Mouth Shape Card */}
            <div className="bg-white rounded-3xl p-5 border-2 border-blue-200 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
                <span className="text-xs font-black uppercase text-blue-950 flex items-center gap-1.5 tracking-wider">
                  <Smile className="w-4 h-4 text-emerald-600" />
                  Bentuk Bibir & Artikulasi Mulut:
                </span>
                <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full">
                  Fonem: /{selectedGuide.letter.toLowerCase()}/
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 bg-gradient-to-b from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-2xl flex items-center justify-center p-2 flex-shrink-0 shadow-inner">
                  <MouthShapeSvg
                    shapeType={selectedGuide.lip_shape_type}
                    title={selectedGuide.lip_shape_name}
                    className="w-20 h-20 sm:w-24 sm:h-24"
                  />
                </div>

                <div className="flex-1 text-left">
                  <h4 className="text-sm sm:text-base font-black text-blue-950 leading-tight">
                    {selectedGuide.lip_shape_name}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1.5 leading-relaxed font-medium">
                    {selectedGuide.lip_guide}
                  </p>
                </div>
              </div>
            </div>

            {/* Tactile Neck Vibration Card */}
            <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-4 sm:p-5 flex items-start gap-3 text-xs sm:text-sm text-amber-950 shadow-sm">
              <div className="w-10 h-10 bg-amber-200 text-amber-900 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
                <Hand className="w-5 h-5" />
              </div>
              <div>
                <strong className="block text-sm font-black text-amber-900">
                  Sensasi Getaran Laring (Leher):
                </strong>
                <p className="text-xs sm:text-sm text-amber-800 leading-relaxed mt-1">
                  {selectedGuide.tactile_tip}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. DAFTAR LENGKAP ABJAD ISYARAT SIBI (A - Z) BERUKURAN BESAR */}
      {/* ========================================================================= */}
      <div className="w-full bg-white rounded-3xl p-5 sm:p-7 border-2 border-blue-200 shadow-md flex flex-col gap-5">
        
        {/* Title, Search Bar & Category Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-blue-100 pb-4">
          <div>
            <span className="text-[11px] font-black text-blue-600 uppercase tracking-wider bg-blue-100 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-700" />
              Eksplorasi Lengkap 26 Huruf
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-blue-950 mt-1">
              Pilih Huruf Isyarat (A - Z)
            </h3>
            <p className="text-xs text-slate-600">
              Klik kartu huruf mana saja untuk melihat panduan besar di atas.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari huruf atau contoh kata..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border-2 border-slate-200 focus:border-blue-500 rounded-2xl text-xs sm:text-sm font-bold text-slate-900 outline-none transition-all shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Filter Chips Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setFilterType("semua")}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              filterType === "semua"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            Semua (26 Huruf)
          </button>
          <button
            onClick={() => setFilterType("vokal")}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              filterType === "vokal"
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            Vokal (A, I, U, E, O)
          </button>
          <button
            onClick={() => setFilterType("konsonan")}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              filterType === "konsonan"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            Konsonan (21 Huruf)
          </button>
          <button
            onClick={() => setFilterType("kustom")}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              filterType === "kustom"
                ? "bg-purple-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Foto Kamera Tersimpan</span>
          </button>
        </div>

        {/* THE RESPONSIVE BIG CARDS GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
          {filteredLetters.map((char) => {
            const guide = ALPHABET_GUIDES[char];
            const isSelected = char === selectedLetterKey;
            const isVowel = guide.type === "vokal";
            const hasCustom = Boolean(customDb[char]);

            return (
              <div
                key={char}
                onClick={() => handlePickLetter(char)}
                className={`relative rounded-3xl p-3 sm:p-4 transition-all duration-200 cursor-pointer flex flex-col items-center justify-between border-3 text-center group ${
                  isSelected
                    ? "bg-gradient-to-b from-yellow-50 to-amber-100 border-yellow-400 ring-4 ring-blue-500 scale-105 shadow-lg"
                    : "bg-white hover:bg-blue-50/60 border-slate-200 hover:border-blue-300 shadow-sm hover:scale-[1.02]"
                }`}
              >
                {/* Badge Header inside Card */}
                <div className="w-full flex items-center justify-between mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-black text-lg ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-sm"
                        : isVowel
                        ? "bg-amber-100 text-amber-900 border border-amber-300"
                        : "bg-slate-100 text-slate-900 border border-slate-300"
                    }`}
                  >
                    {char}
                  </div>

                  <span
                    className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                      isVowel
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {isVowel ? "Vokal" : "Konsonan"}
                  </span>
                </div>

                {/* BIG SIGN PREVIEW IN CARD */}
                <div className="my-1 w-full flex items-center justify-center min-h-[110px] sm:min-h-[120px]">
                  <SignHandSvg
                    letter={char}
                    className="w-24 h-24 sm:w-28 sm:h-28"
                    highlight={isSelected}
                    animate={false}
                  />
                </div>

                {/* Example word, Quick Live Photo & Pronounce actions */}
                <div className="w-full mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-slate-600 truncate">
                    {guide.example_word}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleOpenLiveCaptureForLetter(char, e)}
                      className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-all cursor-pointer"
                      title={`Foto / Ubah isyarat huruf ${char}`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHaptic(30);
                        playPopSound();
                        speakWordIndonesian(char);
                      }}
                      className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition-all cursor-pointer"
                      title={`Dengarkan huruf ${char}`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {hasCustom && (
                  <div className="absolute -top-1.5 -right-1.5 bg-blue-600 text-white p-1 rounded-full shadow-md">
                    <Camera className="w-3 h-3" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredLetters.length === 0 && (
          <div className="p-8 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-300">
            <p className="text-sm font-bold text-slate-600">
              Tidak ada huruf yang cocok dengan pencarian "{searchQuery}".
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setFilterType("semua");
              }}
              className="mt-3 px-4 py-2 bg-blue-600 text-white text-xs font-black rounded-xl cursor-pointer"
            >
              Reset Pencarian
            </button>
          </div>
        )}
      </div>

      {/* Live Sign Capture Modal (Rendered centered via Portal with exact selected letter) */}
      <LiveSignCaptureModal
        letter={selectedLetterKey}
        isOpen={isLiveCaptureOpen}
        onClose={() => setIsLiveCaptureOpen(false)}
        onLetterChange={(nextChar) => setSelectedLetterKey(nextChar)}
        onSaved={(savedChar) => {
          setSelectedLetterKey(savedChar);
          setSaveFeedback(`Foto isyarat huruf "${savedChar}" berhasil diperbarui di database!`);
          setTimeout(() => setSaveFeedback(null), 3500);
        }}
      />
    </div>
  );
};
