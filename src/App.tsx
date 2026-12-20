/**
 * Media Pembelajaran Interaktif Murid Tunarungu
 * Bahasa Indonesia - Ditenagai Google Gemini Multimodal AI
 */

import React, { useState, useEffect } from "react";
import {
  Hand,
  Sparkles,
  BookOpen,
  Camera,
  Heart,
  Mic,
  Smile,
  LogOut,
  GraduationCap,
  TrendingUp,
  Video,
  ChevronRight,
  Download,
} from "lucide-react";
import { IdentifiedObject, ScannedWordItem, AppTab, UserSession } from "./types";
import { SAMPLE_OBJECTS } from "./data/alphabetData";
import { CameraDetector } from "./components/CameraDetector";
import { ObjectCardDisplay } from "./components/ObjectCardDisplay";
import { TeleprompterArticulationPage } from "./components/TeleprompterArticulationPage";
import { SpeechPracticeModal } from "./components/SpeechPracticeModal";
import { AlphabetSignDictionary } from "./components/AlphabetSignDictionary";
import { SibiDictionaryPage } from "./components/SibiDictionaryPage";
import { SignPracticeDetectionPage } from "./components/SignPracticeDetectionPage";
import { VideoVocabularyPage } from "./components/VideoVocabularyPage";
import { TeacherDashboardPage } from "./components/TeacherDashboardPage";
import { LoginPage } from "./components/LoginPage";
import { SavedGalleryModal } from "./components/SavedGalleryModal";
import { ScannedWordsDatabaseSection } from "./components/ScannedWordsDatabaseSection";
import {
  getScannedWordsDatabase,
  fetchOnlineScannedWords,
  saveWordToDatabase,
  toggleFavoriteWord,
  deleteWordFromDatabase,
  clearScannedDatabase,
} from "./utils/database";
import {
  getCurrentUserSession,
  clearUserSession,
  sendSessionHeartbeat,
} from "./utils/auth";
import { playPopSound, triggerHaptic } from "./utils/audioUtils";
import { recordStudentActivity } from "./utils/studentProgress";

