/**
 * Media Pembelajaran Interaktif Murid Tunarungu
 * Bahasa Indonesia - Ditenagai Google Gemini Multimodal AI
 */

import React, { useState } from "react";
import {
  Hand,
  Sparkles,
  BookOpen,
  Camera,
  Heart,
  CheckCircle2,
  Database,
  Mic,
  Smile,
  ChevronRight,
  Info,
  Video,
} from "lucide-react";
import { IdentifiedObject, ScannedWordItem, AppTab } from "./types";
import { SAMPLE_OBJECTS } from "./data/alphabetData";
import { CameraDetector } from "./components/CameraDetector";
import { ObjectCardDisplay } from "./components/ObjectCardDisplay";
import { ArticulationPracticeSection } from "./components/ArticulationPracticeSection";
import { SpeechPracticeModal } from "./components/SpeechPracticeModal";
import { AlphabetSignDictionary } from "./components/AlphabetSignDictionary";
import { SibiDictionaryPage } from "./components/SibiDictionaryPage";
import { SignPracticeDetectionPage } from "./components/SignPracticeDetectionPage";
import { VideoVocabularyPage } from "./components/VideoVocabularyPage";
import { SavedGalleryModal } from "./components/SavedGalleryModal";
import { ScannedWordsDatabaseSection } from "./components/ScannedWordsDatabaseSection";
import {
  getScannedWordsDatabase,
  saveWordToDatabase,
  toggleFavoriteWord,
  deleteWordFromDatabase,
  clearScannedDatabase,
} from "./utils/database";
import { playPopSound, triggerHaptic } from "./utils/audioUtils";

