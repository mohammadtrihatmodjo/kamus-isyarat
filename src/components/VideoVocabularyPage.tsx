import React, { useState, useEffect, useRef } from "react";
import {
  Video,
  Play,
  Plus,
  Search,
  Layers,
  Sparkles,
  Camera,
  Upload,
  RotateCcw,
  BookOpen,
  Filter,
  CheckCircle2,
  Trash2,
  Volume2,
  Eye,
  Info,
  Clock,
  FlipHorizontal,
  ChevronRight,
  Download,
  UploadCloud,
  Globe,
  RefreshCw,
} from "lucide-react";
import { VideoSignItem, SPOKCategory } from "../types";
import {
  PRESET_VIDEO_VOCABULARY,
  getMergedVideoVocabularies,
  saveCustomVideoItem,
  deleteCustomVideoItem,
  exportCustomVideosToJSON,
  importCustomVideosFromJSON,
} from "../utils/videoSignDatabase";
import { SibiVideoPlayer } from "./SibiVideoPlayer";
import { VideoRecorderModal } from "./VideoRecorderModal";
import { SpokSentenceBuilder } from "./SpokSentenceBuilder";
import { triggerHaptic, playPopSound, playSuccessSound } from "../utils/audioUtils";
import { splitIndonesianSyllables } from "../data/vocabularyBank";

interface VideoVocabularyPageProps {
  onPracticeWithCamera?: (letter: string) => void;
}

