import React, { useState, useMemo, useEffect } from "react";
import {
  BookOpen,
  Search,
  Volume2,
  Star,
  Trash2,
  Sparkles,
  ExternalLink,
  Clock,
  Filter,
  RefreshCw,
  Mic,
  Cloud,
  Check,
} from "lucide-react";
import { ScannedWordItem, IdentifiedObject } from "../types";
import { SignHandSvg } from "./SignHandSvg";
import { speakWordIndonesian, playPopSound, triggerHaptic } from "../utils/audioUtils";
import {
  fetchOnlineScannedWords,
  getActiveScannedCloudProvider,
} from "../utils/database";

interface ScannedWordsDatabaseSectionProps {
  words: ScannedWordItem[];
  activeWordName?: string;
  onSelectWord: (word: IdentifiedObject) => void;
  onPracticeWord?: (word: IdentifiedObject) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteWord: (id: string) => void;
  onClearAll: () => void;
  onOpenDictionary?: () => void;
}

export const ScannedWordsDatabaseSection: React.FC<ScannedWordsDatabaseSectionProps> = ({
  words,
  activeWordName,
  onSelectWord,
  onPracticeWord,
  onToggleFavorite,
  onDeleteWord,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [playingWordId, setPlayingWordId] = useState<string | null>(null);

  // Cloud database sync state
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudProvider, setCloudProvider] = useState<string>(() =>
    getActiveScannedCloudProvider()
  );
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Non-blocking inline confirmation states (iframe-safe, no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    const handleUpdated = (ev: Event) => {
      const customEv = ev as CustomEvent;
      if (customEv.detail?.provider) {
        setCloudProvider(customEv.detail.provider);
      }
    };
    window.addEventListener("scanned_words_updated", handleUpdated);
    return () => window.removeEventListener("scanned_words_updated", handleUpdated);
  }, []);

  const handleManualCloudSync = async () => {
    if (isSyncingCloud) return;
    triggerHaptic(25);
    playPopSound();
    setIsSyncingCloud(true);
    setSyncNotice(null);
    try {
      const result = await fetchOnlineScannedWords();
      if (result.activeProvider) {
        setCloudProvider(result.activeProvider);
      }
      setSyncNotice("Tersinkronisasi dengan Cloud");
      window.setTimeout(() => setSyncNotice(null), 2800);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    words.forEach((w) => {
      if (w.kategori) set.add(w.kategori);
    });
    return ["Semua", ...Array.from(set)];
  }, [words]);

  // Filtered and sorted word items
  const filteredWords = useMemo(() => {
    return words.filter((item) => {
      const matchSearch =
        item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.suku_kata.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kategori?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCat =
        selectedCategory === "Semua" || item.kategori === selectedCategory;

      const matchFav = !onlyFavorites || item.is_favorite;

      return matchSearch && matchCat && matchFav;
    });
  }, [words, searchQuery, selectedCategory, onlyFavorites]);

  const handlePlayVoice = (e: React.MouseEvent, item: ScannedWordItem) => {
    e.stopPropagation();
    triggerHaptic(30);
    playPopSound();
    setPlayingWordId(item.id);
    speakWordIndonesian(
      item.nama,
      () => setPlayingWordId(item.id),
      () => setPlayingWordId(null)
    );
  };

  const handleCardClick = (item: ScannedWordItem) => {
    triggerHaptic(40);
    playPopSound();
    onSelectWord(item);
    const el = document.getElementById("learning-card-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const providerLabel =
    cloudProvider === "cloudinary"
      ? "Cloudinary CDN"
      : cloudProvider === "supabase"
      ? "Supabase Cloud"
      : "Server Cloud";

  return (
    <section className="w-full bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-2xs flex flex-col gap-4">
      {/* Header Bar: Title + Metadata + Search & Cloud Sync */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-amber-400 rounded-2xl flex items-center justify-center text-slate-900 flex-shrink-0">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-xl font-black text-slate-900">
              Database Kosa Kata Hasil Foto Benda
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium mt-0.5">
              <span className="font-bold text-slate-700 font-mono tabular-nums">
                {words.length} Kata
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <Cloud className="w-3.5 h-3.5" />
                <span>Database Online ({providerLabel})</span>
              </span>
              {syncNotice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-teal-700 font-bold">
                    <Check className="w-3.5 h-3.5" />
                    <span>{syncNotice}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Search Bar, Favorite Filter & Cloud Refresh */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 min-w-[160px] sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kata benda..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(30);
              playPopSound();
              setOnlyFavorites(!onlyFavorites);
            }}
            className={`min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border cursor-pointer ${
              onlyFavorites
                ? "bg-amber-100 text-amber-950 border-amber-300 font-black"
                : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
            }`}
            title="Tampilkan hanya kata favorit"
          >
            <Star
              className={`w-3.5 h-3.5 ${
                onlyFavorites ? "text-amber-500 fill-amber-400" : "text-slate-400"
              }`}
            />
            <span className="hidden sm:inline">Favorit</span>
          </button>

          <button
            type="button"
            disabled={isSyncingCloud}
            onClick={handleManualCloudSync}
            className="min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 transition-colors cursor-pointer disabled:opacity-60"
            title="Sinkronkan kosa kata Foto Benda dengan Cloud Database"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-emerald-700 ${
                isSyncingCloud ? "animate-spin" : ""
              }`}
            />
            <span>{isSyncingCloud ? "Sinkron..." : "Sinkron Cloud"}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      {categories.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1 shrink-0">
            <Filter className="w-3 h-3" /> Kategori:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                triggerHaptic(20);
                setSelectedCategory(cat);
              }}
              className={`text-xs px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-slate-900 text-white font-black"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Cards Grid */}
      {filteredWords.length === 0 ? (
        <div className="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <Sparkles className="w-8 h-8 text-amber-400 mx-auto mb-2" />
          <p className="font-bold text-sm text-slate-700">
            {searchQuery || onlyFavorites
              ? "Tidak ada kata yang sesuai dengan pencarian."
              : "Belum ada kata yang tersimpan."}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Arahkan kamera ke benda di sekitarmu pada menu Foto Benda untuk menyimpannya otomatis ke Cloud Database.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredWords.map((item) => {
            const isActive =
              activeWordName?.trim().toUpperCase() === item.nama.trim().toUpperCase();
            const firstLetter = item.nama[0]?.toUpperCase() || "A";
            const isConfirmingDelete = confirmDeleteId === item.id;
            const isCloudReady =
              item.is_cloud_synced ||
              (item.foto_url && !item.foto_url.startsWith("data:"));

            return (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                className={`relative group bg-white hover:bg-slate-50/80 rounded-2xl p-3.5 border transition-all cursor-pointer flex flex-col justify-between shadow-2xs ${
                  isActive
                    ? "border-blue-600 ring-2 ring-blue-100"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Top Row: Thumbnail + Details */}
                <div className="flex items-start gap-3">
                  {/* Photo or Sign Thumbnail - Clicking directly opens Pronunciation Practice */}
                  <div
                    onClick={(e) => {
                      if (onPracticeWord) {
                        e.stopPropagation();
                        triggerHaptic(40);
                        playPopSound();
                        onPracticeWord(item);
                      }
                    }}
                    title="Ketuk foto untuk langsung latihan pengucapan kata ini di Cermin & Teleprompter"
                    className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border-2 border-emerald-300 hover:border-emerald-500 hover:shadow-md flex-shrink-0 flex items-center justify-center cursor-pointer group/thumb transition-all active:scale-95"
                  >
                    {item.foto_url ? (
                      <img
                        src={item.foto_url}
                        alt={item.nama}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover/thumb:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-amber-100/60 flex items-center justify-center">
                        <SignHandSvg letter={firstLetter} className="w-10 h-10" />
                      </div>
                    )}
                    {/* Small Mic Cue Badge */}
                    <div className="absolute inset-x-0 bottom-0 bg-emerald-600/90 text-white text-[9px] font-black text-center py-0.5 flex items-center justify-center gap-0.5">
                      <Mic className="w-2.5 h-2.5 text-yellow-300" />
                      <span>Latih</span>
                    </div>
                  </div>

                  {/* Word Name & Clean Unboxed Metadata */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="font-black text-base text-slate-900 truncate group-hover:text-blue-700">
                        {item.nama}
                      </h4>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerHaptic(30);
                          playPopSound();
                          onToggleFavorite(item.id);
                        }}
                        className="p-1 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                        title={item.is_favorite ? "Hapus dari Favorit" : "Jadikan Favorit"}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            item.is_favorite
                              ? "text-amber-500 fill-amber-400"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    </div>

                    <p className="text-xs font-bold text-blue-700 mt-0.5 truncate">
                      {item.suku_kata}
                    </p>

                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500 mt-1">
                      <span className="truncate">{item.kategori || "Benda"}</span>
                      {item.practice_count && item.practice_count > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-700">
                            {item.practice_count}x
                          </span>
                        </>
                      )}
                      {isCloudReady && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-semibold">Cloud</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handlePlayVoice(e, item)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        playingWordId === item.id
                          ? "bg-blue-600 text-white border-blue-700"
                          : "bg-slate-50 hover:bg-blue-50 text-blue-700 border-slate-200"
                      }`}
                      title="Dengarkan Suara"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>

                    {item.waktu && (
                      <span className="text-[10px] text-slate-400 font-medium font-mono tabular-nums flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-300" />
                        {item.waktu}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isConfirmingDelete ? (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteWord(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <>
                        {onPracticeWord && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic(40);
                              playPopSound();
                              onPracticeWord(item);
                            }}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-lg text-xs font-black flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                            title="Latih artikulasi pengucapan kata ini"
                          >
                            <Mic className="w-3 h-3 text-emerald-700" />
                            <span>Latih</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(item.id);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title="Hapus kata ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <span className="text-xs font-black text-blue-700 group-hover:text-blue-900 flex items-center gap-0.5 ml-0.5">
                          <span>Buka</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer helper */}
      {words.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500 border-t border-slate-100">
          <span>
            Menampilkan {filteredWords.length} dari {words.length} kata tersimpan
          </span>

          {confirmClearAll ? (
            <div className="flex items-center gap-2">
              <span className="text-rose-700 font-bold">Kosongkan semua kata?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClearAll(false);
                }}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Ya, Hapus Semua
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
            >
              Hapus Semua Riwayat
            </button>
          )}
        </div>
      )}
    </section>
  );
};