export default function App() {
  // Navigation active tab: "foto_benda" | "kosa_kata" | "artikulasi"
  const [activeTab, setActiveTab] = useState<AppTab>("foto_benda");

  // Active identified object (defaults to first sample object "BUKU")
  const [currentObject, setCurrentObject] = useState<IdentifiedObject>({
    nama: SAMPLE_OBJECTS[0].nama,
    suku_kata: SAMPLE_OBJECTS[0].suku_kata,
    ejaan: SAMPLE_OBJECTS[0].ejaan,
    kategori: SAMPLE_OBJECTS[0].kategori,
    deskripsi_singkat: SAMPLE_OBJECTS[0].deskripsi_singkat,
    panduan_bibir_ringkas: SAMPLE_OBJECTS[0].panduan_bibir_ringkas,
    foto_url: SAMPLE_OBJECTS[0].image_url,
    waktu: "10:00",
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSpeechModalOpen, setIsSpeechModalOpen] = useState<boolean>(false);
  const [isDictionaryOpen, setIsDictionaryOpen] = useState<boolean>(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);

  // Scanned Words Database state
  const [databaseWords, setDatabaseWords] = useState<ScannedWordItem[]>(() =>
    getScannedWordsDatabase()
  );

  // Selected letter for AI Sign Detection & Practice
  const [practiceSignLetter, setPracticeSignLetter] = useState<string>("A");

  const handleTabChange = (tab: AppTab) => {
    triggerHaptic(30);
    playPopSound();
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePracticeSignLetter = (letter: string) => {
    setPracticeSignLetter(letter);
    handleTabChange("deteksi_isyarat");
  };

  const handleObjectDetected = (newObj: IdentifiedObject) => {
    setCurrentObject(newObj);
    // Automatically save & update practice count in the scanned database
    const updated = saveWordToDatabase(newObj);
    setDatabaseWords(updated);

    // Smooth scroll down to learning card
    setTimeout(() => {
      const el = document.getElementById("learning-card-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }, 150);
  };

  const handleManualSave = () => {
    triggerHaptic(40);
    playPopSound();
    const updated = saveWordToDatabase(currentObject);
    setDatabaseWords(updated);
  };

  const isCurrentSaved = databaseWords.some(
    (item) => item.nama.trim().toUpperCase() === currentObject.nama.trim().toUpperCase()
  );

  const handleToggleFavorite = (id: string) => {
    const updated = toggleFavoriteWord(id);
    setDatabaseWords(updated);
  };

  const handleDeleteWord = (id: string) => {
    const updated = deleteWordFromDatabase(id);
    setDatabaseWords(updated);
  };

  const handleClearAll = () => {
    const updated = clearScannedDatabase();
    setDatabaseWords(updated);
  };

  const handleSelectFromDatabase = (item: IdentifiedObject) => {
    setCurrentObject(item);
  };

  const handlePracticeWordFromDatabase = (item: IdentifiedObject) => {
    setCurrentObject(item);
    handleTabChange("artikulasi");
  };

  return (
    <div className="min-h-screen bg-[#F0F9FF] text-slate-900 flex flex-col font-sans selection:bg-yellow-300 pb-16 sm:pb-0">
      {/* TOP NAVBAR - Proportional, High-Contrast */}
      <header className="sticky top-0 z-40 bg-white border-b-2 border-blue-200 shadow-sm px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
          
          {/* Brand Mark & Title */}
          <div
            onClick={() => handleTabChange("foto_benda")}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none"
          >
            <div className="w-10 h-10 bg-yellow-400 rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0">
              <Hand className="w-6 h-6 text-slate-900 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-black text-blue-950 tracking-tight leading-none flex items-center gap-1.5">
                BICARA & ISYARAT PINTAR
              </h1>
              <p className="text-[10px] sm:text-xs font-bold text-blue-600 mt-0.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-yellow-500" />
                Media Belajar Teman Tuli • Per Halaman
              </p>
            </div>
          </div>

          {/* DESKTOP 5-PAGE NAVIGATION BAR (RINGKAS & TERTATA) */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
            <button
              onClick={() => handleTabChange("foto_benda")}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "foto_benda"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>1. Foto Benda</span>
            </button>

            <button
              onClick={() => handleTabChange("kosa_kata")}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer relative ${
                activeTab === "kosa_kata"
                  ? "bg-yellow-400 text-slate-950 shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>2. Kosa Kata</span>
              {databaseWords.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-blue-700 text-white rounded-full text-[10px] font-black">
                  {databaseWords.length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleTabChange("artikulasi")}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "artikulasi"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>3. Latihan Artikulasi</span>
            </button>

            <button
              onClick={() => handleTabChange("kamus_sibi")}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "kamus_sibi"
                  ? "bg-purple-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Hand className="w-4 h-4" />
              <span>4. Kamus SIBI A-Z</span>
            </button>

            <button
              onClick={() => handleTabChange("deteksi_isyarat")}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "deteksi_isyarat"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Sparkles className="w-4 h-4 text-yellow-300" />
              <span>5. Deteksi Isyarat AI</span>
            </button>

            <button
              onClick={() => handleTabChange("kosa_kata_video")}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "kosa_kata_video"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-rose-900 hover:bg-white/80"
              }`}
            >
              <Video className="w-4 h-4 text-rose-300" />
              <span>6. Kosa Kata Video</span>
              <span className="px-1.5 py-0.2 bg-yellow-400 text-slate-950 rounded-md text-[9px] font-black uppercase">
                Baru
              </span>
            </button>
          </nav>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleTabChange("kosa_kata_video")}
              title="Kosa Kata Video Bergerak SIBI & Rangkai Kalimat SPOK"
              className={`p-2 sm:px-3 sm:py-2 rounded-xl font-black text-xs flex items-center gap-1.5 border transition-all cursor-pointer active:scale-95 ${
                activeTab === "kosa_kata_video"
                  ? "bg-rose-600 text-white border-rose-700 shadow-xs"
                  : "bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-200"
              }`}
            >
              <Video className="w-4 h-4 text-rose-600" />
              <span className="hidden sm:inline">Kosa Kata Video</span>
              <span className="sm:hidden text-[11px]">Video SPOK</span>
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE PAGE TAB BAR (UNDER HEADER) */}
      <div className="md:hidden bg-white border-b border-blue-200 px-2 py-2 flex items-center justify-between gap-1 shadow-xs overflow-x-auto scrollbar-none">
        <button
          onClick={() => handleTabChange("foto_benda")}
          className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            activeTab === "foto_benda"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Foto Benda</span>
        </button>

        <button
          onClick={() => handleTabChange("kosa_kata")}
          className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0 relative ${
            activeTab === "kosa_kata"
              ? "bg-yellow-400 text-slate-950 shadow-sm"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Kosa Kata</span>
          {databaseWords.length > 0 && (
            <span className="w-3.5 h-3.5 bg-blue-700 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
              {databaseWords.length}
            </span>
          )}
        </button>

        <button
          onClick={() => handleTabChange("artikulasi")}
          className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            activeTab === "artikulasi"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Mic className="w-3.5 h-3.5" />
          <span>Artikulasi</span>
        </button>

        <button
          onClick={() => handleTabChange("kamus_sibi")}
          className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            activeTab === "kamus_sibi"
              ? "bg-purple-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Hand className="w-3.5 h-3.5" />
          <span>SIBI A-Z</span>
        </button>

        <button
          onClick={() => handleTabChange("deteksi_isyarat")}
          className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            activeTab === "deteksi_isyarat"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
          <span>Deteksi AI</span>
        </button>

        <button
          onClick={() => handleTabChange("kosa_kata_video")}
          className={`flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            activeTab === "kosa_kata_video"
              ? "bg-rose-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Video className="w-3.5 h-3.5 text-yellow-300" />
          <span>Video SPOK</span>
        </button>
      </div>

      {/* MAIN CONTENT AREA PER PAGE */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3.5 sm:p-5 lg:p-6 flex flex-col gap-5">
        
        {/* ========================================================= */}
        {/* HALAMAN 1: FOTO BENDA (SCAN OBJEK & HASIL BELAJAR BENDA) */}
        {/* ========================================================= */}
        {activeTab === "foto_benda" && (
          <div className="w-full flex flex-col gap-5 animate-fadeIn">
            {/* Page Header Banner */}
            <div className="w-full bg-white px-4 py-3 rounded-2xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-blue-950 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-600 animate-pulse flex-shrink-0" />
                <span className="text-sm font-black text-blue-950">
                  HALAMAN 1: FOTO & DETEKSI BENDA NYATA
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-[11px]">
                  Arahkan kamera pada benda di sekitarmu
                </span>
                <button
                  onClick={() => handleTabChange("artikulasi")}
                  className="px-3 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer transition-all"
                >
                  <span>Buka Menu Artikulasi</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 2-Column Bento Grid: Camera (Left) + Learning Card (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
              {/* LEFT COLUMN: Camera Detector (Col 6) */}
              <div className="lg:col-span-6 flex flex-col gap-4 w-full">
                <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-blue-200 shadow-sm">
                  <CameraDetector
                    onObjectDetected={handleObjectDetected}
                    isLoading={isLoading}
                    setIsLoading={setIsLoading}
                    isTabActive={activeTab === "foto_benda"}
                  />
                </div>

                {/* Pedagogical Tips */}
                <div className="w-full bg-white rounded-3xl p-4 sm:p-5 border border-blue-200 text-slate-700 shadow-sm">
                  <h4 className="font-black text-xs uppercase tracking-wider text-blue-900 mb-2 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-400" />
                    Tips Pendampingan Ramah Teman Tuli:
                  </h4>
                  <ul className="text-xs space-y-1.5 font-medium text-slate-600 list-disc list-inside">
                    <li>
                      Ajak anak merasakan <strong className="text-blue-950">getaran laring pada leher</strong> saat membunyikan kata.
                    </li>
                    <li>
                      Gunakan menu <strong className="text-emerald-700">Latihan Artikulasi</strong> dengan kamera cermin untuk melatih bentuk bibir.
                    </li>
                    <li>
                      Apresiasi setiap usaha bicara anak untuk memupuk keberanian berkomunikasi.
                    </li>
                  </ul>
                </div>
              </div>

              {/* RIGHT COLUMN: Active Object Learning Card (Col 6) */}
              <div
                className="lg:col-span-6 flex flex-col gap-4 w-full scroll-mt-16"
                id="learning-card-section"
              >
                <ObjectCardDisplay
                  objectData={currentObject}
                  onOpenSpeechPractice={() => handleTabChange("artikulasi")}
                  onOpenDictionary={() => handleTabChange("kamus_sibi")}
                  onSaveToHistory={handleManualSave}
                  isSaved={isCurrentSaved}
                />

                {/* Direct Action Banner to Articulation Page */}
                <div className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-white/20 rounded-2xl flex items-center justify-center flex-shrink-0 text-white">
                      <Mic className="w-6 h-6 stroke-[2.5]" />
                    </div>
                    <div>
                      <h4 className="text-sm sm:text-base font-black">
                        Latih Pengucapan Kata "{currentObject.nama}"
                      </h4>
                      <p className="text-xs text-emerald-100">
                        Aktifkan cermin kamera dan rekam latihan artikulasimu sekarang.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleTabChange("artikulasi")}
                    className="px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs rounded-xl shadow-sm active:scale-95 transition-all flex items-center gap-1 cursor-pointer flex-shrink-0"
                  >
                    <span>Mulai Latihan</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* HALAMAN 2: KOSA KATA (DATABASE KATA & KAMUS SIBI) */}
        {/* ========================================================= */}
        {activeTab === "kosa_kata" && (
          <div className="w-full flex flex-col gap-5 animate-fadeIn">
            {/* Page Header Banner */}
            <div className="w-full bg-white px-4 py-3 rounded-2xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-blue-950 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-yellow-500 animate-pulse flex-shrink-0" />
                <span className="text-sm font-black text-blue-950">
                  HALAMAN 2: DATABASE KOSA KATA & KAMUS SIBI
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTabChange("kosa_kata_video")}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                >
                  <Video className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Kosa Kata Video & SPOK</span>
                </button>
                <button
                  onClick={() => handleTabChange("kamus_sibi")}
                  className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                >
                  <Hand className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Kamus SIBI A-Z</span>
                </button>
              </div>
            </div>

            {/* Full Database Section */}
            <ScannedWordsDatabaseSection
              words={databaseWords}
              activeWordName={currentObject.nama}
              onSelectWord={handleSelectFromDatabase}
              onPracticeWord={handlePracticeWordFromDatabase}
              onToggleFavorite={handleToggleFavorite}
              onDeleteWord={handleDeleteWord}
              onClearAll={handleClearAll}
              onOpenDictionary={() => handleTabChange("kamus_sibi")}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* HALAMAN 3: ARTIKULASI (KAMERA CERMIN, REKAM, & PENILAIAN) */}
        {/* ========================================================= */}
        {activeTab === "artikulasi" && (
          <div className="w-full flex flex-col gap-5 animate-fadeIn">
            {/* Page Header Banner */}
            <div className="w-full bg-white px-4 py-3 rounded-2xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-blue-950 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                <span className="text-sm font-black text-blue-950">
                  HALAMAN 3: LATIHAN ARTIKULASI & PENGUCAPAN DENGAN KAMERA
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Kamera cermin aktif • Kolom pencarian kosa kata • Ada tombol ON/OFF</span>
              </div>
            </div>

            {/* Dedicated Articulation Studio Component */}
            <ArticulationPracticeSection
              currentWord={currentObject}
              savedWords={databaseWords}
              onSelectWord={(word) => setCurrentObject(word)}
              isTabActive={activeTab === "artikulasi"}
            />
          </div>
        )}

        {/* ========================================================= */}
        {/* HALAMAN 4: KAMUS SIBI A - Z (HALAMAN PENUH MANDIRI)      */}
        {/* ========================================================= */}
        {activeTab === "kamus_sibi" && (
          <SibiDictionaryPage
            onPracticeWord={handlePracticeWordFromDatabase}
            onPracticeSignWithCamera={handlePracticeSignLetter}
          />
        )}

        {/* ========================================================= */}
        {/* HALAMAN 5: DETEKSI ISYARAT & LATIHAN KAMERA AI SIBI      */}
        {/* ========================================================= */}
        {activeTab === "deteksi_isyarat" && (
          <SignPracticeDetectionPage
            initialLetter={practiceSignLetter}
            onNavigateToDictionary={() => handleTabChange("kamus_sibi")}
          />
        )}

        {/* ========================================================= */}
        {/* HALAMAN 6: KOSA KATA VIDEO SIBI & SPOK SENTENCE BUILDER  */}
        {/* ========================================================= */}
        {activeTab === "kosa_kata_video" && (
          <VideoVocabularyPage
            onPracticeWithCamera={handlePracticeSignLetter}
          />
        )}
      </main>

      {/* MODALS */}
      {/* 1. Speech Practice Quick Modal (fallback) */}
      <SpeechPracticeModal
        isOpen={isSpeechModalOpen}
        onClose={() => setIsSpeechModalOpen(false)}
        targetWord={currentObject.nama}
        syllables={currentObject.suku_kata}
        photoUrl={currentObject.foto_url}
      />

      {/* 2. Full A-Z SIBI Dictionary Modal (jika dibuka dari pintasan) */}
      <AlphabetSignDictionary
        isOpen={isDictionaryOpen}
        onClose={() => setIsDictionaryOpen(false)}
      />

      {/* 3. Saved Words Gallery Modal */}
      <SavedGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        savedItems={databaseWords}
        onSelectItem={(item) => setCurrentObject(item)}
        onClearHistory={handleClearAll}
      />

      {/* FOOTER */}
      <footer className="w-full bg-blue-950 text-blue-200 px-5 py-3.5 text-center text-xs font-bold tracking-wider uppercase border-t border-blue-900 mt-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Bicara & Isyarat Pintar © 2026 • Media Inklusif Teman Tuli Indonesia
          </span>
          <span className="text-yellow-400 bg-blue-900 px-3 py-0.5 rounded-full border border-blue-800 text-[11px]">
            Ditenagai Google Gemini AI
          </span>
        </div>
      </footer>

      {/* FIXED MOBILE BOTTOM DOCK BAR */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t-2 border-blue-200 py-2 px-2 flex items-center justify-around z-40 shadow-lg">
        <button
          onClick={() => handleTabChange("foto_benda")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
            activeTab === "foto_benda" ? "text-blue-600 scale-105" : "text-slate-500"
          }`}
        >
          <Camera className="w-4.5 h-4.5" />
          <span>Foto Benda</span>
        </button>

        <button
          onClick={() => handleTabChange("kosa_kata")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer relative ${
            activeTab === "kosa_kata" ? "text-amber-600 scale-105" : "text-slate-500"
          }`}
        >
          <BookOpen className="w-4.5 h-4.5" />
          <span>Kosa Kata</span>
          {databaseWords.length > 0 && (
            <span className="absolute -top-1 -right-1 px-1 bg-blue-700 text-white rounded-full text-[8px] font-bold">
              {databaseWords.length}
            </span>
          )}
        </button>

        <button
          onClick={() => handleTabChange("artikulasi")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
            activeTab === "artikulasi" ? "text-emerald-600 scale-105" : "text-slate-500"
          }`}
        >
          <Mic className="w-4.5 h-4.5" />
          <span>Artikulasi</span>
        </button>

        <button
          onClick={() => handleTabChange("kamus_sibi")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
            activeTab === "kamus_sibi" ? "text-purple-600 scale-105" : "text-slate-500"
          }`}
        >
          <Hand className="w-4.5 h-4.5" />
          <span>SIBI A-Z</span>
        </button>

        <button
          onClick={() => handleTabChange("deteksi_isyarat")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
            activeTab === "deteksi_isyarat" ? "text-indigo-600 scale-105" : "text-slate-500"
          }`}
        >
          <Sparkles className="w-4.5 h-4.5 text-indigo-500" />
          <span>Deteksi AI</span>
        </button>

        <button
          onClick={() => handleTabChange("kosa_kata_video")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-black cursor-pointer ${
            activeTab === "kosa_kata_video" ? "text-rose-600 scale-105" : "text-slate-500"
          }`}
        >
          <Video className="w-4.5 h-4.5 text-rose-500" />
          <span>Video SPOK</span>
        </button>
      </div>
    </div>
  );
}
