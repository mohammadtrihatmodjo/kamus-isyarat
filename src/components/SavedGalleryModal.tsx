import React from "react";
import { createPortal } from "react-dom";
import { X, Trash2, Volume2, Sparkles, BookOpen, Clock } from "lucide-react";
import { IdentifiedObject } from "../types";
import { speakWordIndonesian, playPopSound, triggerHaptic } from "../utils/audioUtils";

interface SavedGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedItems: IdentifiedObject[];
  onSelectItem: (item: IdentifiedObject) => void;
  onClearHistory: () => void;
}

export const SavedGalleryModal: React.FC<SavedGalleryModalProps> = ({
  isOpen,
  onClose,
  savedItems,
  onSelectItem,
  onClearHistory,
}) => {
  const [confirmClear, setConfirmClear] = React.useState(false);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[85vh] bg-white rounded-[2.5rem] sm:rounded-[3rem] p-6 sm:p-8 shadow-2xl border-4 border-blue-200 flex flex-col overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-yellow-400 text-slate-950 rounded-2xl shadow-inner">
            <BookOpen className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-blue-950">
              Galeri Kata Benda Saya
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Koleksi {savedItems.length} kata benda yang sudah kamu foto dan pelajari
            </p>
          </div>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin">
          {savedItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Sparkles className="w-12 h-12 text-yellow-400 mx-auto mb-2" />
              <p className="font-bold text-sm text-slate-600">Belum ada kata tersimpan.</p>
              <p className="text-xs text-slate-400 mt-1">
                Foto benda di sekitarmu dan klik "Simpan Kata" untuk menambahkannya ke sini!
              </p>
            </div>
          ) : (
            savedItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5 bg-blue-50/70 hover:bg-blue-100/70 rounded-2xl border border-blue-100 transition-all group"
              >
                <div
                  onClick={() => {
                    triggerHaptic(30);
                    playPopSound();
                    onSelectItem(item);
                    onClose();
                  }}
                  className="flex items-center gap-3 cursor-pointer flex-1"
                >
                  {item.foto_url ? (
                    <img
                      src={item.foto_url}
                      alt={item.nama}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-blue-200 shadow-sm"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-yellow-400 flex items-center justify-center font-black text-lg text-slate-900 shadow-inner">
                      {item.nama[0]}
                    </div>
                  )}

                  <div>
                    <h4 className="font-black text-base text-blue-950 group-hover:text-blue-700">
                      {item.nama}
                    </h4>
                    <span className="text-xs font-bold text-blue-600">
                      {item.suku_kata}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => speakWordIndonesian(item.nama)}
                    title="Dengar Suara"
                    className="p-2 bg-white hover:bg-green-50 text-green-700 rounded-xl border border-slate-200 shadow-sm cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      triggerHaptic(30);
                      playPopSound();
                      onSelectItem(item);
                      onClose();
                    }}
                    className="px-3.5 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-black text-xs rounded-xl shadow-sm cursor-pointer"
                  >
                    Buka
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {savedItems.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center gap-2">
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1 px-2 py-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus Semua
              </button>
            )}
            <button
              onClick={onClose}
              className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
