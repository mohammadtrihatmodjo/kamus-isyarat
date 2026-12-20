import React, { useState } from "react";
import {
  X,
  Trash2,
  AlertTriangle,
  Users,
  UserCheck,
  Activity,
  Check,
  ShieldAlert,
  Layers,
} from "lucide-react";
import { triggerHaptic, playPopSound, playSuccessSound } from "../utils/audioUtils";
import { clearSystemLogs } from "../utils/studentProgress";

interface ClearLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTingkatScope: string; // e.g. "SDLB" | "SMPLB" | "SMALB" | "semua"
  currentKelasScope?: string; // e.g. "1" | "2" | "semua"
  onLogsCleared: (message: string) => void;
}

export const ClearLogsModal: React.FC<ClearLogsModalProps> = ({
  isOpen,
  onClose,
  currentTingkatScope,
  currentKelasScope = "semua",
  onLogsCleared,
}) => {
  const [selectedTarget, setSelectedTarget] = useState<
    "murid" | "guru" | "presensi_semua" | "latihan" | "semua"
  >("murid");
  const [scope, setScope] = useState<string>(
    currentTingkatScope && currentTingkatScope !== "semua"
      ? currentTingkatScope
      : "SDLB"
  );
  const [kelasScope, setKelasScope] = useState<string>(
    currentKelasScope && currentKelasScope !== "semua"
      ? currentKelasScope
      : "semua"
  );
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleExecuteClear = async () => {
    try {
      setIsProcessing(true);
      triggerHaptic(40);
      playPopSound();

      const res = await clearSystemLogs({
        target: selectedTarget,
        scopeTingkat: scope,
        scopeKelas: kelasScope,
      });

      if (res.success) {
        playSuccessSound();
        onLogsCleared(res.message);
        onClose();
      } else {
        alert(res.message || "Gagal membersihkan log.");
      }
    } catch (err: any) {
      alert("Terjadi kesalahan saat membersihkan log: " + err?.message);
    } finally {
      setIsProcessing(false);
      setIsConfirming(false);
    }
  };

  const getScopeDescription = () => {
    let text = scope === "semua" ? "Semua Jenjang" : `Jenjang ${scope}`;
    if (kelasScope !== "semua") {
      text += ` (Hanya Kelas ${kelasScope})`;
    } else if (scope !== "semua") {
      text += ` (Semua Kelas di ${scope})`;
    }
    return text;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full shadow-2xl text-slate-900 flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* HEADER */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                Pembersihan &amp; Hapus Log Sistem
              </h3>
              <p className="text-[11px] text-slate-300">
                Bersihkan data sesi presensi murid atau guru agar halaman rapi kembali.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* PILIHAN TARGET YANG INGIN DIBERSIHKAN */}
          <div className="space-y-2">
            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
              1. Pilih Data / Log yang Ingin Dihapus:
            </label>

            <div className="grid grid-cols-1 gap-2">
              {/* OPSI 1: HAPUS LOG MURID */}
              <label
                className={`flex items-start gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTarget === "murid"
                    ? "border-rose-500 bg-rose-50/70 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                }`}
              >
                <input
                  type="radio"
                  name="clearTarget"
                  value="murid"
                  checked={selectedTarget === "murid"}
                  onChange={() => setSelectedTarget("murid")}
                  className="mt-1 text-rose-600 focus:ring-rose-500"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>Hapus Log Presensi Murid</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Menghapus riwayat murid yang pernah login di daftar presensi. Akun guru tetap aman.
                  </p>
                </div>
              </label>

              {/* OPSI 2: HAPUS LOG GURU */}
              <label
                className={`flex items-start gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTarget === "guru"
                    ? "border-rose-500 bg-rose-50/70 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                }`}
              >
                <input
                  type="radio"
                  name="clearTarget"
                  value="guru"
                  checked={selectedTarget === "guru"}
                  onChange={() => setSelectedTarget("guru")}
                  className="mt-1 text-rose-600 focus:ring-rose-500"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                    <UserCheck className="w-4 h-4 text-indigo-600" />
                    <span>Hapus Log Masuk Guru</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Membersihkan riwayat sesi akun guru yang tercatat di tabel log presensi.
                  </p>
                </div>
              </label>

              {/* OPSI 3: HAPUS LOG MURID & GURU SEKALIGUS */}
              <label
                className={`flex items-start gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTarget === "presensi_semua"
                    ? "border-rose-500 bg-rose-50/70 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                }`}
              >
                <input
                  type="radio"
                  name="clearTarget"
                  value="presensi_semua"
                  checked={selectedTarget === "presensi_semua"}
                  onChange={() => setSelectedTarget("presensi_semua")}
                  className="mt-1 text-rose-600 focus:ring-rose-500"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                    <Layers className="w-4 h-4 text-purple-600" />
                    <span>Hapus Log Masuk Murid &amp; Guru Sekaligus</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Mengosongkan seluruh tabel log presensi agar halaman presensi bersih tanpa riwayat masuk lama.
                  </p>
                </div>
              </label>

              {/* OPSI 4: HAPUS RIWAYAT LATIHAN & SKOR MURID SAJA */}
              <label
                className={`flex items-start gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTarget === "latihan"
                    ? "border-rose-500 bg-rose-50/70 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                }`}
              >
                <input
                  type="radio"
                  name="clearTarget"
                  value="latihan"
                  checked={selectedTarget === "latihan"}
                  onChange={() => setSelectedTarget("latihan")}
                  className="mt-1 text-rose-600 focus:ring-rose-500"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    <span>Hapus Riwayat Latihan &amp; Skor Murid Saja</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Mengosongkan skor kuis, latihan artikulasi, dan video tanpa menghapus nama murid.
                  </p>
                </div>
              </label>

              {/* OPSI 5: BERSIHKAN TOTAL */}
              <label
                className={`flex items-start gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedTarget === "semua"
                    ? "border-rose-600 bg-rose-100/70 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                }`}
              >
                <input
                  type="radio"
                  name="clearTarget"
                  value="semua"
                  checked={selectedTarget === "semua"}
                  onChange={() => setSelectedTarget("semua")}
                  className="mt-1 text-rose-600 focus:ring-rose-500"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-rose-800">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>Bersihkan Total (Reset Semua Log, Presensi &amp; Nilai)</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Mengosongkan seluruh log presensi dan progres latihan agar aplikasi bersih total seperti baru.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* PILIHAN CAKUPAN JENJANG (SDLB, SMPLB, SMALB, SEMUA) */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
              2. Cakupan Jenjang Sekolah yang Dibersihkan:
            </label>

            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-bold text-center">
              <button
                type="button"
                onClick={() => {
                  setScope("SDLB");
                  setKelasScope("semua");
                }}
                className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                  scope === "SDLB"
                    ? "bg-amber-500 text-slate-950 font-black shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                SDLB
              </button>

              <button
                type="button"
                onClick={() => {
                  setScope("SMPLB");
                  setKelasScope("semua");
                }}
                className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                  scope === "SMPLB"
                    ? "bg-blue-600 text-white font-black shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                SMPLB
              </button>

              <button
                type="button"
                onClick={() => {
                  setScope("SMALB");
                  setKelasScope("semua");
                }}
                className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                  scope === "SMALB"
                    ? "bg-indigo-600 text-white font-black shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                SMALB
              </button>

              <button
                type="button"
                onClick={() => {
                  setScope("semua");
                  setKelasScope("semua");
                }}
                className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                  scope === "semua"
                    ? "bg-slate-900 text-white font-black shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Semua Jenjang
              </button>
            </div>
          </div>

          {/* PILIHAN CAKUPAN KELAS SPESIFIK */}
          {scope !== "semua" && (
            <div className="space-y-1.5 pt-1">
              <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                3. Cakupan Kelas Spesifik ({scope}):
              </label>

              <div className="flex items-center gap-1.5 flex-wrap text-xs">
                <button
                  type="button"
                  onClick={() => setKelasScope("semua")}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    kelasScope === "semua"
                      ? "bg-blue-700 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Semua Kelas {scope}
                </button>

                {scope === "SDLB" &&
                  ["1", "2", "3", "4", "5", "6"].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setKelasScope(num)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        kelasScope === num
                          ? "bg-amber-500 text-slate-950 font-black shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Kelas {num}
                    </button>
                  ))}

                {scope === "SMPLB" &&
                  ["7", "8", "9"].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setKelasScope(num)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        kelasScope === num
                          ? "bg-blue-600 text-white font-black shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Kelas {num}
                    </button>
                  ))}

                {scope === "SMALB" &&
                  ["10", "11", "12"].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setKelasScope(num)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        kelasScope === num
                          ? "bg-indigo-600 text-white font-black shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Kelas {num}
                    </button>
                  ))}
              </div>
              <p className="text-[10px] text-slate-500">
                Target Pembersihan: <strong>{getScopeDescription()}</strong>. Data jenjang/kelas lain tidak akan tersentuh.
              </p>
            </div>
          )}

          {/* WARNING CONFIRMATION NOTICE */}
          {isConfirming && (
            <div className="p-3 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-start gap-2.5 text-xs text-rose-900 animate-in fade-in">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-rose-950">Konfirmasi Pembersihan</p>
                <p className="text-[11px] text-rose-800 leading-relaxed mt-0.5">
                  Tindakan ini akan menghapus log/data untuk: <strong>{getScopeDescription()}</strong>. Data yang dihapus tidak dapat dikembalikan.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            Batal
          </button>

          {!isConfirming ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(25);
                setIsConfirming(true);
              }}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Lanjutkan Bersihkan Log...</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleExecuteClear}
              disabled={isProcessing}
              className="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-black text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isProcessing ? "Sedang Membersihkan..." : "Ya, Hapus Sekarang"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
