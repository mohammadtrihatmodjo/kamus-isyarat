import React, { useState } from "react";
import {
  Volume2,
  Mic,
  Hand,
  Sparkles,
  Smile,
  Info,
  BookmarkPlus,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
  Image as ImageIcon,
  Check,
  Eye,
  Camera,
} from "lucide-react";
import { IdentifiedObject } from "../types";
import { ALPHABET_GUIDES, SAMPLE_OBJECTS } from "../data/alphabetData";
import { SignHandSvg } from "./SignHandSvg";
import { MouthShapeSvg } from "./MouthShapeSvg";
import { speakWordIndonesian, playPopSound, triggerHaptic } from "../utils/audioUtils";

interface ObjectCardDisplayProps {
  objectData: IdentifiedObject;
  onOpenSpeechPractice: () => void;
  onOpenDictionary?: () => void;
  onSaveToHistory?: () => void;
  isSaved?: boolean;
}

export const ObjectCardDisplay: React.FC<ObjectCardDisplayProps> = ({
  objectData,
  onOpenSpeechPractice,
  onOpenDictionary,
  onSaveToHistory,
  isSaved = false,
}) => {
  const letters = objectData.nama.toUpperCase().split("").filter((c) => /[A-Z]/.test(c));
  const [selectedLetterIndex, setSelectedLetterIndex] = useState<number>(0);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [imageError, setImageError] = useState<boolean>(false);

  const currentLetter = letters[selectedLetterIndex] || letters[0] || "A";
  const letterGuide = ALPHABET_GUIDES[currentLetter] || ALPHABET_GUIDES["A"];

  // Find sample emoji if available
  const sampleMatch = SAMPLE_OBJECTS.find(
    (s) => s.nama.toUpperCase() === objectData.nama.trim().toUpperCase()
  );
  const objectEmoji = sampleMatch?.emoji || "📦";

  // Syllable parts
  const syllableParts = objectData.suku_kata
    ? objectData.suku_kata.split("-").map((s) => s.trim()).filter(Boolean)
    : [objectData.nama];

  const handlePlayVoice = () => {
    triggerHaptic(40);
    playPopSound();
    setIsSpeaking(true);
    speakWordIndonesian(objectData.nama, () => setIsSpeaking(true), () => setIsSpeaking(false));
  };

  const handleSelectLetter = (index: number) => {
    triggerHaptic(30);
    playPopSound();
    setSelectedLetterIndex(index);
    const char = letters[index];
    speakWordIndonesian(char);
  };

  const handleOpenLightbox = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    triggerHaptic(30);
    playPopSound();
    setZoomScale(1);
    setIsLightboxOpen(true);
  };

  return (
    <div className="w-full bg-white rounded-3xl p-4 sm:p-6 border-2 border-blue-200 shadow-sm transition-all flex flex-col gap-4 sm:gap-5">
      {/* 1. TOP HEADER: Category Pill & Save Action */}
      <div className="flex items-center justify-between gap-2 border-b border-blue-100 pb-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-800 font-black text-xs rounded-full uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          {objectData.kategori || "Benda Sekitar"}
        </span>

        {onSaveToHistory && (
          <button
            onClick={onSaveToHistory}
            className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              isSaved
                ? "bg-green-100 text-green-800 border border-green-300 font-black"
                : "bg-slate-50 hover:bg-blue-50 text-slate-700 border border-slate-200"
            }`}
          >
            {isSaved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            {isSaved ? "Tersimpan di Database" : "Simpan Kata"}
          </button>
        )}
      </div>

      {/* 2. PROMINENT LARGE OBJECT VISUAL (DI ATAS EJAAN KATA AGAR ANAK JELAS & TIDAK BINGUNG) */}
      <div className="w-full flex flex-col gap-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-black text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-blue-600" />
            BENDA YANG SEDANG DIPELAJARI:
          </span>
          <span className="text-[11px] font-bold text-blue-500">
            Ketuk gambar untuk perbesar
          </span>
        </div>

        {/* Large Image Frame with Rounded Borders, Shadow, and Interactive Overlays */}
        <div
          onClick={() => handleOpenLightbox()}
          className="relative w-full h-60 sm:h-72 md:h-80 rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-blue-900/10 via-slate-100 to-yellow-50 border-3 border-blue-300 shadow-md group cursor-pointer select-none"
        >
          {objectData.foto_url && !imageError ? (
            <img
              src={objectData.foto_url}
              alt={objectData.nama}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-blue-100/80 to-blue-50">
              <span className="text-7xl sm:text-8xl mb-2 drop-shadow-sm group-hover:scale-110 transition-transform duration-300">
                {objectEmoji}
              </span>
              <span className="text-xl sm:text-2xl font-black text-blue-950 uppercase tracking-wider">
                {objectData.nama}
              </span>
              <span className="text-xs font-bold text-blue-600 mt-1">
                Visual Benda Nyata
              </span>
            </div>
          )}

          {/* Top-Left Floating Badge */}
          <div className="absolute top-3 left-3 bg-blue-950/80 backdrop-blur-md text-white px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 border border-white/20 shadow-sm pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            Foto Benda Nyata
          </div>

          {/* Top-Right Perbesar / Maximize Button */}
          <button
            onClick={(e) => handleOpenLightbox(e)}
            title="Perbesar Tampilan Benda"
            className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-white text-blue-950 rounded-xl shadow-md border border-blue-200 backdrop-blur-sm active:scale-95 transition-all cursor-pointer flex items-center gap-1 text-xs font-black"
          >
            <Maximize2 className="w-4 h-4 text-blue-700" />
            <span className="hidden sm:inline">Perbesar</span>
          </button>

          {/* Bottom Gradient Overlay with Object Name & Voice Trigger */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-3 sm:p-4 flex items-end justify-between">
            <div>
              <span className="text-[10px] sm:text-xs font-bold text-yellow-300 uppercase tracking-widest block">
                OBJEK AKTIF
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-wide leading-tight drop-shadow-md">
                {objectData.nama}
              </h3>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePlayVoice();
              }}
              title="Dengarkan Lafal Benda"
              className="p-2.5 sm:px-3 sm:py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <Volume2 className={`w-4 h-4 ${isSpeaking ? "animate-bounce" : ""}`} />
              <span className="hidden sm:inline">Bunyikan</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. MAIN IDENTIFIED WORD & SYLLABLES (LANGSUNG DI BAWAH VISUAL BENDA) */}
      <div className="text-center flex flex-col items-center -mt-1">
        <span className="text-[11px] font-bold text-blue-500 uppercase tracking-widest mb-1">
          EJAAN & SUKU KATA BENDA:
        </span>
        <h2
          id="nama-benda-utama"
          className="text-3xl sm:text-4xl lg:text-5xl font-black text-blue-950 tracking-wide mb-1"
        >
          {objectData.nama}
        </h2>

        {/* Accent Divider */}
        <div className="h-1.5 w-20 bg-yellow-400 rounded-full mb-3"></div>

        {/* Syllable Breakdown Box with Distinct Colorful Chips */}
        <div className="w-full bg-blue-50/90 border-2 border-blue-100 rounded-2xl p-3.5 sm:p-4 text-center flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {syllableParts.map((syllable, idx) => (
              <span
                key={idx}
                className="px-3.5 py-1.5 bg-white text-blue-800 border-2 border-blue-300 rounded-xl font-black text-lg sm:text-xl shadow-xs"
              >
                {syllable}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-blue-600 font-bold tracking-widest uppercase">
              Ejaan Huruf: {objectData.ejaan || letters.join(" - ")}
            </span>
            <span className="text-[10px] font-black bg-blue-200/80 text-blue-900 px-2 py-0.5 rounded-full">
              {syllableParts.length} Suku Kata
            </span>
          </div>
        </div>

        {objectData.deskripsi_singkat && (
          <p className="text-xs sm:text-sm font-medium text-slate-600 max-w-lg mx-auto mt-2.5 leading-relaxed">
            {objectData.deskripsi_singkat}
          </p>
        )}
      </div>

      {/* 4. TWO PRIMARY ACTION BUTTONS: DENGAR SUARA & LATIHAN UCAPKAN */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          id="btn-dengar-suara"
          onClick={handlePlayVoice}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-black text-xs sm:text-sm transition-all shadow-sm active:translate-y-0.5 cursor-pointer ${
            isSpeaking
              ? "bg-blue-600 text-white animate-pulse shadow-md"
              : "bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200"
          }`}
        >
          <Volume2 className={`w-4 h-4 ${isSpeaking ? "animate-bounce" : "text-blue-700"}`} />
          <span>{isSpeaking ? "MENGUCAPKAN..." : "DENGAR SUARA KATA"}</span>
        </button>

        <button
          id="btn-latihan-ucapkan"
          onClick={() => {
            triggerHaptic(50);
            playPopSound();
            onOpenSpeechPractice();
          }}
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-black text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:translate-y-0.5 transition-all cursor-pointer"
        >
          <Camera className="w-4 h-4 text-yellow-300" />
          <span>LATIHAN ARTIKULASI & BICARA</span>
        </button>
      </div>

      {/* 5. SECTION: EJAAN HURUF & ABJAD ISYARAT SIBI */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-black text-blue-900 uppercase flex items-center gap-1.5 tracking-wide">
            <Hand className="w-4 h-4 text-blue-600" />
            PANDUAN ISYARAT SIBI SETIAP HURUF:
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
              {letters.length} Huruf
            </span>
            {onOpenDictionary && (
              <button
                onClick={onOpenDictionary}
                className="text-[11px] font-black text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-0.5 rounded-full border border-purple-200 transition-all cursor-pointer"
              >
                Kamus SIBI A-Z →
              </button>
            )}
          </div>
        </div>

        {/* Row of Letter Tiles (Perbesar gambar isyarat agar jelas dilihat anak) */}
        <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
          {letters.map((char, idx) => {
            const isSelected = idx === selectedLetterIndex;
            return (
              <button
                key={idx}
                onClick={() => handleSelectLetter(idx)}
                className={`flex flex-col items-center p-2.5 rounded-2xl transition-all flex-shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-blue-100 border-2 border-blue-500 shadow-md scale-105"
                    : "bg-slate-50 hover:bg-blue-50/70 border border-slate-200"
                }`}
              >
                <div className="w-16 h-16 sm:w-18 sm:h-18 flex items-center justify-center">
                  <SignHandSvg letter={char} className="w-14 h-14 sm:w-16 sm:h-16" highlight={isSelected} />
                </div>
                <span
                  className={`font-black text-base font-mono mt-1 ${
                    isSelected ? "text-blue-900" : "text-slate-700"
                  }`}
                >
                  {char}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. FOCUSED LETTER DETAIL: Hand Sign Guide + Mouth Articulation Visualizer */}
      <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-yellow-400 text-slate-950 font-black text-lg flex items-center justify-center font-mono shadow-sm">
              {currentLetter}
            </div>
            <div>
              <h4 className="font-black text-sm text-blue-950">{letterGuide.name}</h4>
              <span className="text-[10px] font-bold text-blue-600 uppercase">
                {letterGuide.type === "vokal" ? "Huruf Vokal (Suara Lepas)" : "Huruf Konsonan"}
              </span>
            </div>
          </div>

          <button
            onClick={() => speakWordIndonesian(currentLetter)}
            title="Dengarkan Lafal Huruf Ini"
            className="p-2 bg-white hover:bg-blue-50 text-blue-700 rounded-xl border border-blue-200 shadow-sm cursor-pointer flex items-center gap-1.5 text-xs font-bold"
          >
            <Volume2 className="w-4 h-4" />
            <span className="hidden sm:inline">Bunyi Huruf</span>
          </button>
        </div>

        {/* Dual Visual Side-by-Side: SIBI Sign vs Mouth Shape (Perbesar Visual) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2.5">
          {/* Sign Hand Card */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-3.5 shadow-xs">
            <div className="flex-shrink-0">
              <SignHandSvg letter={currentLetter} className="w-20 h-20 sm:w-24 sm:h-24" highlight />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black uppercase text-blue-700 flex items-center gap-1">
                <Hand className="w-3.5 h-3.5" /> Gerakan Jari:
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-snug mt-1">
                {letterGuide.hand_sign_description}
              </p>
            </div>
          </div>

          {/* Lip Shape Card */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-3.5 shadow-xs">
            <div className="flex-shrink-0">
              <MouthShapeSvg
                shapeType={letterGuide.lip_shape_type}
                title={letterGuide.lip_shape_name}
                className="w-20 h-20 sm:w-24 sm:h-24"
                isSpeaking={isSpeaking}
              />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black uppercase text-blue-700 flex items-center gap-1">
                <Smile className="w-3.5 h-3.5" /> Bentuk Bibir:
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-snug mt-1">
                {letterGuide.lip_guide}
              </p>
            </div>
          </div>
        </div>

        {/* Tactile Biofeedback Tip */}
        <div className="bg-blue-50/80 rounded-xl p-3 flex items-start gap-2 border border-blue-200">
          <Info className="w-3.5 h-3.5 text-blue-700 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-black text-blue-950 uppercase tracking-wide mr-1">
              Tips Getaran Leher:
            </span>
            <span className="font-medium text-blue-900 leading-snug">
              {letterGuide.tactile_tip}
            </span>
          </div>
        </div>
      </div>

      {/* 7. FULLSCREEN LIGHTBOX MODAL (UNTUK MELIHAT BENDA DENGAN SANGAT JELAS) */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Modal Header */}
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white pb-3 border-b border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-yellow-400 text-slate-950 rounded-2xl flex items-center justify-center font-black text-xl">
                {objectEmoji}
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-white leading-none">
                  {objectData.nama}
                </h3>
                <p className="text-xs text-blue-200 mt-0.5">
                  {objectData.kategori} • {objectData.suku_kata}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoomScale((prev) => Math.min(prev + 0.25, 2.5))}
                title="Perbesar"
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl cursor-pointer"
              >
                <ZoomIn className="w-5 h-5" />
              </button>
              <button
                onClick={() => setZoomScale((prev) => Math.max(prev - 0.25, 0.75))}
                title="Perkecil"
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl cursor-pointer"
              >
                <ZoomOut className="w-5 h-5" />
              </button>
              <button
                onClick={() => handlePlayVoice()}
                title="Dengarkan Suara"
                className="px-3 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Bunyikan</span>
              </button>
              <button
                onClick={() => setIsLightboxOpen(false)}
                title="Tutup"
                className="p-2 bg-red-500/80 hover:bg-red-600 text-white rounded-xl cursor-pointer ml-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Large Image Canvas */}
          <div
            className="flex-1 w-full max-w-4xl flex items-center justify-center p-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {objectData.foto_url && !imageError ? (
              <img
                src={objectData.foto_url}
                alt={objectData.nama}
                style={{ transform: `scale(${zoomScale})` }}
                className="max-h-[68vh] max-w-full object-contain rounded-2xl shadow-2xl transition-transform duration-200"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="text-center p-8 bg-white/10 rounded-3xl backdrop-blur-sm border border-white/20">
                <span className="text-9xl mb-4 block">{objectEmoji}</span>
                <h2 className="text-4xl font-black text-white">{objectData.nama}</h2>
                <p className="text-base text-yellow-300 mt-2 font-bold">{objectData.suku_kata}</p>
              </div>
            )}
          </div>

          {/* Modal Footer Note */}
          <div
            className="text-center text-xs text-blue-200 font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            Gunakan tombol zoom untuk memeriksa detail benda atau ketuk sembarang tempat di luar untuk menutup.
          </div>
        </div>
      )}
    </div>
  );
};

