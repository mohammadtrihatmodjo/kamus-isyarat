import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Video,
  Play,
  Plus,
  Search,
  Layers,
  Sparkles,
  Camera,
  Upload,
  BookOpen,
  CheckCircle2,
  Trash2,
  Clock,
  FlipHorizontal,
  Download,
  UploadCloud,
  Globe,
  RefreshCw,
  Cloud,
  Loader2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
} from "lucide-react";
import { VideoSignItem, SPOKCategory } from "../types";
import {
  PRESET_VIDEO_VOCABULARY,
  VideoDisplaySettings,
  getCachedVideoDisplaySettings,
  fetchVideoDisplaySettings,
  saveVideoDisplaySettings,
  getMergedVideoVocabularies,
  computeEffectiveVideoVocabularies,
  isImageMediaUrl,
  getVideoPosterUrl,
  getVideoMp4FallbackUrl,
  preloadVideoAsset,
  saveCustomVideoItem,
  deleteCustomVideoItem,
  exportCustomVideosToJSON,
  importCustomVideosFromJSON,
  uploadVideoFile,
  fetchStorageConfig,
  StorageConfigInfo,
  syncAllLocalAssetsToCloud,
} from "../utils/videoSignDatabase";
import { SibiVideoPlayer } from "./SibiVideoPlayer";
import { SibiMotionCanvas } from "./SibiMotionCanvas";
import { VideoRecorderModal } from "./VideoRecorderModal";
import { SpokSentenceBuilder } from "./SpokSentenceBuilder";
import { CloudStorageConfigModal } from "./CloudStorageConfigModal";
import {
  triggerHaptic,
  playPopSound,
  playSuccessSound,
} from "../utils/audioUtils";
import { splitIndonesianSyllables } from "../data/vocabularyBank";
import { recordStudentActivity } from "../utils/studentProgress";
import confetti from "canvas-confetti";

interface VideoVocabularyPageProps {
  onPracticeWithCamera?: (letter: string) => void;
}

