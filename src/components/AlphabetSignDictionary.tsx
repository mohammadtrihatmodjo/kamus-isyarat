import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Volume2,
  Hand,
  Smile,
  X,
  Sparkles,
  RotateCcw,
  Check,
  Play,
  Pause,
  Camera,
} from "lucide-react";
import { ALPHABET_GUIDES } from "../data/alphabetData";
import { SignHandSvg } from "./SignHandSvg";
import { MouthShapeSvg } from "./MouthShapeSvg";
import { LiveSignCaptureModal } from "./LiveSignCaptureModal";
import { speakWordIndonesian, playPopSound, triggerHaptic } from "../utils/audioUtils";
import { LetterGuide } from "../types";
import {
  getCustomSignForLetter,
  setCustomSignForLetter,
  removeCustomSignForLetter,
  getCustomSignDatabase,
} from "../utils/customSignDatabase";

interface AlphabetSignDictionaryProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlphabetSignDictionary: React.FC<AlphabetSignDictionaryProps> = ({
  isOpen,
  onClose,
}) => {
  const allLetters = Object.keys(ALPHABET_GUIDES);
  const [selectedLetterKey, setSelectedLetterKey] = useState<string>("A");
  const [filterType, setFilterType] = useState<"semua" | "vokal" | "konsonan" | "kustom">("semua");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isAnimated, setIsAnimated] = useState<boolean>(true);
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

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const customDb = getCustomSignDatabase();

  const filteredLetters = allLetters.filter((char) => {
    const guide = ALPHABET_GUIDES[char];
    if (filterType === "vokal" && guide.type !== "vokal") return false;
    if (filterType === "konsonan" && guide.type !== "konsonan") return false;
    if (filterType === "kustom" && !customDb[char]) return false;
    if (
      searchQuery &&
      !char.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !guide.example_word.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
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
        const compressed = ctx
          ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL("image/jpeg", 0.88))
          : result;
        setCustomSignForLetter(targetLetter, compressed);
        setSaveFeedback(`Foto isyarat untuk huruf "${targetLetter}" berhasil diperbarui!`);
        setTimeout(() => setSaveFeedback(null), 3000);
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

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      <div className="relative w-full max-w-4xl max-h-[94vh] bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border-4 border-yellow-300 flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-3.5 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white border-b-2 border-blue-950 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-400 text-slate-950 rounded-2xl shadow-md">
              <Hand className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base sm:text-xl font-black leading-tight flex items-center gap-2">
                Kamus Abjad Isyarat SIBI (A - Z)
              </h3>
              <p className="text-[11px] sm:text-xs text-blue-200 font-medium">
                Artikulasi bibir, getaran laring & kamera foto isyarat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Animation Toggle */}
            <button
              onClick={() => setIsAnimated(!isAnimated)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                isAnimated
                  ? "bg-green-50 border-green-300 text-green-800"
                  : "bg-white/10 border-white/20 text-white"
              }`}
              title="Nyalakan/Matikan Animasi Gerak"
            >
              {isAnimated ? <Play className="w-3.5 h-3.5 fill-green-600 text-green-600" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isAnimated ? "Animasi: Aktif" : "Animasi: Diam"}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-full transition-all cursor-pointer flex items-center justify-center shadow-sm"
              title="Tutup Kamus"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Filter Bar & Letter Selectors */}
        <div className="px-5 sm:px-7 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            <button
              onClick={() => setFilterType("semua")}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer ${
                filterType === "semua"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              Semua (A-Z)
            </button>
            <button
              onClick={() => setFilterType("vokal")}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer ${
                filterType === "vokal"
                  ? "bg-amber-500 text-white shadow-sm"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              Vokal (A, I, U, E, O)
            </button>
            <button
              onClick={() => setFilterType("konsonan")}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer ${
                filterType === "konsonan"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              Konsonan
            </button>
            <button
              onClick={() => setFilterType("kustom")}
              className={`px-3 py-1 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                filterType === "kustom"
                  ? "bg-purple-600 text-white shadow-sm"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> Foto Tersimpan
            </button>
          </div>
        </div>

        {/* Letter Selector Bar */}
        <div className="px-5 sm:px-7 py-2.5 bg-blue-50/40 border-b border-blue-100 flex-shrink-0">
          <div className="grid grid-cols-6 sm:grid-cols-9 md:grid-cols-13 gap-1.5 max-h-24 overflow-y-auto pr-1">
            {filteredLetters.map((char) => {
              const isSelected = char === selectedLetterKey;
              const isVowel = ALPHABET_GUIDES[char]?.type === "vokal";
              const hasCustom = Boolean(customDb[char]);

              return (
                <button
                  key={char}
                  onClick={() => handlePickLetter(char)}
                  className={`relative py-1.5 rounded-xl font-black text-sm sm:text-base transition-all flex flex-col items-center justify-center cursor-pointer ${
                    isSelected
                      ? "bg-yellow-400 text-slate-950 ring-3 ring-blue-600 scale-105 shadow-md font-mono"
                      : isVowel
                      ? "bg-white text-amber-800 hover:bg-amber-50 border border-amber-200"
                      : "bg-white text-slate-800 hover:bg-blue-50 border border-slate-200"
                  }`}
                >
                  <span>{char}</span>
                  {hasCustom && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-600 rounded-full border border-white" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Detail Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-4">
          {saveFeedback && (
            <div className="p-3 bg-green-100 border border-green-300 text-green-900 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn shadow-sm">
              <Check className="w-4 h-4 text-green-700 flex-shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {/* Letter Title Card & Actions */}
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-700 to-indigo-900 text-white rounded-2xl flex items-center justify-center text-3xl font-black font-mono shadow-md border-2 border-blue-300">
                {selectedGuide.letter}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-black text-slate-900">{selectedGuide.name}</h4>
                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                      selectedGuide.type === "vokal"
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : "bg-blue-100 text-blue-800 border border-blue-300"
                    }`}
                  >
                    {selectedGuide.type === "vokal" ? "Huruf Vokal" : "Huruf Konsonan"}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-blue-700 mt-0.5">
                  Contoh Kata: <span className="underline decoration-yellow-400 font-black">{selectedGuide.example_word}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => speakWordIndonesian(selectedGuide.letter)}
                className="px-3.5 py-2 bg-white hover:bg-blue-50 text-blue-800 rounded-xl border border-blue-200 shadow-sm flex items-center gap-1.5 text-xs font-black cursor-pointer active:scale-95"
              >
                <Volume2 className="w-4 h-4 text-blue-600" />
                Dengar Suara
              </button>

              <button
                onClick={() => speakWordIndonesian(selectedGuide.example_word)}
                className="px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-xl font-black shadow-sm flex items-center gap-1.5 text-xs cursor-pointer active:scale-95"
              >
                <Volume2 className="w-4 h-4 text-slate-950" />
                {selectedGuide.example_word}
              </button>
            </div>
          </div>

          {/* SIBI Sign + Live Cam Capture Box */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SIBI HAND SIGN CARD */}
            <div className="bg-white rounded-3xl p-5 border-2 border-yellow-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black uppercase text-blue-900 flex items-center gap-1.5">
                    <Hand className="w-4 h-4 text-yellow-500" />
                    Gerakan Isyarat Tangan (SIBI):
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4 my-2">
                  <div className="flex-shrink-0 flex items-center justify-center p-2 bg-amber-50/50 rounded-2xl border border-amber-200">
                    <SignHandSvg
                      letter={selectedGuide.letter}
                      className="w-36 h-36 sm:w-44 sm:h-44"
                      highlight
                      animate={isAnimated}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-slate-700 leading-relaxed bg-amber-50/70 p-3 rounded-2xl border border-amber-100">
                      {selectedGuide.hand_sign_description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Live Camera & Reset Controls */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  id="btn-buka-live-cam-isyarat"
                  onClick={() => {
                    triggerHaptic(40);
                    playPopSound();
                    setIsLiveCaptureOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  title="Ambil foto isyarat langsung dengan kamera"
                >
                  <Camera className="w-4 h-4 text-yellow-300" />
                  <span>Ambil Foto Isyarat (Kamera Live)</span>
                </button>

                {currentCustomImage && (
                  <button
                    onClick={handleResetToDefault}
                    className="py-2.5 px-3 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1 border border-slate-200 cursor-pointer"
                    title="Kembalikan ke gambar standar SIBI"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* LIP ARTICULATION CARD */}
            <div className="bg-white rounded-3xl p-5 border-2 border-blue-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black uppercase text-blue-900 flex items-center gap-1.5">
                    <Smile className="w-4 h-4 text-blue-600" />
                    Bentuk & Gerakan Bibir:
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    {selectedGuide.lip_shape_name}
                  </span>
                </div>

                <div className="flex items-center gap-4 my-2">
                  <div className="flex-shrink-0">
                    <MouthShapeSvg
                      shapeType={selectedGuide.lip_shape_type}
                      title={selectedGuide.lip_shape_name}
                      className="w-24 h-24 sm:w-28 sm:h-28"
                    />
                  </div>

                  <div className="flex-1">
                    <p className="text-xs font-bold text-slate-700 leading-relaxed bg-blue-50/70 p-3 rounded-2xl border border-blue-100">
                      {selectedGuide.lip_guide}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <span className="text-[11px] font-extrabold text-blue-950 block">
                  ✨ Tip Membaca Ujaran (Speechreading):
                </span>
                <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                  Perhatikan bukaan mulut dan posisi lidah saat melafalkan fonem ini.
                </p>
              </div>
            </div>
          </div>

          {/* Tactile & Throat Vibration Guidance */}
          <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 rounded-3xl p-4 sm:p-5 border-2 border-yellow-200 text-xs text-amber-950 flex items-start gap-3 shadow-inner">
            <span className="p-2 bg-yellow-400 text-slate-950 rounded-2xl flex-shrink-0 font-black text-sm">
              💡
            </span>
            <div>
              <span className="font-black uppercase text-xs tracking-wider text-amber-900 block mb-0.5">
                Panduan Latihan Sensorik & Getaran Laring:
              </span>
              <p className="font-semibold text-slate-800 leading-relaxed">
                {selectedGuide.tactile_tip}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Bar */}
        <div className="px-5 sm:px-7 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between flex-shrink-0">
          <p className="text-xs text-slate-500 font-bold hidden sm:block">
            *Mengacu pada standar acuan Sistem Isyarat Bahasa Indonesia (SIBI)
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-black text-xs rounded-xl shadow-sm cursor-pointer ml-auto"
          >
            Tutup Kamus
          </button>
        </div>
      </div>

      {/* Live Camera Sign Capture Modal */}
      <LiveSignCaptureModal
        letter={selectedLetterKey}
        isOpen={isLiveCaptureOpen}
        onClose={() => setIsLiveCaptureOpen(false)}
        onLetterChange={(nextChar) => setSelectedLetterKey(nextChar)}
        onSaved={(char) => {
          setSelectedLetterKey(char);
          setSaveFeedback(`Foto isyarat huruf "${char}" berhasil diperbarui dari kamera!`);
          setTimeout(() => setSaveFeedback(null), 3500);
        }}
      />
    </div>,
    document.body
  );
};
