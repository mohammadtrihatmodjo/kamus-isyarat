import React, { useState, useMemo } from "react";
import {
  BookOpen,
  Search,
  Volume2,
  Star,
  Trash2,
  Sparkles,
  ExternalLink,
  Tag,
  Clock,
  CheckCircle2,
  Filter,
  RefreshCw,
  Mic,
} from "lucide-react";
import { ScannedWordItem, IdentifiedObject } from "../types";
import { SignHandSvg } from "./SignHandSvg";
import { speakWordIndonesian, playPopSound, triggerHaptic } from "../utils/audioUtils";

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
  onOpenDictionary,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [playingWordId, setPlayingWordId] = useState<string | null>(null);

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
    // Smooth scroll to learning card on mobile
    const el = document.getElementById("learning-card-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="w-full bg-white rounded-3xl p-5 sm:p-6 border-2 border-blue-200 shadow-sm flex flex-col gap-4">
      {/* Header Bar: Title + Badges + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-blue-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-yellow-400 rounded-2xl flex items-center justify-center text-slate-900 shadow-inner flex-shrink-0">
            <BookOpen className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg sm:text-xl font-black text-blue-950">
                Database Kata Terscan
              </h3>
              <span className="bg-blue-100 text-blue-800 text-xs font-black px-2.5 py-0.5 rounded-full">
                {words.length} Kata
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Koleksi semua benda yang sudah pernah kamu foto dan pelajari
            </p>
          </div>
        </div>

        {/* Search Bar & Favorite Toggle */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kata benda..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={() => {
              triggerHaptic(30);
              playPopSound();
              setOnlyFavorites(!onlyFavorites);
            }}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border cursor-pointer ${
              onlyFavorites
                ? "bg-amber-100 text-amber-900 border-amber-300 font-black shadow-sm"
                : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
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
        </div>
      </div>

      {/* Category Filter Chips */}
      {categories.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Kategori:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                triggerHaptic(20);
                setSelectedCategory(cat);
              }}
              className={`text-xs px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-blue-600 text-white shadow-sm font-black"
                  : "bg-blue-50 hover:bg-blue-100/70 text-blue-700"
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
          <Sparkles className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
          <p className="font-bold text-sm text-slate-700">
            {searchQuery || onlyFavorites
              ? "Tidak ada kata yang sesuai dengan pencarian."
              : "Belum ada kata yang tersimpan."}
          </p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Arahkan kamera ke benda di sekitarmu dan klik "FOTO BENDA" untuk menambahkan kata ke database ini!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredWords.map((item) => {
            const isActive =
              activeWordName?.trim().toUpperCase() === item.nama.trim().toUpperCase();
            const firstLetter = item.nama[0]?.toUpperCase() || "A";

            return (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                className={`relative group bg-white hover:bg-blue-50/40 rounded-2xl p-3.5 border-2 transition-all cursor-pointer flex flex-col justify-between shadow-sm hover:shadow-md ${
                  isActive
                    ? "border-blue-500 ring-2 ring-blue-200 bg-blue-50/60"
                    : "border-slate-200 hover:border-blue-300"
                }`}
              >
                {/* Active Indicator Badge */}
                {isActive && (
                  <span className="absolute -top-2.5 left-3 bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm">
                    Sedang Dipelajari
                  </span>
                )}

                {/* Top Row: Thumbnail + Details */}
                <div className="flex items-start gap-3">
                  {/* Photo or Sign Thumbnail */}
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0 flex items-center justify-center">
                    {item.foto_url ? (
                      <img
                        src={item.foto_url}
                        alt={item.nama}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-yellow-300/40 flex items-center justify-center">
                        <SignHandSvg letter={firstLetter} className="w-10 h-10" />
                      </div>
                    )}
                  </div>

                  {/* Word Name & Syllables */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="font-black text-base text-blue-950 truncate group-hover:text-blue-700">
                        {item.nama}
                      </h4>
                      {/* Favorite Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerHaptic(30);
                          playPopSound();
                          onToggleFavorite(item.id);
                        }}
                        className="p-1 text-slate-300 hover:text-amber-400 transition-colors"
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

                    <p className="text-xs font-bold text-blue-600 mt-0.5 truncate">
                      {item.suku_kata}
                    </p>

                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md truncate">
                        {item.kategori || "Benda"}
                      </span>
                      {item.practice_count && item.practice_count > 1 && (
                        <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded-md">
                          {item.practice_count}x
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    {/* Speak Button */}
                    <button
                      onClick={(e) => handlePlayVoice(e, item)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        playingWordId === item.id
                          ? "bg-blue-600 text-white border-blue-700 animate-pulse"
                          : "bg-slate-50 hover:bg-blue-100 text-blue-700 border-slate-200"
                      }`}
                      title="Dengarkan Suara"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Timestamp */}
                    {item.waktu && (
                      <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-300" />
                        {item.waktu}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Practice Articulation Button */}
                    {onPracticeWord && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerHaptic(40);
                          playPopSound();
                          onPracticeWord(item);
                        }}
                        className="px-2.5 py-1 bg-green-50 hover:bg-green-100 text-green-800 border border-green-300 rounded-lg text-xs font-black flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                        title="Latih artikulasi pengucapan kata ini"
                      >
                        <Mic className="w-3 h-3 text-green-700" />
                        <span>Latih</span>
                      </button>
                    )}

                    {/* Delete Item */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Hapus kata "${item.nama}" dari database?`)) {
                          onDeleteWord(item.id);
                        }
                      }}
                      className="p-1 text-slate-300 hover:text-red-500 rounded transition-colors cursor-pointer"
                      title="Hapus kata ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Open Card Button */}
                    <span className="text-xs font-black text-blue-600 group-hover:text-blue-800 flex items-center gap-1 ml-0.5">
                      Buka
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer helper */}
      {words.length > 0 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-400 border-t border-slate-100">
          <span>
            Menampilkan {filteredWords.length} dari {words.length} kata tersimpan
          </span>
          <button
            onClick={() => {
              if (
                confirm(
                  "Apakah kamu yakin ingin mengosongkan seluruh database kata terscan?"
                )
              ) {
                onClearAll();
              }
            }}
            className="text-xs font-bold text-red-500 hover:text-red-700 transition-colors cursor-pointer"
          >
            Hapus Semua Riwayat
          </button>
        </div>
      )}
    </section>
  );
};