export default function App() {
  // Authentication & User Session (Guru vs Murid)
  const [currentUser, setCurrentUser] = useState<UserSession | null>(() =>
    getCurrentUserSession()
  );

  // Navigation active tab
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const session = getCurrentUserSession();
    return session?.role === "guru" ? "progress_guru" : "foto_benda";
  });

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

  // Scanned Words Database state (local cache + live Cloud sync)
  const [databaseWords, setDatabaseWords] = useState<ScannedWordItem[]>(() =>
    getScannedWordsDatabase()
  );

  // Selected letter for AI Sign Detection & Practice
  const [practiceSignLetter, setPracticeSignLetter] = useState<string>("A");

  // Synchronize Foto Benda -> Kosa Kata with Cloud Database on mount, background upload completion, and tab focus
  useEffect(() => {
    let mounted = true;

    fetchOnlineScannedWords()
      .then(({ items }) => {
        if (mounted) setDatabaseWords(items);
      })
      .catch(() => {});

    const handleCloudWordsUpdated = (ev: Event) => {
      const customEv = ev as CustomEvent;
      if (mounted && Array.isArray(customEv.detail?.items)) {
        setDatabaseWords(customEv.detail.items);
      } else if (mounted) {
        setDatabaseWords(getScannedWordsDatabase());
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOnlineScannedWords()
          .then(({ items }) => {
            if (mounted) setDatabaseWords(items);
          })
          .catch(() => {});
      }
    };

    window.addEventListener("scanned_words_updated", handleCloudWordsUpdated);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      window.removeEventListener("scanned_words_updated", handleCloudWordsUpdated);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Periodic Real-Time Device Heartbeat to keep active session & device presence online
  useEffect(() => {
    if (!currentUser?.id) return;
    // Initial heartbeat
    sendSessionHeartbeat(currentUser.id);
    const interval = setInterval(() => {
      sendSessionHeartbeat(currentUser.id);
    }, 25_000);
    return () => clearInterval(interval);
  }, [currentUser?.id]);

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
    // Automatically save & sync to Cloud Database
    const updated = saveWordToDatabase(newObj);
    setDatabaseWords(updated);

    // Record Foto Benda vocabulary activity to Student Progress (Cloud-synced)
    recordStudentActivity({
      activityType: "kosa_kata",
      targetWord: newObj.nama,
      kategori: newObj.kategori || "Foto Benda",
      skor: 100,
      bintang: 3,
      catatanDetail: `Memindai foto benda "${newObj.nama}" (${newObj.suku_kata}) dan menyimpannya ke Kosa Kata Cloud.`,
    });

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
    (item) =>
      item.nama.trim().toUpperCase() === currentObject.nama.trim().toUpperCase()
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
    // Generate fresh object reference with timestamp so TeleprompterArticulationPage immediately triggers
    setCurrentObject({
      ...item,
      timestamp: Date.now(),
    });
    handleTabChange("artikulasi");
  };

  const handleLogout = () => {
    triggerHaptic(40);
    playPopSound();
    clearUserSession();
    setCurrentUser(null);
  };

  // If user is not logged in, show LoginPage
  if (!currentUser) {
    return (
      <LoginPage
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setActiveTab(user.role === "guru" ? "progress_guru" : "foto_benda");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-[#F0F9FF] text-slate-900 flex flex-col font-['Fredoka','Quicksand','Nunito',sans-serif] selection:bg-yellow-300 pb-18 md:pb-0">
      {/* TOP NAVBAR - Slim on Mobile, Full on Desktop */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs px-3 sm:px-6 py-2 sm:py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          {/* Brand Mark & Responsive Title */}
          <div
            onClick={() =>
              handleTabChange(
                currentUser.role === "guru" ? "progress_guru" : "foto_benda"
              )
            }
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none min-w-0"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl overflow-hidden shadow-2xs border border-amber-300 flex-shrink-0 bg-yellow-400">
              <img
                src="/ami_imut_logo.png"
                alt="Logo AMI IMUT"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm md:text-base font-black text-blue-950 tracking-tight leading-tight truncate">
                <span className="sm:hidden">AMI IMUT V2.0 · Inklusif SLB</span>
                <span className="hidden sm:inline">
                  AMI IMUT &quot; APLIKASI MULTIMEDIA INKLUSIF MURID TUNARUNGU V2.0
                </span>
              </h1>
              <p className="text-[10px] sm:text-xs font-bold text-blue-700 leading-tight truncate">
                Media Belajar SIBI, Artikulasi &amp; Teleprompter
              </p>
            </div>
          </div>

          {/* USER PROFILE BADGE & LOGOUT */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <div
              className={`px-2 sm:px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 border ${
                currentUser.role === "guru"
                  ? "bg-amber-50 text-amber-950 border-amber-300"
                  : "bg-blue-50 text-blue-950 border-blue-300"
              }`}
            >
              {currentUser.role === "guru" ? (
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
              ) : (
                <Smile className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
              )}
              <div className="text-left hidden sm:block">
                <p className="text-[11px] leading-tight font-black max-w-[120px] truncate">
                  {currentUser.nama}
                </p>
                <p className="text-[9px] text-slate-600 leading-tight font-semibold max-w-[120px] truncate">
                  {currentUser.kelas ||
                    (currentUser.role === "guru" ? "Guru SLB" : "Murid")}
                </p>
              </div>
              <span className="sm:hidden font-bold text-[11px] max-w-[72px] truncate">
                {currentUser.nama.split(" ")[0]}
              </span>
            </div>

            <button
              onClick={handleLogout}
              title="Keluar / Ganti Akun"
              className="min-h-[36px] min-w-[36px] px-2 sm:px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">Keluar</span>
            </button>
          </div>
        </div>

        {/* DESKTOP NAVIGATION BAR (MD+) */}
        <div className="max-w-5xl mx-auto mt-2 hidden md:flex items-center justify-between gap-1">
          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-inner overflow-x-auto">
            {currentUser.role === "guru" && (
              <button
                onClick={() => handleTabChange("progress_guru")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === "progress_guru"
                    ? "bg-blue-800 text-white shadow-sm ring-2 ring-blue-400/50"
                    : "bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300"
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                <span>Progress Murid (Guru)</span>
              </button>
            )}

            <button
              onClick={() => handleTabChange("foto_benda")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === "foto_benda"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>1. Foto Benda</span>
            </button>

            <button
              onClick={() => handleTabChange("kosa_kata")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === "kosa_kata"
                  ? "bg-yellow-400 text-slate-950 shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>2. Kosa Kata</span>
              {databaseWords.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-blue-700 text-white rounded-full text-[10px] font-black font-mono tabular-nums">
                  {databaseWords.length}
                </span>
              )}
            </button>

            <button
              onClick={() => handleTabChange("artikulasi")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === "artikulasi"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-700 hover:text-teal-900 hover:bg-white/80"
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>3. Artikulasi &amp; Teleprompter</span>
            </button>

            <button
              onClick={() => handleTabChange("kamus_sibi")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === "kamus_sibi"
                  ? "bg-purple-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>4. Kamus SIBI</span>
            </button>

            <button
              onClick={() => handleTabChange("deteksi_isyarat")}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === "deteksi_isyarat"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-blue-900 hover:bg-white/80"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
              <span>5. Tebak Isyarat AI</span>
            </button>

            <button
              onClick={() => handleTabChange("kosa_kata_video")}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === "kosa_kata_video"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-700 hover:text-rose-900 hover:bg-white/80"
              }`}
            >
              <Video className="w-3.5 h-3.5 text-rose-500" />
              <span>6. Video</span>
            </button>
          </nav>
        </div>
      </header>

      {/* MAIN CONTENT AREA PER PAGE - PROPORTIONAL & FIT FOR MOBILE + DESKTOP */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-2.5 py-3 sm:px-6 sm:py-5 flex flex-col gap-3.5 sm:gap-5">
        {/* ========================================================= */}
        {/* HALAMAN EKSKLUSIF GURU: MONITORING PROGRESS & EVALUASI    */}
        {/* ========================================================= */}
        {activeTab === "progress_guru" && currentUser.role === "guru" && (
          <div className="w-full animate-fadeIn">
            <TeacherDashboardPage currentUser={currentUser} />
          </div>
        )}

        {/* ========================================================= */}
        {/* HALAMAN 1: FOTO BENDA (SCAN OBJEK & HASIL BELAJAR BENDA)  */}
        {/* ========================================================= */}
        {activeTab === "foto_benda" && (
          <div className="w-full flex flex-col gap-3.5 sm:gap-5 animate-fadeIn">
            {/* Page Header Banner */}
            <div className="w-full bg-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl border border-slate-200 flex items-center justify-between gap-2 text-xs font-bold text-slate-900 shadow-2xs">
              <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                1. Foto &amp; Deteksi Benda Sekitar (Tersimpan ke Cloud)
              </span>
              <button
                onClick={() => handleTabChange("artikulasi")}
                className="px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 rounded-xl text-[11px] sm:text-xs font-black flex items-center gap-1 cursor-pointer transition-all shrink-0"
              >
                <span>Artikulasi &amp; Teleprompter</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* 2-Column Grid: Camera (Left) + Learning Card (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start w-full">
              {/* LEFT COLUMN: Camera Detector (Col 6) */}
              <div className="lg:col-span-6 flex flex-col gap-3.5 sm:gap-4 w-full">
                <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-slate-200 shadow-2xs">
                  <CameraDetector
                    onObjectDetected={handleObjectDetected}
                    isLoading={isLoading}
                    setIsLoading={setIsLoading}
                    isTabActive={activeTab === "foto_benda"}
                  />
                </div>

                {/* Pedagogical Tips */}
                <div className="w-full bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 text-slate-700 shadow-2xs">
                  <h4 className="font-black text-xs text-slate-900 mb-2 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-400" />
                    <span>Tips Pendampingan Ramah Teman Tuli:</span>
                  </h4>
                  <ul className="text-xs space-y-1.5 font-medium text-slate-600 list-disc list-inside">
                    <li>
                      Ajak anak merasakan{" "}
                      <strong className="text-slate-900">
                        getaran laring pada leher
                      </strong>{" "}
                      saat membunyikan kata.
                    </li>
                    <li>
                      Gunakan menu{" "}
                      <strong className="text-teal-800">
                        Artikulasi &amp; Teleprompter
                      </strong>{" "}
                      dengan kamera cermin untuk melatih bentuk bibir dan kalimat.
                    </li>
                    <li>
                      Setiap foto benda otomatis tersimpan ke{" "}
                      <strong className="text-slate-900">Kosa Kata Cloud</strong>{" "}
                      sehingga dapat diakses di gawai maupun PC.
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

                {/* Direct Action Banner to Unified Articulation & Teleprompter Page */}
                <div className="w-full bg-teal-700 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 bg-white/15 rounded-2xl flex items-center justify-center flex-shrink-0 text-white">
                      <Mic className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm sm:text-base font-black truncate">
                        Latih Kata &ldquo;{currentObject.nama}&rdquo; di Teleprompter
                      </h4>
                      <p className="text-xs text-teal-100">
                        Buka cermin kamera, rekam suara, dan lihat evaluasi ucapanmu.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleTabChange("artikulasi")}
                    className="px-3.5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs rounded-xl active:scale-95 transition-all flex items-center gap-1 cursor-pointer flex-shrink-0"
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
        {/* HALAMAN 2: KOSA KATA (DATABASE CLOUD FOTO BENDA)          */}
        {/* ========================================================= */}
        {activeTab === "kosa_kata" && (
          <div className="w-full flex flex-col gap-4 animate-fadeIn">
            <div className="w-full bg-white px-4 py-3 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-slate-900 shadow-2xs">
              <span className="text-sm font-black text-slate-900">
                2. Koleksi Kosa Kata Benda &amp; Pintasan Isyarat
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => handleTabChange("kosa_kata_video")}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Video className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Kosa Kata Video &amp; SPOK</span>
                </button>
                <button
                  onClick={() => handleTabChange("kamus_sibi")}
                  className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Hand className="w-3.5 h-3.5 text-yellow-300" />
                  <span>Kamus SIBI A–Z</span>
                </button>
              </div>
            </div>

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
        {/* HALAMAN 3: ARTIKULASI & TELEPROMPTER TERPADU (SATU FUNGSI)*/}
        {/* ========================================================= */}
        {activeTab === "artikulasi" && (
          <TeleprompterArticulationPage
            isTabActive={activeTab === "artikulasi"}
            currentWord={currentObject}
            savedWords={databaseWords}
            onSelectWord={(word) => setCurrentObject(word)}
          />
        )}

        {/* ========================================================= */}
        {/* HALAMAN 4: KAMUS SIBI A - Z                               */}
        {/* ========================================================= */}
        {activeTab === "kamus_sibi" && (
          <SibiDictionaryPage
            onPracticeWord={handlePracticeWordFromDatabase}
            onPracticeSignWithCamera={handlePracticeSignLetter}
          />
        )}

        {/* ========================================================= */}
        {/* HALAMAN 5: DETEKSI ISYARAT & TEBAK BEBAS AI SIBI          */}
        {/* ========================================================= */}
        {activeTab === "deteksi_isyarat" && (
          <SignPracticeDetectionPage
            initialLetter={practiceSignLetter}
            onNavigateToDictionary={() => handleTabChange("kamus_sibi")}
          />
        )}

        {/* ========================================================= */}
        {/* HALAMAN 6: KOSA KATA VIDEO SIBI & SPOK SENTENCE BUILDER   */}
        {/* ========================================================= */}
        {activeTab === "kosa_kata_video" && (
          <VideoVocabularyPage onPracticeWithCamera={handlePracticeSignLetter} />
        )}
      </main>

      {/* MODALS */}
      <SpeechPracticeModal
        isOpen={isSpeechModalOpen}
        onClose={() => setIsSpeechModalOpen(false)}
        targetWord={currentObject.nama}
        syllables={currentObject.suku_kata}
        photoUrl={currentObject.foto_url}
      />

      <AlphabetSignDictionary
        isOpen={isDictionaryOpen}
        onClose={() => setIsDictionaryOpen(false)}
      />

      <SavedGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        savedItems={databaseWords}
        onSelectItem={(item) => setCurrentObject(item)}
        onClearHistory={handleClearAll}
      />

      {/* FOOTER CREDIT */}
      <footer className="w-full bg-slate-950 text-slate-300 px-3 sm:px-4 py-3 sm:py-4 text-center text-[11px] sm:text-xs font-bold tracking-wide border-t border-slate-800 mt-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-slate-300">
            Created and Modified by Mohammad Trihatmodjo, copyright 2026.
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="/api/backup/source-code"
              download="ami-imut-backup.zip"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-emerald-200 border border-slate-700 text-[11px] font-bold transition-colors"
              title="Unduh arsip ZIP backup kode sumber aplikasi (tanpa file .env atau data pengguna)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup Coding (.zip)</span>
            </a>
            <span className="text-yellow-400 text-[11px] font-extrabold normal-case">
              AMI IMUT V2.0 · Media Inklusif SLB Indonesia
            </span>
          </div>
        </div>
      </footer>

      {/* FIXED MOBILE BOTTOM DOCK BAR - COMPACT & ERGONOMIC ON PHONE SCREENS */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 pt-1 pb-safe flex items-stretch justify-between gap-0.5 z-40 shadow-lg overflow-x-auto scrollbar-none"
      >
        {currentUser.role === "guru" && (
          <button
            onClick={() => handleTabChange("progress_guru")}
            className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors ${
              activeTab === "progress_guru"
                ? "bg-blue-50 text-blue-800"
                : "text-amber-800"
            }`}
          >
            <TrendingUp className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate max-w-full">Guru</span>
          </button>
        )}

        <button
          onClick={() => handleTabChange("foto_benda")}
          className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors ${
            activeTab === "foto_benda"
              ? "bg-blue-50 text-blue-700"
              : "text-slate-600"
          }`}
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Foto</span>
        </button>

        <button
          onClick={() => handleTabChange("kosa_kata")}
          className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors relative ${
            activeTab === "kosa_kata"
              ? "bg-amber-50 text-amber-800"
              : "text-slate-600"
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Kata</span>
          {databaseWords.length > 0 && (
            <span className="absolute top-0.5 right-1 px-1 bg-blue-700 text-white rounded-full text-[8px] font-bold leading-tight font-mono tabular-nums">
              {databaseWords.length}
            </span>
          )}
        </button>

        <button
          onClick={() => handleTabChange("artikulasi")}
          className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors ${
            activeTab === "artikulasi"
              ? "bg-teal-50 text-teal-800"
              : "text-slate-600"
          }`}
        >
          <Mic className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Bicara</span>
        </button>

        <button
          onClick={() => handleTabChange("kamus_sibi")}
          className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors ${
            activeTab === "kamus_sibi"
              ? "bg-purple-50 text-purple-700"
              : "text-slate-600"
          }`}
        >
          <Hand className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">SIBI</span>
        </button>

        <button
          onClick={() => handleTabChange("deteksi_isyarat")}
          className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors ${
            activeTab === "deteksi_isyarat"
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600"
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Tebak</span>
        </button>

        <button
          onClick={() => handleTabChange("kosa_kata_video")}
          className={`flex-1 min-w-[44px] min-h-[48px] py-1 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-black cursor-pointer transition-colors ${
            activeTab === "kosa_kata_video"
              ? "bg-rose-50 text-rose-700"
              : "text-slate-600"
          }`}
        >
          <Video className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Video</span>
        </button>
      </nav>
    </div>
  );
}