export const VideoVocabularyPage: React.FC<VideoVocabularyPageProps> = () => {
  // Sub-tabs: "spok_builder" | "dictionary_grid" | "add_new"
  const [activeSubTab, setActiveSubTab] = useState<"spok_builder" | "dictionary_grid" | "add_new">(
    "spok_builder"
  );

  const [vocabularies, setVocabularies] = useState<VideoSignItem[]>(PRESET_VIDEO_VOCABULARY);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSpokFilter, setSelectedSpokFilter] = useState<"ALL" | SPOKCategory | "CUSTOM">("ALL");

  // Selected item for modal detailed video preview
  const [previewItem, setPreviewItem] = useState<VideoSignItem | null>(null);

  // Recorder Modal state
  const [isRecorderOpen, setIsRecorderOpen] = useState<boolean>(false);
  const [recordingTargetItem, setRecordingTargetItem] = useState<VideoSignItem | null>(null);

  // File upload input ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTargetItem, setUploadTargetItem] = useState<VideoSignItem | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Form state for creating a brand new word
  const [newWord, setNewWord] = useState<string>("");
  const [newSyllables, setNewSyllables] = useState<string>("");
  const [newSpok, setNewSpok] = useState<SPOKCategory>("P");
  const [newTheme, setNewTheme] = useState<string>("Aktivitas");
  const [newGestureDesc, setNewGestureDesc] = useState<string>("");
  const [newLipGuide, setNewLipGuide] = useState<string>("");
  const [newVideoUrl, setNewVideoUrl] = useState<string | null>(null);
  const [newEmoji, setNewEmoji] = useState<string>("✨");
  const [formSuccessMsg, setFormSuccessMsg] = useState<string | null>(null);

  // Load vocabularies
  const loadData = async () => {
    setIsLoading(true);
    const items = await getMergedVideoVocabularies();
    setVocabularies(items);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };

    window.addEventListener("sibi_video_updated", handleUpdate);
    return () => {
      window.removeEventListener("sibi_video_updated", handleUpdate);
    };
  }, []);

  // Filtered Vocabularies
  const filteredVocabularies = vocabularies.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.kata.toLowerCase().includes(q) ||
      item.suku_kata.toLowerCase().includes(q) ||
      item.deskripsi_isyarat.toLowerCase().includes(q);

    let matchSpok = true;
    if (selectedSpokFilter === "CUSTOM") {
      matchSpok = !!item.is_custom;
    } else if (selectedSpokFilter !== "ALL") {
      matchSpok = item.spok === selectedSpokFilter;
    }

    return matchQuery && matchSpok;
  });

  // Handle Recording custom video
  const handleOpenRecorderFor = (item: VideoSignItem) => {
    setRecordingTargetItem(item);
    setIsRecorderOpen(true);
  };

  const handleSaveRecordedVideo = async (item: VideoSignItem, videoDataUrl: string) => {
    // If recorded from "Tambah Kosa Kata Baru" form:
    if (item.id === "temp-new") {
      setNewVideoUrl(videoDataUrl);
      playSuccessSound();
      setFormSuccessMsg("✓ Video kamera berhasil direkam & dipasang! Sekarang lengkapi rincian kata lalu klik Simpan.");
      setTimeout(() => setFormSuccessMsg(null), 5000);
      return;
    }

    const updated: VideoSignItem = {
      ...item,
      video_url: videoDataUrl,
      video_type: "custom_recorded",
      is_custom: true,
      created_at: Date.now(),
    };
    await saveCustomVideoItem(updated);
    playSuccessSound();
    await loadData();
  };

  // Handle Uploading custom video file
  const handleTriggerUploadFor = (item: VideoSignItem) => {
    setUploadTargetItem(item);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string;
      if (uploadTargetItem) {
        const updated: VideoSignItem = {
          ...uploadTargetItem,
          video_url: dataUrl,
          video_type: "custom_upload",
          is_custom: true,
          created_at: Date.now(),
        };
        await saveCustomVideoItem(updated);
        playSuccessSound();
        await loadData();
      } else {
        // Saved for the new word creation form
        setNewVideoUrl(dataUrl);
        setFormSuccessMsg("✓ Berkas video berhasil diunggah ke formulir! Silakan lengkapi kata lalu klik Simpan.");
        setTimeout(() => setFormSuccessMsg(null), 5000);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle Delete custom video / reset
  const handleDeleteCustom = async (item: VideoSignItem) => {
    if (confirm(`Hapus video kustom untuk kata "${item.kata}"?`)) {
      triggerHaptic(30);
      await deleteCustomVideoItem(item.id);
      await loadData();
    }
  };

  // Create brand new vocabulary item
  const handleCreateNewWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;

    triggerHaptic(50);
    playPopSound();

    const cleanWord = newWord.trim().toUpperCase();
    const cleanSyllables =
      newSyllables.trim() || splitIndonesianSyllables(cleanWord);

    const spokLabelMap: Record<SPOKCategory, string> = {
      S: "Subjek (Pelaku)",
      P: "Predikat (Aktivitas)",
      O: "Objek (Sasaran/Benda)",
      K: "Keterangan (Waktu/Tempat)",
    };

    const newItem: VideoSignItem = {
      id: `custom-${cleanWord.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      kata: cleanWord,
      suku_kata: cleanSyllables,
      spok: newSpok,
      spok_label: spokLabelMap[newSpok],
      kategori_tema: newTheme || "Kosa Kata Baru",
      emoji: newEmoji || "💡",
      deskripsi_isyarat:
        newGestureDesc.trim() ||
        `Peragakan isyarat SIBI untuk kata ${cleanWord} dengan gerakan tangan yang jelas dan tepat.`,
      panduan_bibir:
        newLipGuide.trim() ||
        `Bentuk bibir artikulasi mengikuti suku kata ${cleanSyllables}.`,
      video_url: newVideoUrl || undefined,
      video_type: newVideoUrl ? "custom_recorded" : "builtin_animated",
      gesture_preset: "pointing_chest",
      is_custom: true,
      created_at: Date.now(),
      duration_seconds: 2.5,
    };

    await saveCustomVideoItem(newItem);
    playSuccessSound();
    setFormSuccessMsg(`Kosa kata video "${cleanWord}" berhasil disimpan & dipublikasikan ke server!`);

    // Reset form
    setNewWord("");
    setNewSyllables("");
    setNewGestureDesc("");
    setNewLipGuide("");
    setNewVideoUrl(null);
    await loadData();

    // Redirect to dictionary grid after short delay so the user immediately sees their card!
    setTimeout(() => {
      setActiveSubTab("dictionary_grid");
      setSearchQuery(cleanWord);
    }, 700);

    setTimeout(() => setFormSuccessMsg(null), 5000);
  };

  // Backup & Import handlers
  const handleExportBackup = () => {
    triggerHaptic(30);
    playPopSound();
    exportCustomVideosToJSON(vocabularies);
  };

  const handleTriggerImport = () => {
    if (jsonFileInputRef.current) {
      jsonFileInputRef.current.value = "";
      jsonFileInputRef.current.click();
    }
  };

  const handleJsonFileImported = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const content = ev.target?.result as string;
      if (content) {
        setIsLoading(true);
        const count = await importCustomVideosFromJSON(content);
        await loadData();
        setIsLoading(false);
        playSuccessSound();
        setFormSuccessMsg(`Berhasil mengimpor & mempublikasikan ${count} video isyarat kustom!`);
        setTimeout(() => setFormSuccessMsg(null), 5000);
      }
    };
    reader.readAsText(file);
  };

  const handleManualSync = async () => {
    triggerHaptic(20);
    setIsSyncing(true);
    await loadData();
    setTimeout(() => setIsSyncing(false), 600);
    playSuccessSound();
  };

  return (
    <div className="w-full flex flex-col gap-5 animate-fadeIn">
      {/* HIDDEN FILE INPUT FOR VIDEO UPLOAD */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/ogg,video/quicktime"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* HIDDEN FILE INPUT FOR JSON BACKUP IMPORT */}
      <input
        ref={jsonFileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleJsonFileImported}
      />

      {/* PAGE BANNER HEADER */}
      <div className="w-full bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white rounded-3xl p-5 sm:p-6 border-2 border-blue-700 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 bg-yellow-400 text-slate-950 rounded-2xl flex items-center justify-center font-black shadow-inner flex-shrink-0">
            <Video className="w-7 h-7 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-black tracking-wider uppercase text-yellow-300">
                HALAMAN 6: KOSA KATA BERGERAK & KALIMAT SPOK
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Kosa Kata Video SIBI & Rangkai Kalimat
            </h2>
            <p className="text-xs text-blue-200 mt-0.5 font-medium max-w-xl">
              Video isyarat bergerak agar murid jelas memahami gerakan tangan. Guru & murid dapat merekam/mengunggah video sendiri, serta menggabungkan kosa kata dalam struktur SPOK.
            </p>
          </div>
        </div>

        {/* Quick Stats Pill */}
        <div className="flex items-center gap-2 bg-blue-950/70 p-2 rounded-2xl border border-blue-800 self-start sm:self-auto flex-shrink-0">
          <div className="px-3 py-1 bg-blue-800/80 rounded-xl text-center">
            <span className="block text-base font-black text-yellow-400">{vocabularies.length}</span>
            <span className="text-[9px] font-bold text-blue-200 uppercase">Kosa Kata</span>
          </div>
          <div className="px-3 py-1 bg-blue-800/80 rounded-xl text-center">
            <span className="block text-base font-black text-emerald-400">
              {vocabularies.filter((v) => v.is_custom).length}
            </span>
            <span className="text-[9px] font-bold text-blue-200 uppercase">Video Guru</span>
          </div>
        </div>
      </div>

      {/* SUB-NAVIGATION TABS (SPOK BUILDER | DICTIONARY GRID | ADD NEW VIDEO) */}
      <div className="w-full bg-white rounded-2xl p-1.5 border-2 border-blue-200 shadow-xs flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => {
              triggerHaptic(20);
              setActiveSubTab("spok_builder");
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === "spok_builder"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-700 hover:text-blue-900 hover:bg-slate-100"
            }`}
          >
            <Layers className="w-4 h-4 text-yellow-300" />
            <span>1. Susun Kalimat SPOK & Putar Video</span>
          </button>

          <button
            onClick={() => {
              triggerHaptic(20);
              setActiveSubTab("dictionary_grid");
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === "dictionary_grid"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-700 hover:text-blue-900 hover:bg-slate-100"
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-300" />
            <span>2. Koleksi Kosa Kata Video SIBI</span>
            <span className="px-1.5 py-0.2 bg-blue-800 text-white rounded-md text-[10px] font-bold">
              {vocabularies.length}
            </span>
          </button>
        </div>

        <button
          onClick={() => {
            triggerHaptic(20);
            setActiveSubTab("add_new");
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
            activeSubTab === "add_new"
              ? "bg-emerald-600 text-white border-emerald-700 shadow-sm"
              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200"
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>Tambah / Rekam Video Baru</span>
        </button>
      </div>

      {/* CLOUD SERVER SYNC & PUBLISHING STATUS BAR */}
      <div className="w-full bg-slate-900 text-white rounded-2xl p-3.5 border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-black text-white flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>Status Publikasi Video: Server Cloud Aktif & Siap Dibagikan</span>
            </span>
            <span className="text-[11px] text-slate-300">
              Video isyarat yang Anda buat disimpan langsung ke server. Murid yang membuka link aplikasi terpublikasi (Shared Link) dapat langsung melihat video Anda.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            title="Muat ulang video terbaru dari server"
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${isSyncing ? "animate-spin" : ""}`} />
            <span>{isSyncing ? "Menyinkronkan..." : "Sinkronkan Video"}</span>
          </button>

          <button
            onClick={handleExportBackup}
            title="Unduh cadangan berkas JSON video untuk disimpan di HP/Laptop"
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
          >
            <Download className="w-3.5 h-3.5 text-yellow-400" />
            <span>Cadangkan (.json)</span>
          </button>

          <button
            onClick={handleTriggerImport}
            title="Pulihkan koleksi video dari berkas JSON"
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
          >
            <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
            <span>Impor Cadangan</span>
          </button>
        </div>
      </div>

      {/* SUCCESS / FEEDBACK NOTIFICATION */}
      {formSuccessMsg && (
        <div className="w-full bg-emerald-600 text-white px-4 py-3 rounded-2xl flex items-center gap-2.5 text-xs font-black shadow-md animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{formSuccessMsg}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUB-TAB 1: SUSUN KALIMAT SPOK & PUTAR VIDEO BERURUTAN    */}
      {/* ========================================================= */}
      {activeSubTab === "spok_builder" && (
        <SpokSentenceBuilder
          vocabularies={vocabularies}
          onUploadCustomVideo={handleTriggerUploadFor}
          onRecordCustomVideo={handleOpenRecorderFor}
        />
      )}

      {/* ========================================================= */}
      {/* SUB-TAB 2: KOLEKSI KOSA KATA VIDEO SIBI (GRID & FILTER)   */}
      {/* ========================================================= */}
      {activeSubTab === "dictionary_grid" && (
        <div className="w-full flex flex-col gap-4">
          {/* SEARCH & SPOK FILTER BAR */}
          <div className="bg-white rounded-2xl p-3.5 border-2 border-blue-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kosa kata, suku kata, atau gerakan (cth: makan, saya, buku)..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* SPOK Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL", label: "Semua" },
                { id: "S", label: "S (Subjek)" },
                { id: "P", label: "P (Predikat)" },
                { id: "O", label: "O (Objek)" },
                { id: "K", label: "K (Keterangan)" },
                { id: "CUSTOM", label: "⭐ Video Guru" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    triggerHaptic(20);
                    setSelectedSpokFilter(f.id as any);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                    selectedSpokFilter === f.id
                      ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* VOCABULARY VIDEO CARDS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredVocabularies.map((item) => {
              const spokBadgeColor =
                item.spok === "S"
                  ? "bg-blue-600 text-white"
                  : item.spok === "P"
                  ? "bg-emerald-600 text-white"
                  : item.spok === "O"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-purple-600 text-white";

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl p-3.5 border-2 border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
                >
                  {/* Card Header: SPOK Role + Title */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider ${spokBadgeColor}`}
                      >
                        {item.spok} • {item.spok_label.split(" ")[0]}
                      </span>
                      {item.is_custom && (
                        <span className="text-[10px] font-black bg-yellow-400 text-slate-950 px-2 py-0.5 rounded-md">
                          Video Kustom
                        </span>
                      )}
                    </div>

                    <div className="text-lg font-black text-blue-950 flex items-center gap-1.5">
                      {item.emoji && <span className="text-base">{item.emoji}</span>}
                      <span>{item.kata}</span>
                    </div>

                    <div className="text-xs font-bold text-slate-500">
                      {item.suku_kata}
                    </div>
                  </div>

                  {/* MINI VIDEO PLAYER / PREVIEW */}
                  <div
                    onClick={() => setPreviewItem(item)}
                    className="relative aspect-video bg-slate-950 rounded-2xl overflow-hidden cursor-pointer border border-slate-800 flex items-center justify-center group-hover:ring-2 ring-blue-500/50 transition-all"
                  >
                    {item.video_url ? (
                      <video
                        src={item.video_url}
                        muted
                        loop
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-b from-slate-900 to-slate-950">
                        <Video className="w-8 h-8 text-yellow-400 mb-1 group-hover:scale-110 transition-transform" />
                        <span className="text-[11px] font-bold text-slate-300">
                          Video Gerak SIBI
                        </span>
                        <span className="text-[9px] text-slate-500">Klik untuk memutar</span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-all" />

                    <div className="absolute bottom-2 right-2 bg-blue-600/90 text-white p-1.5 rounded-xl shadow-md">
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </div>
                  </div>

                  {/* Description Snippet */}
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                    {item.deskripsi_isyarat}
                  </p>

                  {/* Card Bottom Actions */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                    <button
                      onClick={() => setPreviewItem(item)}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer flex-1 justify-center active:scale-95"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Buka Video</span>
                    </button>

                    <button
                      onClick={() => handleOpenRecorderFor(item)}
                      title="Rekam video isyarat sendiri dengan kamera"
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl transition-all cursor-pointer active:scale-95 border border-rose-200"
                    >
                      <Camera className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleTriggerUploadFor(item)}
                      title="Unggah berkas video (.mp4)"
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer active:scale-95 border border-slate-200"
                    >
                      <Upload className="w-4 h-4" />
                    </button>

                    {item.is_custom && (
                      <button
                        onClick={() => handleDeleteCustom(item)}
                        title="Hapus video kustom"
                        className="p-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-xl transition-all cursor-pointer active:scale-95"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredVocabularies.length === 0 && (
            <div className="bg-white rounded-3xl p-8 text-center border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-2">
              <Search className="w-10 h-10 text-slate-400 mb-1" />
              <h4 className="text-base font-black text-slate-800">
                Tidak ada kosa kata yang cocok
              </h4>
              <p className="text-xs text-slate-500">
                Coba ubah kata kunci pencarian atau tambah kosa kata baru.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* SUB-TAB 3: TAMBAH / REKAM KOSA KATA VIDEO BARU            */}
      {/* ========================================================= */}
      {activeSubTab === "add_new" && (
        <div className="w-full bg-white rounded-3xl p-5 sm:p-6 border-2 border-blue-200 shadow-sm flex flex-col gap-5">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 inline-block mb-1">
              Formulir Guru & Murid
            </span>
            <h3 className="text-lg sm:text-xl font-black text-blue-950 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Tambahkan Kosa Kata Isyarat SIBI Baru
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              Masukkan kata isyarat baru, tentukan kategori SPOK, dan tambahkan videonya lewat kamera atau unggahan berkas.
            </p>
          </div>

          {formSuccessMsg && (
            <div className="p-3.5 bg-emerald-100 border border-emerald-300 text-emerald-950 rounded-2xl flex items-center gap-2 text-xs font-bold animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{formSuccessMsg}</span>
            </div>
          )}

          <form onSubmit={handleCreateNewWord} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Word Name */}
              <div>
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                  Nama Kosa Kata (Huruf Kapital) *
                </label>
                <input
                  type="text"
                  required
                  value={newWord}
                  onChange={(e) => {
                    setNewWord(e.target.value);
                    if (!newSyllables) {
                      setNewSyllables(splitIndonesianSyllables(e.target.value));
                    }
                  }}
                  placeholder="Contoh: TERIMA KASIH, BERSAMA, GURU..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                />
              </div>

              {/* Syllables breakdown */}
              <div>
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                  Pemotongan Suku Kata
                </label>
                <input
                  type="text"
                  value={newSyllables}
                  onChange={(e) => setNewSyllables(e.target.value)}
                  placeholder="Contoh: Te - ri - ma Ka - sih"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* SPOK Category */}
              <div>
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                  Kategori SPOK *
                </label>
                <select
                  value={newSpok}
                  onChange={(e) => setNewSpok(e.target.value as SPOKCategory)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="S">S - Subjek (Pelaku: Saya, Kamu, Ibu...)</option>
                  <option value="P">P - Predikat (Aktivitas: Makan, Belajar...)</option>
                  <option value="O">O - Objek (Benda/Sasaran: Buku, Nasi...)</option>
                  <option value="K">K - Keterangan (Waktu/Tempat: Di Rumah...)</option>
                </select>
              </div>

              {/* Theme */}
              <div>
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                  Tema Kategori
                </label>
                <input
                  type="text"
                  value={newTheme}
                  onChange={(e) => setNewTheme(e.target.value)}
                  placeholder="Contoh: Sekolah, Rumah, Aktivitas"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Emoji Icon */}
              <div>
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                  Simbol / Emoji
                </label>
                <input
                  type="text"
                  value={newEmoji}
                  onChange={(e) => setNewEmoji(e.target.value)}
                  placeholder="Contoh: 🌟, 🤝, 📖"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                />
              </div>
            </div>

            {/* Gesture description */}
            <div>
              <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                Deskripsi Langkah Gerakan Isyarat SIBI *
              </label>
              <textarea
                rows={2}
                required
                value={newGestureDesc}
                onChange={(e) => setNewGestureDesc(e.target.value)}
                placeholder="Jelaskan bentuk tangan dan arah gerakannya agar murid dapat menirukan dengan mudah..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Lip shape guide */}
            <div>
              <label className="block text-xs font-black text-slate-800 uppercase tracking-wider mb-1.5">
                Panduan Bentuk Bibir & Artikulasi
              </label>
              <input
                type="text"
                value={newLipGuide}
                onChange={(e) => setNewLipGuide(e.target.value)}
                placeholder="Contoh: Bibir terbuka lebar lalu tersenyum mendatar..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Video Attachment Box */}
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-white flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-yellow-400 flex items-center gap-1.5">
                  <Video className="w-4 h-4" />
                  Rekam atau Unggah Video Kosa Kata
                </span>
                {newVideoUrl && (
                  <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-md font-bold">
                    ✓ Video Terpasang
                  </span>
                )}
              </div>

              {newVideoUrl ? (
                <div className="relative aspect-video max-w-sm rounded-xl overflow-hidden bg-black mx-auto">
                  <video
                    src={newVideoUrl}
                    autoPlay
                    loop
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setNewVideoUrl(null)}
                    className="absolute top-2 right-2 px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[10px] font-bold"
                  >
                    Hapus Video
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRecordingTargetItem({
                        id: "temp-new",
                        kata: newWord || "Kosa Kata Baru",
                        suku_kata: newSyllables,
                        spok: newSpok,
                        spok_label: "Baru",
                        kategori_tema: newTheme,
                        deskripsi_isyarat: newGestureDesc,
                        panduan_bibir: newLipGuide,
                      });
                      setIsRecorderOpen(true);
                    }}
                    className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-all shadow-md"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Rekam dengan Kamera</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUploadTargetItem(null); // will set newVideoUrl
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                        fileInputRef.current.click();
                      }
                    }}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-all shadow-md"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Unggah Berkas Video (.mp4 / .webm)</span>
                  </button>

                  <span className="text-[11px] text-slate-400">
                    *Bila tidak melampirkan video, aplikasi akan membuat animasi isyarat otomatis.
                  </span>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan Kosa Kata Video ke Database</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: DETAIL VIDEO VIEWER (When clicking on any word card in dictionary grid) */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-900 border-2 border-slate-700 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col animate-scaleUp">
            <div className="px-5 py-3.5 bg-slate-800 border-b border-slate-700 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <span className="text-base font-black flex items-center gap-1.5">
                  {previewItem.emoji && <span>{previewItem.emoji}</span>}
                  <span>Video Isyarat SIBI: {previewItem.kata}</span>
                </span>
                <span className="text-xs text-slate-400 font-bold">
                  ({previewItem.suku_kata})
                </span>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="p-4 sm:p-5">
              <SibiVideoPlayer
                item={previewItem}
                autoPlay={true}
                onUploadCustomVideo={handleTriggerUploadFor}
                onRecordCustomVideo={handleOpenRecorderFor}
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIDEO RECORDER */}
      <VideoRecorderModal
        isOpen={isRecorderOpen}
        onClose={() => {
          setIsRecorderOpen(false);
          setRecordingTargetItem(null);
        }}
        targetItem={recordingTargetItem}
        onSaveVideo={(item, dataUrl) => {
          if (item.id === "temp-new") {
            setNewVideoUrl(dataUrl);
          } else {
            handleSaveRecordedVideo(item, dataUrl);
          }
        }}
      />
    </div>
  );
};