export const VideoVocabularyPage: React.FC<VideoVocabularyPageProps> = () => {
  // Default directly to "dictionary_grid" so user-created videos are immediately shown
  const [activeSubTab, setActiveSubTab] = useState<
    "dictionary_grid" | "spok_builder" | "add_new"
  >("dictionary_grid");

  // Initialize empty (never flash built-in animations before Cloud responds)
  const [rawVocabularies, setRawVocabularies] = useState<VideoSignItem[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);
  const [videoSettings, setVideoSettings] = useState<VideoDisplaySettings>(() =>
    getCachedVideoDisplaySettings()
  );

  // Cloud Storage & Online Database Configuration state
  const [isCloudConfigOpen, setIsCloudConfigOpen] = useState<boolean>(false);
  const [storageInfo, setStorageInfo] = useState<StorageConfigInfo | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgressMsg, setUploadProgressMsg] = useState<string | null>(
    null
  );
  const [newCloudProvider, setNewCloudProvider] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSpokFilter, setSelectedSpokFilter] = useState<
    "ALL" | SPOKCategory
  >("ALL");

  // Selected item for modal detailed video preview (rendered centered in viewport via Portal)
  const [previewItem, setPreviewItem] = useState<VideoSignItem | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  // Inline Delete Confirmation state (no browser confirm/alert)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Recorder Modal state
  const [isRecorderOpen, setIsRecorderOpen] = useState<boolean>(false);
  const [recordingTargetItem, setRecordingTargetItem] =
    useState<VideoSignItem | null>(null);

  // File upload input refs
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTargetItem, setUploadTargetItem] =
    useState<VideoSignItem | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Form state for creating or updating a word
  const [newWord, setNewWord] = useState<string>("");
  const [newSyllables, setNewSyllables] = useState<string>("");
  const [newSpok, setNewSpok] = useState<SPOKCategory>("P");
  const [newTheme, setNewTheme] = useState<string>("Aktivitas");
  const [newGestureDesc, setNewGestureDesc] = useState<string>("");
  const [newLipGuide, setNewLipGuide] = useState<string>("");
  const [newVideoUrl, setNewVideoUrl] = useState<string | null>(null);
  const [newEmoji, setNewEmoji] = useState<string>("✨");
  const [formSuccessMsg, setFormSuccessMsg] = useState<string | null>(null);
  const [errorBannerMsg, setErrorBannerMsg] = useState<string | null>(null);
  const [practiceSavedNotice, setPracticeSavedNotice] = useState<string | null>(
    null
  );

  const loadStorageConfig = async () => {
    const data = await fetchStorageConfig();
    if (data) setStorageInfo(data);
  };

  // Authoritative Cloud load for both videos & cross-device settings
  const loadData = async (showSpinner = false) => {
    if (showSpinner) setIsInitialLoading(true);
    try {
      const [items, settings] = await Promise.all([
        getMergedVideoVocabularies(),
        fetchVideoDisplaySettings(),
      ]);
      setRawVocabularies(items);
      setVideoSettings(settings);

      // Keep open preview modal synchronized with latest item state
      setPreviewItem((prev) => {
        if (!prev) return null;
        const refreshed = items.find(
          (it) =>
            it.id === prev.id ||
            it.kata.trim().toUpperCase() === prev.kata.trim().toUpperCase()
        );
        return refreshed || null;
      });

      return { items, settings };
    } finally {
      setIsInitialLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
    loadStorageConfig();

    const handleUpdate = () => {
      loadData(false);
      loadStorageConfig();
    };

    const handleSettingsEvent = (e: Event) => {
      const customEv = e as CustomEvent<VideoDisplaySettings>;
      if (customEv.detail) {
        setVideoSettings(customEv.detail);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        loadData(false);
        loadStorageConfig();
      }
    };

    window.addEventListener("sibi_video_updated", handleUpdate);
    window.addEventListener("sibi_video_settings_updated", handleSettingsEvent);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      window.removeEventListener("sibi_video_updated", handleUpdate);
      window.removeEventListener(
        "sibi_video_settings_updated",
        handleSettingsEvent
      );
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, []);

  // Update & sync settings across all devices via Cloud
  const handleUpdateCloudSettings = async (
    patch: Partial<VideoDisplaySettings>
  ) => {
    setVideoSettings((prev) => ({ ...prev, ...patch }));
    const synced = await saveVideoDisplaySettings(patch);
    setVideoSettings(synced);
  };

  // Compute effective list:
  // - Directly shows ONLY user-created videos (video_url present)
  // - Shows built-in animations ONLY if a user video was deleted (`deletedWords`) or if all user videos were deleted (or if teacher toggled animations on)
  const effectiveVocabularies = computeEffectiveVideoVocabularies(
    rawVocabularies,
    videoSettings
  );

  const userCreatedCount = rawVocabularies.filter((v) =>
    Boolean(v.video_url && v.video_url.trim())
  ).length;

  const fallbackAnimationCount = effectiveVocabularies.filter(
    (v) => !v.video_url || !v.video_url.trim()
  ).length;

  // Filtered Vocabularies for grid
  const filteredVocabularies = effectiveVocabularies.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.kata.toLowerCase().includes(q) ||
      item.suku_kata.toLowerCase().includes(q) ||
      item.deskripsi_isyarat.toLowerCase().includes(q);

    const matchSpok =
      selectedSpokFilter === "ALL" || item.spok === selectedSpokFilter;

    return matchQuery && matchSpok;
  });

  // Proactively warm poster & initial video bytes for top visible cards so first click is instant
  useEffect(() => {
    filteredVocabularies.slice(0, 6).forEach((item) => {
      if (item.video_url) {
        preloadVideoAsset(item.video_url);
      }
    });
  }, [filteredVocabularies.length, selectedSpokFilter]);

  // Lock background scroll & enable keyboard Esc / Left / Right when centered video modal is open
  useEffect(() => {
    if (!previewItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Preload adjacent videos for instant Prev/Next navigation
    const idx = filteredVocabularies.findIndex((v) => v.id === previewItem.id);
    if (idx >= 0) {
      const prevVid = filteredVocabularies[idx - 1];
      const nextVid = filteredVocabularies[idx + 1];
      if (prevVid?.video_url) preloadVideoAsset(prevVid.video_url);
      if (nextVid?.video_url) preloadVideoAsset(nextVid.video_url);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewItem(null);
      } else if (e.key === "ArrowRight" && idx >= 0 && idx < filteredVocabularies.length - 1) {
        setPreviewItem(filteredVocabularies[idx + 1]);
      } else if (e.key === "ArrowLeft" && idx > 0) {
        setPreviewItem(filteredVocabularies[idx - 1]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewItem, filteredVocabularies]);

  const handleOpenVideoCentered = (item: VideoSignItem) => {
    triggerHaptic(20);
    playPopSound();
    if (item.video_url) {
      preloadVideoAsset(item.video_url);
    }
    setPreviewItem(item);
  };

  const handleSpeakModalWord = (word: string) => {
    triggerHaptic(15);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word.toLowerCase());
      utterance.lang = "id-ID";
      utterance.rate = (videoSettings.defaultPlaybackSpeed || 1) <= 0.5 ? 0.7 : 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleCompleteVideoPractice = async (item: VideoSignItem) => {
    triggerHaptic(50);
    playSuccessSound();
    try {
      confetti({ particleCount: 35, spread: 60, origin: { y: 0.7 } });
    } catch {}

    await recordStudentActivity({
      targetWord: item.kata,
      activityType: "kosa_kata_video",
      kategori: item.kategori_tema || "Kosa Kata Video SIBI",
      skor: 92,
      status: "Sangat Bagus",
      bintang: 3,
      catatanDetail: `Murid menyelesaikan latihan isyarat video kata "${item.kata}" tema ${item.kategori_tema}.`,
      audioDurationSeconds: Math.round(item.duration_seconds || 3),
    });

    setPracticeSavedNotice(
      `Latihan video "${item.kata}" tersimpan. Selesaikan minimal 3x per tema untuk membuka sertifikat di Halaman Guru.`
    );
    setTimeout(() => setPracticeSavedNotice(null), 5000);
  };

  const handleOpenRecorderFor = (item: VideoSignItem) => {
    setErrorBannerMsg(null);
    setRecordingTargetItem(item);
    setIsRecorderOpen(true);
  };

  const handleSaveRecordedVideo = async (
    item: VideoSignItem,
    videoDataUrl: string,
    videoBlob?: Blob | null
  ) => {
    const targetWord =
      item.id === "temp-new"
        ? newWord.trim().toUpperCase() || "REKAMAN_SIBI"
        : item.kata;

    setIsUploading(true);
    setErrorBannerMsg(null);
    setUploadProgressMsg(
      `Mengunggah rekaman video "${targetWord}" ke Cloud Storage...`
    );
    triggerHaptic(30);

    try {
      let finalPublicUrl = videoDataUrl;
      let provider = "server_storage";

      if (videoBlob) {
        const uploadRes = await uploadVideoFile(videoBlob, targetWord);
        finalPublicUrl = uploadRes.publicUrl;
        provider = uploadRes.provider;
      } else if (videoDataUrl.startsWith("data:")) {
        const res = await fetch("/api/upload-video", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ videoDataUrl, kata: targetWord }),
        });
        const json = await res.json();
        if (json.success && json.publicUrl) {
          finalPublicUrl = json.publicUrl;
          provider = json.provider;
        }
      }

      if (item.id === "temp-new") {
        setNewVideoUrl(finalPublicUrl);
        setNewCloudProvider(provider);
        playSuccessSound();
        setFormSuccessMsg(
          `Rekaman video "${targetWord}" berhasil diunggah ke Cloud. Klik Simpan untuk mempublikasikan.`
        );
        setTimeout(() => setFormSuccessMsg(null), 6000);
        return;
      }

      const updated: VideoSignItem = {
        ...item,
        video_url: finalPublicUrl,
        video_type: "custom_recorded",
        cloud_provider: provider as any,
        is_custom: true,
        updated_at: Date.now(),
      };
      await saveCustomVideoItem(updated);
      playSuccessSound();
      await loadData(false);
      setFormSuccessMsg(
        `Video "${item.kata}" berhasil disimpan ke Cloud dan tersinkron di semua perangkat.`
      );
      setTimeout(() => setFormSuccessMsg(null), 6000);
    } catch (err: any) {
      console.error("Save recorded video error:", err);
      setErrorBannerMsg(
        `Gagal mengunggah rekaman ke Cloud: ${
          err.message || "Periksa koneksi internet Anda."
        }`
      );
    } finally {
      setIsUploading(false);
      setUploadProgressMsg(null);
    }
  };

  const handleTriggerUploadFor = (item: VideoSignItem) => {
    setErrorBannerMsg(null);
    setUploadTargetItem(item);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const targetWord = uploadTargetItem
      ? uploadTargetItem.kata
      : newWord.trim().toUpperCase() || "KOSAKATA_SIBI";

    setIsUploading(true);
    setErrorBannerMsg(null);
    setUploadProgressMsg(
      `Sedang mengunggah berkas video "${targetWord}" ke Cloud Storage...`
    );
    triggerHaptic(30);

    try {
      const uploadRes = await uploadVideoFile(file, targetWord);

      if (uploadRes && uploadRes.publicUrl) {
        if (uploadTargetItem) {
          const updated: VideoSignItem = {
            ...uploadTargetItem,
            video_url: uploadRes.publicUrl,
            video_type: "custom_upload",
            cloud_provider: uploadRes.provider as any,
            is_custom: true,
            updated_at: Date.now(),
          };
          await saveCustomVideoItem(updated);
          playSuccessSound();
          await loadData(false);
          setFormSuccessMsg(
            `Video "${targetWord}" berhasil disimpan di Cloud dan langsung tampil di semua perangkat.`
          );
        } else {
          setNewVideoUrl(uploadRes.publicUrl);
          setNewCloudProvider(uploadRes.provider);
          playSuccessSound();
          setFormSuccessMsg(
            `Berkas video berhasil diunggah ke Cloud. Lengkapi form lalu klik Simpan.`
          );
        }
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      setErrorBannerMsg(
        `Gagal mengunggah video ke Cloud: ${
          err.message || "Pastikan koneksi internet aktif."
        }`
      );
    } finally {
      setIsUploading(false);
      setUploadProgressMsg(null);
      setUploadTargetItem(null);
      setTimeout(() => setFormSuccessMsg(null), 6000);
    }
  };

  // Delete user video across all devices; preset words automatically fall back to built-in animation
  const handleExecuteDeleteCustom = async (item: VideoSignItem) => {
    triggerHaptic(30);
    setDeletingId(item.id);
    setErrorBannerMsg(null);
    try {
      const isPresetWord = PRESET_VIDEO_VOCABULARY.some(
        (p) =>
          p.id === item.id ||
          p.kata.trim().toUpperCase() === item.kata.trim().toUpperCase()
      );
      await deleteCustomVideoItem(item.id, item.kata);
      await loadData(false);
      setConfirmDeleteId(null);
      setFormSuccessMsg(
        isPresetWord
          ? `Video buatan Anda untuk "${item.kata}" telah dihapus dari Cloud. Menampilkan animasi cadangan di semua perangkat.`
          : `Kosa kata video "${item.kata}" telah dihapus dari Cloud di semua perangkat.`
      );
      setTimeout(() => setFormSuccessMsg(null), 6000);
    } catch (err: any) {
      setErrorBannerMsg(
        `Gagal menghapus video "${item.kata}": ${err.message || "Coba lagi."}`
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handlePrefillPresetWord = (preset: VideoSignItem) => {
    triggerHaptic(20);
    playPopSound();
    setNewWord(preset.kata);
    setNewSyllables(preset.suku_kata);
    setNewSpok(preset.spok);
    setNewTheme(preset.kategori_tema);
    setNewEmoji(preset.emoji || "✨");
    setNewGestureDesc(preset.deskripsi_isyarat);
    setNewLipGuide(preset.panduan_bibir);
  };

  const handleCreateNewWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;

    if (!newVideoUrl) {
      setErrorBannerMsg(
        "Silakan rekam dengan kamera atau unggah berkas video terlebih dahulu sebelum menyimpan."
      );
      return;
    }

    triggerHaptic(50);
    playPopSound();
    setErrorBannerMsg(null);

    const cleanWord = newWord.trim().toUpperCase();
    const matchingPreset = PRESET_VIDEO_VOCABULARY.find(
      (p) => p.kata.trim().toUpperCase() === cleanWord
    );

    const cleanSyllables =
      newSyllables.trim() ||
      matchingPreset?.suku_kata ||
      splitIndonesianSyllables(cleanWord);

    const spokLabelMap: Record<SPOKCategory, string> = {
      S: "Subjek (Pelaku)",
      P: "Predikat (Aktivitas)",
      O: "Objek (Sasaran/Benda)",
      K: "Keterangan (Waktu/Tempat)",
    };

    const activeProvider =
      (newCloudProvider as any) ||
      (storageInfo?.activeProvider as any) ||
      "server_storage";

    const newItem: VideoSignItem = {
      id:
        matchingPreset?.id ||
        `custom-${cleanWord.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      kata: cleanWord,
      suku_kata: cleanSyllables,
      spok: matchingPreset?.spok || newSpok,
      spok_label: matchingPreset?.spok_label || spokLabelMap[newSpok],
      kategori_tema: newTheme || matchingPreset?.kategori_tema || "Kosa Kata Baru",
      emoji: newEmoji || matchingPreset?.emoji || "💡",
      deskripsi_isyarat:
        newGestureDesc.trim() ||
        matchingPreset?.deskripsi_isyarat ||
        `Peragakan isyarat SIBI untuk kata ${cleanWord} dengan gerakan tangan yang jelas dan tepat.`,
      panduan_bibir:
        newLipGuide.trim() ||
        matchingPreset?.panduan_bibir ||
        `Bentuk bibir artikulasi mengikuti suku kata ${cleanSyllables}.`,
      video_url: newVideoUrl,
      video_type: "custom_recorded",
      cloud_provider: activeProvider,
      gesture_preset: matchingPreset?.gesture_preset || "pointing_chest",
      is_custom: true,
      created_at: Date.now(),
      updated_at: Date.now(),
    };

    await saveCustomVideoItem(newItem);
    playSuccessSound();
    setFormSuccessMsg(
      `Video kosa kata "${cleanWord}" berhasil disimpan ke Cloud & langsung tampil di semua perangkat!`
    );

    setNewWord("");
    setNewSyllables("");
    setNewGestureDesc("");
    setNewLipGuide("");
    setNewVideoUrl(null);
    await loadData(false);

    setTimeout(() => {
      setActiveSubTab("dictionary_grid");
      setSearchQuery("");
    }, 500);

    setTimeout(() => setFormSuccessMsg(null), 5000);
  };

  const handleExportBackup = () => {
    triggerHaptic(30);
    playPopSound();
    exportCustomVideosToJSON(rawVocabularies);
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
        setIsInitialLoading(true);
        const count = await importCustomVideosFromJSON(content);
        await loadData(false);
        setIsInitialLoading(false);
        playSuccessSound();
        setFormSuccessMsg(
          `Berhasil mengimpor & menyinkronkan ${count} video isyarat ke Cloud!`
        );
        setTimeout(() => setFormSuccessMsg(null), 5000);
      }
    };
    reader.readAsText(file);
  };

  const handleManualSync = async () => {
    triggerHaptic(20);
    setIsSyncing(true);
    setErrorBannerMsg(null);
    setFormSuccessMsg(
      "Menyinkronkan video & pengaturan lintas perangkat dengan Cloud..."
    );
    try {
      const res = await syncAllLocalAssetsToCloud();
      await loadData(false);
      await loadStorageConfig();
      playSuccessSound();
      setFormSuccessMsg(res.message);
    } catch {
      await loadData(false);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setFormSuccessMsg(null), 6000);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4 sm:gap-5 animate-fadeIn">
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

      {/* PAGE HEADER */}
      <div className="w-full bg-blue-950 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-blue-800 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-amber-400 text-slate-950 rounded-xl sm:rounded-2xl flex items-center justify-center font-black shrink-0">
            <Video className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-amber-300 truncate">
              Koleksi Video Isyarat SIBI · Sinkron Cloud Semua Perangkat
            </div>
            <h2 className="text-base sm:text-2xl font-black text-white tracking-tight leading-snug">
              Kosa Kata Video &amp; Kalimat SPOK
            </h2>
            <p className="text-[11px] sm:text-xs text-blue-200 mt-0.5 font-medium max-w-xl leading-relaxed">
              Langsung menampilkan video asli yang sudah Anda buat. Animasi cadangan hanya tampil apabila video Anda dihapus.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-blue-100 bg-blue-900/60 px-3.5 py-2 rounded-xl border border-blue-800 self-start sm:self-auto shrink-0">
          <div>
            <span className="font-black text-emerald-400 text-sm sm:text-base">
              {userCreatedCount}
            </span>{" "}
            <span className="font-sans text-[11px] text-blue-200">
              Video Saya
            </span>
          </div>
          {fallbackAnimationCount > 0 && (
            <>
              <span aria-hidden="true" className="text-blue-600">
                ·
              </span>
              <div>
                <span className="font-black text-amber-300 text-sm sm:text-base">
                  {fallbackAnimationCount}
                </span>{" "}
                <span className="font-sans text-[11px] text-blue-200">
                  Animasi Cadangan
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* SUB-NAVIGATION TABS & CLOUD-SYNCED SETTINGS BAR */}
      <div className="w-full bg-white rounded-2xl p-2 sm:p-3 border border-blue-200 shadow-2xs flex flex-col gap-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {/* Sub-tabs: 1. Koleksi Video (Default) | 2. Kalimat SPOK | Tambah Video */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => {
                triggerHaptic(20);
                setActiveSubTab("dictionary_grid");
              }}
              className={`px-3 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeSubTab === "dictionary_grid"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-700 hover:text-blue-900"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                1. Koleksi Video ({effectiveVocabularies.length})
              </span>
            </button>

            <button
              onClick={() => {
                triggerHaptic(20);
                setActiveSubTab("spok_builder");
              }}
              className={`px-3 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeSubTab === "spok_builder"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-700 hover:text-blue-900"
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">2. Kalimat SPOK</span>
            </button>
          </div>

          <button
            onClick={() => {
              triggerHaptic(20);
              setActiveSubTab("add_new");
            }}
            className={`w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
              activeSubTab === "add_new"
                ? "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200"
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tambah / Rekam Video Baru</span>
          </button>
        </div>

        {/* CROSS-DEVICE SYNCED DISPLAY & PLAYER SETTINGS */}
        <div className="pt-2 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Display Mode Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                onClick={() => {
                  triggerHaptic(15);
                  handleUpdateCloudSettings({ showOnlyCustomVideos: true });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  videoSettings.showOnlyCustomVideos
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Hanya tampilkan video buatan Anda; animasi tampil otomatis hanya jika video dihapus"
              >
                Video Saya Saja
              </button>
              <button
                onClick={() => {
                  triggerHaptic(15);
                  handleUpdateCloudSettings({ showOnlyCustomVideos: false });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  !videoSettings.showOnlyCustomVideos
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Tampilkan juga animasi untuk kata yang belum memiliki video"
              >
                Semua (+ Animasi)
              </button>
            </div>

            {/* Default Speed Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
              {[0.5, 0.75, 1.0].map((spd) => (
                <button
                  key={spd}
                  onClick={() => {
                    triggerHaptic(15);
                    handleUpdateCloudSettings({ defaultPlaybackSpeed: spd });
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    videoSettings.defaultPlaybackSpeed === spd
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {/* Default Mirror Toggle */}
            <button
              onClick={() => {
                triggerHaptic(15);
                handleUpdateCloudSettings({
                  defaultMirrored: !videoSettings.defaultMirrored,
                });
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                videoSettings.defaultMirrored
                  ? "bg-blue-600 text-white border-blue-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
              title="Pengaturan cermin disinkronkan ke semua perangkat"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>Cermin {videoSettings.defaultMirrored ? "Aktif" : "Mati"}</span>
            </button>
          </div>

          {/* Cloud Sync & Backup Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 flex items-center gap-1 mr-1">
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {storageInfo?.activeProvider === "cloudinary"
                  ? "Cloudinary Aktif"
                  : storageInfo?.activeProvider === "supabase"
                  ? "Supabase Aktif"
                  : "Cloud Server Aktif"}
              </span>
            </span>

            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
              title="Muat & sinkronkan ulang data Cloud di semua perangkat"
            >
              <RefreshCw
                className={`w-3 h-3 text-emerald-400 ${
                  isSyncing ? "animate-spin" : ""
                }`}
              />
              <span>{isSyncing ? "Sinkron..." : "Sinkron Cloud"}</span>
            </button>

            <button
              onClick={() => {
                triggerHaptic(20);
                setIsCloudConfigOpen(true);
              }}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer border border-slate-200"
              title="Info konfigurasi Cloud"
            >
              <Cloud className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden sm:inline">Info Cloud</span>
            </button>

            <button
              onClick={handleExportBackup}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer border border-slate-200"
              title="Unduh cadangan JSON"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleTriggerImport}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer border border-slate-200"
              title="Impor cadangan JSON"
            >
              <UploadCloud className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ERROR NOTIFICATION BANNER */}
      {errorBannerMsg && (
        <div className="w-full bg-rose-50 border border-rose-300 text-rose-900 px-4 py-3 rounded-2xl flex items-center justify-between gap-2.5 text-xs font-bold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorBannerMsg}</span>
          </div>
          <button
            onClick={() => setErrorBannerMsg(null)}
            className="p-1 hover:bg-rose-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUCCESS / FEEDBACK NOTIFICATION */}
      {formSuccessMsg && (
        <div className="w-full bg-emerald-600 text-white px-4 py-3 rounded-2xl flex items-center gap-2.5 text-xs font-black shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{formSuccessMsg}</span>
        </div>
      )}

      {/* INITIAL CLOUD LOADING STATE (Prevents flashing built-in animations!) */}
      {isInitialLoading ? (
        <div className="w-full bg-white rounded-3xl p-10 border border-blue-200 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <div className="text-sm font-black text-blue-950">
            Memuat Koleksi Video Anda dari Cloud...
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Menyinkronkan video buatan Anda dan pengaturan pemutar agar sama persis di semua perangkat.
          </p>
        </div>
      ) : (
        <>
          {/* Notice when ALL user videos have been deleted so built-in animations are shown */}
          {userCreatedCount === 0 && (
            <div className="w-full bg-amber-50 border border-amber-300 text-amber-950 px-4 py-3 rounded-2xl text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Belum ada video buatan Anda (atau semua video telah dihapus) — menampilkan animasi isyarat cadangan secara otomatis.
              </span>
              <button
                onClick={() => setActiveSubTab("add_new")}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black cursor-pointer shrink-0 self-start sm:self-auto"
              >
                + Buat Video Pertama
              </button>
            </div>
          )}

          {/* ========================================================= */}
          {/* SUB-TAB 1: KOLEKSI KOSA KATA VIDEO (DEFAULT)              */}
          {/* ========================================================= */}
          {activeSubTab === "dictionary_grid" && (
            <div className="w-full flex flex-col gap-4">
              {/* SEARCH & SPOK FILTER BAR */}
              <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-blue-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari kosa kata atau gerakan (cth: makan, saya, buku)..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
                  {[
                    { id: "ALL", label: "Semua" },
                    { id: "S", label: "S · Subjek" },
                    { id: "P", label: "P · Predikat" },
                    { id: "O", label: "O · Objek" },
                    { id: "K", label: "K · Keterangan" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        triggerHaptic(20);
                        setSelectedSpokFilter(f.id as any);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedSpokFilter === f.id
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "text-slate-700 hover:text-slate-950"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* VOCABULARY VIDEO CARDS GRID (Instant Poster Thumbnails + Single Hover Preview) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {filteredVocabularies.map((item) => {
                  const hasRealVideo = Boolean(
                    item.video_url && item.video_url.trim()
                  );
                  const isImg = isImageMediaUrl(item.video_url);
                  const posterUrl = getVideoPosterUrl(item.video_url);
                  const mp4Fallback = getVideoMp4FallbackUrl(item.video_url);
                  const isHovered = hoveredCardId === item.id;
                  const spokShort =
                    (item.spok_label || "").split(" ")[0] || item.spok;

                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => {
                        setHoveredCardId(item.id);
                        if (item.video_url) preloadVideoAsset(item.video_url);
                      }}
                      onMouseLeave={() => {
                        setHoveredCardId((prev) =>
                          prev === item.id ? null : prev
                        );
                      }}
                      onTouchStart={() => {
                        if (item.video_url) preloadVideoAsset(item.video_url);
                      }}
                      className="bg-white rounded-2xl sm:rounded-3xl p-3.5 border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-2.5 group"
                    >
                      {/* Card Header: Clean Unboxed Kicker + Word Title */}
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 mb-1">
                          <span>
                            <strong className="text-blue-700">
                              {item.spok}
                            </strong>{" "}
                            · {spokShort}
                          </span>
                          <span
                            className={
                              hasRealVideo
                                ? "text-emerald-700 font-bold"
                                : "text-amber-700 font-semibold"
                            }
                          >
                            {hasRealVideo ? "Video Saya" : "Animasi Cadangan"}
                          </span>
                        </div>

                        <div className="text-base sm:text-lg font-black text-blue-950 flex items-center gap-1.5">
                          {item.emoji && (
                            <span className="text-base">{item.emoji}</span>
                          )}
                          <span>{item.kata}</span>
                        </div>

                        <div className="text-xs font-semibold text-slate-500">
                          {item.suku_kata}
                        </div>
                      </div>

                      {/* INSTANT POSTER THUMBNAIL + HOVER PREVIEW (Zero Black Screen, Zero Mobile Decoder Overload) */}
                      <div
                        onPointerDown={() => {
                          if (item.video_url) preloadVideoAsset(item.video_url);
                        }}
                        onClick={() => handleOpenVideoCentered(item)}
                        className="relative aspect-video bg-slate-800 rounded-2xl overflow-hidden cursor-pointer border border-slate-300 flex items-center justify-center group-hover:ring-2 ring-blue-500/60 transition-all"
                      >
                        {hasRealVideo ? (
                          isImg ? (
                            <img
                              src={item.video_url}
                              alt={`Isyarat ${item.kata}`}
                              loading="eager"
                              decoding="async"
                              className={`w-full h-full object-contain bg-slate-900 ${
                                videoSettings.defaultMirrored
                                  ? "scale-x-[-1]"
                                  : ""
                              }`}
                            />
                          ) : (
                            <>
                              {posterUrl ? (
                                <img
                                  src={posterUrl}
                                  alt={`Video Isyarat ${item.kata}`}
                                  loading="eager"
                                  decoding="async"
                                  className={`w-full h-full object-cover ${
                                    videoSettings.defaultMirrored
                                      ? "scale-x-[-1]"
                                      : ""
                                  }`}
                                />
                              ) : (
                                <video
                                  src={`${item.video_url}#t=0.1`}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className={`w-full h-full object-cover ${
                                    videoSettings.defaultMirrored
                                      ? "scale-x-[-1]"
                                      : ""
                                  }`}
                                />
                              )}

                              {/* Mount at most ONE live preview decoder when hovered on desktop */}
                              {isHovered && (
                                <video
                                  poster={posterUrl || undefined}
                                  muted
                                  loop
                                  autoPlay
                                  playsInline
                                  preload="auto"
                                  onLoadedMetadata={(ev) => {
                                    ev.currentTarget.playbackRate =
                                      videoSettings.defaultPlaybackSpeed || 1.0;
                                  }}
                                  className={`absolute inset-0 w-full h-full object-cover ${
                                    videoSettings.defaultMirrored
                                      ? "scale-x-[-1]"
                                      : ""
                                  }`}
                                >
                                  <source src={item.video_url} />
                                  {mp4Fallback && (
                                    <source src={mp4Fallback} type="video/mp4" />
                                  )}
                                </video>
                              )}
                            </>
                          )
                        ) : (
                          <SibiMotionCanvas
                            gesturePreset={item.gesture_preset}
                            word={item.kata}
                            syllables={item.suku_kata}
                            isPlaying={isHovered}
                            speed={videoSettings.defaultPlaybackSpeed || 1.0}
                            isMirrored={videoSettings.defaultMirrored}
                            className="w-full h-full object-contain"
                          />
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute bottom-2 right-2 bg-blue-600 group-hover:bg-blue-500 text-white px-2.5 py-1.5 rounded-xl shadow-md flex items-center gap-1 text-[11px] font-black transition-transform group-hover:scale-105">
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Putar</span>
                        </div>
                      </div>

                      {/* Description Snippet */}
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {item.deskripsi_isyarat}
                      </p>

                      {/* Card Bottom Actions / Inline Delete Confirmation */}
                      {confirmDeleteId === item.id ? (
                        <div className="pt-2 border-t border-rose-100 flex items-center justify-between gap-1.5 bg-rose-50/70 -mx-1 px-2 py-1.5 rounded-xl">
                          <span className="text-[11px] font-bold text-rose-900 truncate">
                            Hapus video &ldquo;{item.kata}&rdquo;?
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              disabled={deletingId === item.id}
                              onClick={() => handleExecuteDeleteCustom(item)}
                              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-black cursor-pointer"
                            >
                              {deletingId === item.id ? "..." : "Ya"}
                            </button>
                            <button
                              disabled={deletingId === item.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                          <button
                            onPointerDown={() => {
                              if (item.video_url)
                                preloadVideoAsset(item.video_url);
                            }}
                            onClick={() => handleOpenVideoCentered(item)}
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer flex-1 justify-center active:scale-95"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Putar Video</span>
                          </button>

                          <button
                            onClick={() => handleOpenRecorderFor(item)}
                            title="Rekam video isyarat dengan kamera"
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl transition-all cursor-pointer active:scale-95 border border-rose-200"
                          >
                            <Camera className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleTriggerUploadFor(item)}
                            title="Unggah berkas video"
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer active:scale-95 border border-slate-200"
                          >
                            <Upload className="w-4 h-4" />
                          </button>

                          {hasRealVideo && (
                            <button
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="Hapus video buatan Anda"
                              className="p-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-xl transition-all cursor-pointer active:scale-95"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredVocabularies.length === 0 && (
                <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-300 flex flex-col items-center justify-center gap-2">
                  <Search className="w-8 h-8 text-slate-400 mb-1" />
                  <h4 className="text-base font-black text-slate-800">
                    Tidak ada video kosa kata yang cocok
                  </h4>
                  <p className="text-xs text-slate-500">
                    Coba ubah kata kunci pencarian atau filter kategori SPOK.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* SUB-TAB 2: SUSUN KALIMAT SPOK & PUTAR VIDEO BERURUTAN    */}
          {/* ========================================================= */}
          {activeSubTab === "spok_builder" && (
            <SpokSentenceBuilder
              vocabularies={effectiveVocabularies}
              defaultSpeed={videoSettings.defaultPlaybackSpeed}
              defaultMirrored={videoSettings.defaultMirrored}
              onSettingsChange={handleUpdateCloudSettings}
              onUploadCustomVideo={handleTriggerUploadFor}
              onRecordCustomVideo={handleOpenRecorderFor}
              onDeleteCustomVideo={handleExecuteDeleteCustom}
            />
          )}

          {/* ========================================================= */}
          {/* SUB-TAB 3: TAMBAH / REKAM KOSA KATA VIDEO BARU            */}
          {/* ========================================================= */}
          {activeSubTab === "add_new" && (
            <div className="w-full bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-blue-200 shadow-2xs flex flex-col gap-5">
              <div>
                <div className="text-[11px] font-bold text-emerald-700 mb-0.5">
                  Formulir Video Isyarat SIBI · Tersimpan Otomatis di Cloud
                </div>
                <h3 className="text-lg sm:text-xl font-black text-blue-950 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-600" />
                  <span>Tambahkan atau Rekam Ulang Video Kosa Kata</span>
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Rekam dengan kamera atau unggah berkas video. Video langsung tampil di semua perangkat tanpa animasi bawaan.
                </p>
              </div>

              {/* Quick Picker for Preset Words */}
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 flex flex-col gap-2">
                <span className="text-[11px] font-bold text-slate-700">
                  Isi Cepat dari Daftar Kata Dasar SIBI (Opsional):
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {PRESET_VIDEO_VOCABULARY.map((preset) => {
                    const existingMerged = rawVocabularies.find(
                      (r) => r.id === preset.id
                    );
                    const alreadyHasVideo = Boolean(existingMerged?.video_url);
                    return (
                      <button
                        type="button"
                        key={preset.id}
                        onClick={() => handlePrefillPresetWord(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          newWord.trim().toUpperCase() === preset.kata
                            ? "bg-blue-600 text-white border-blue-700"
                            : alreadyHasVideo
                            ? "bg-white hover:bg-blue-50 text-slate-700 border-slate-200"
                            : "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300"
                        }`}
                      >
                        {preset.kata} {!alreadyHasVideo ? "(Belum Ada Video)" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleCreateNewWord} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1.5">
                      Nama Kosa Kata *
                    </label>
                    <input
                      type="text"
                      required
                      value={newWord}
                      onChange={(e) => {
                        setNewWord(e.target.value);
                        setNewSyllables(
                          splitIndonesianSyllables(e.target.value)
                        );
                      }}
                      placeholder="Contoh: TERIMA KASIH, MIE, GURU..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1.5">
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
                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1.5">
                      Kategori SPOK *
                    </label>
                    <select
                      value={newSpok}
                      onChange={(e) =>
                        setNewSpok(e.target.value as SPOKCategory)
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="S">S - Subjek (Pelaku)</option>
                      <option value="P">P - Predikat (Aktivitas)</option>
                      <option value="O">O - Objek (Benda/Sasaran)</option>
                      <option value="K">K - Keterangan (Waktu/Tempat)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1.5">
                      Tema Kategori
                    </label>
                    <input
                      type="text"
                      value={newTheme}
                      onChange={(e) => setNewTheme(e.target.value)}
                      placeholder="Contoh: Sekolah, Makanan, Aktivitas"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-800 mb-1.5">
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

                <div>
                  <label className="block text-xs font-black text-slate-800 mb-1.5">
                    Deskripsi Langkah Gerakan Isyarat SIBI *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newGestureDesc}
                    onChange={(e) => setNewGestureDesc(e.target.value)}
                    placeholder="Jelaskan bentuk tangan dan arah gerakannya agar murid mudah menirukan..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-800 mb-1.5">
                    Panduan Bentuk Bibir &amp; Artikulasi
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
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Video className="w-4 h-4" />
                      <span>Rekam atau Unggah Video Asli *</span>
                    </span>
                    {newVideoUrl && (
                      <span className="text-[11px] text-emerald-400 font-bold">
                        Video Terpasang
                      </span>
                    )}
                  </div>

                  {newVideoUrl ? (
                    <div className="relative aspect-video max-w-sm rounded-xl overflow-hidden bg-black mx-auto">
                      {isImageMediaUrl(newVideoUrl) ? (
                        <img
                          src={newVideoUrl}
                          alt="Pratinjau"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <video
                          src={newVideoUrl}
                          autoPlay
                          loop
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setNewVideoUrl(null)}
                        className="absolute top-2 right-2 px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Ganti Video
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
                        className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-all"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Rekam dengan Kamera</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setUploadTargetItem(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                            fileInputRef.current.click();
                          }
                        }}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-all"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Unggah Berkas Video (.mp4 / .webm)</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Simpan Video Kosa Kata ke Cloud</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      {/* PORTAL MODAL: VIEWPORT-CENTERED READY VIDEO VIEWER (Zero Scrolling / Zero Black Background) */}
      {previewItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setPreviewItem(null)}
            className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-slate-700 rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[94dvh] my-auto shadow-2xl flex flex-col overflow-hidden animate-scaleUp"
            >
              {/* Compact Single Modal Header with Word, Audio, Prev/Next, Close */}
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 bg-slate-800 border-b border-slate-700 flex items-center justify-between gap-2 text-white shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-slate-400">
                    <span className="text-amber-300 font-bold">
                      {previewItem.spok} ·{" "}
                      {(previewItem.spok_label || "").split(" ")[0] ||
                        previewItem.spok}
                    </span>
                    {previewItem.suku_kata && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{previewItem.suku_kata}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        previewItem.video_url
                          ? "text-emerald-400 font-bold"
                          : "text-amber-300"
                      }
                    >
                      {previewItem.video_url ? "Video Saya" : "Animasi Cadangan"}
                    </span>
                  </div>
                  <div className="text-base sm:text-xl font-black text-white flex items-center gap-1.5 truncate">
                    {previewItem.emoji && <span>{previewItem.emoji}</span>}
                    <span className="truncate">{previewItem.kata}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleSpeakModalWord(previewItem.kata)}
                    title="Dengarkan Suara Kata"
                    className="p-2 bg-slate-700 hover:bg-slate-600 text-amber-300 rounded-xl transition-all cursor-pointer active:scale-95"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>

                  {(() => {
                    const currentIdx = filteredVocabularies.findIndex(
                      (v) => v.id === previewItem.id
                    );
                    if (currentIdx < 0 || filteredVocabularies.length <= 1)
                      return null;
                    return (
                      <div className="flex items-center gap-1">
                        <button
                          disabled={currentIdx === 0}
                          onClick={() =>
                            handleOpenVideoCentered(
                              filteredVocabularies[currentIdx - 1]
                            )
                          }
                          title="Video Sebelumnya"
                          className="p-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-200 rounded-xl transition-all cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          disabled={
                            currentIdx >= filteredVocabularies.length - 1
                          }
                          onClick={() =>
                            handleOpenVideoCentered(
                              filteredVocabularies[currentIdx + 1]
                            )
                          }
                          title="Video Berikutnya"
                          className="p-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-200 rounded-xl transition-all cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })()}

                  <button
                    onClick={() => setPreviewItem(null)}
                    className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">Tutup</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Body with Video Immediately First & Centered */}
              <div className="p-2.5 sm:p-4 space-y-2.5 overflow-y-auto">
                <SibiVideoPlayer
                  item={previewItem}
                  autoPlay={true}
                  hideHeader={true}
                  defaultSpeed={videoSettings.defaultPlaybackSpeed}
                  defaultMirrored={videoSettings.defaultMirrored}
                  onSettingsChange={handleUpdateCloudSettings}
                  onUploadCustomVideo={handleTriggerUploadFor}
                  onRecordCustomVideo={handleOpenRecorderFor}
                  onDeleteCustomVideo={handleExecuteDeleteCustom}
                />

                {practiceSavedNotice && (
                  <div className="p-2.5 bg-emerald-950/90 border border-emerald-500 rounded-2xl text-xs font-bold text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{practiceSavedNotice}</span>
                  </div>
                )}

                <div className="bg-slate-800/80 border border-slate-700 p-2.5 sm:p-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Latihan Mandiri Isyarat &amp; Artikulasi</span>
                    </p>
                    <p className="text-[11px] text-slate-300">
                      Tirukan gerakan tangan &amp; bentuk bibir untuk mencatat nilai progres belajar.
                    </p>
                  </div>

                  <button
                    onClick={() => handleCompleteVideoPractice(previewItem)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Saya Sudah Latihan (+ Nilai)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* FLOATING UPLOAD PROGRESS OVERLAY (PORTAL CENTERED) */}
      {isUploading &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-blue-500 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-white text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-amber-300">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <h4 className="text-base font-black text-white">
                Mengunggah ke Cloud Storage
              </h4>
              <p className="text-xs text-blue-200">
                {uploadProgressMsg ||
                  "Sedang memproses dan menyimpan berkas video..."}
              </p>
              <span className="text-[11px] text-slate-400">
                Video otomatis tersimpan online untuk semua perangkat.
              </span>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL: VIDEO RECORDER */}
      <VideoRecorderModal
        isOpen={isRecorderOpen}
        onClose={() => {
          setIsRecorderOpen(false);
          setRecordingTargetItem(null);
        }}
        targetItem={recordingTargetItem}
        onSaveVideo={(item, dataUrl, videoBlob) => {
          handleSaveRecordedVideo(item, dataUrl, videoBlob);
        }}
      />

      {/* MODAL: PENGATURAN CLOUD STORAGE & DATABASE ONLINE */}
      <CloudStorageConfigModal
        isOpen={isCloudConfigOpen}
        onClose={() => {
          setIsCloudConfigOpen(false);
          loadStorageConfig();
        }}
      />
    </div>
  );
};
