import React, { useState, useEffect } from "react";
import {
  X,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  Server,
  Database,
  ExternalLink,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  ShieldCheck,
  Video,
  UploadCloud,
} from "lucide-react";
import { fetchStorageConfig, StorageConfigInfo, syncAllLocalAssetsToCloud } from "../utils/videoSignDatabase";
import { playPopSound, playSuccessSound, triggerHaptic } from "../utils/audioUtils";

interface CloudStorageConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudStorageConfigModal: React.FC<CloudStorageConfigModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [config, setConfig] = useState<StorageConfigInfo | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<"cloudinary" | "supabase" | "sql_schema">("cloudinary");

  const supabaseSqlSchema = `-- 1. Buat tabel kosa kata & URL video online SIBI
CREATE TABLE IF NOT EXISTS public.sibi_videos (
  id TEXT PRIMARY KEY,
  kata TEXT NOT NULL,
  suku_kata TEXT,
  spok TEXT,
  spok_label TEXT,
  kategori_tema TEXT,
  deskripsi_isyarat TEXT,
  panduan_bibir TEXT,
  video_url TEXT NOT NULL,
  video_type TEXT DEFAULT 'custom_upload',
  cloud_provider TEXT DEFAULT 'supabase',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Buat index pencarian kata
CREATE INDEX IF NOT EXISTS idx_sibi_videos_kata ON public.sibi_videos (kata);

-- 3. Aktifkan RLS & Kebijakan Akses Publik
ALTER TABLE public.sibi_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Akses publik baca video SIBI" ON public.sibi_videos FOR SELECT USING (true);
CREATE POLICY "Akses publik tulis video SIBI" ON public.sibi_videos FOR ALL USING (true) WITH CHECK (true);`;

  const loadConfig = async () => {
    setIsLoading(true);
    const data = await fetchStorageConfig();
    setConfig(data);
    setIsLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      loadConfig();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = (text: string, key: string) => {
    triggerHaptic(20);
    playPopSound();
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full shadow-2xl text-slate-900 flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 max-h-[90vh]">
        {/* HEADER */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-950 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-yellow-300 flex items-center justify-center border border-blue-400/30">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                Penyimpanan Cloud &amp; Database Online SIBI
              </h3>
              <p className="text-[11px] text-blue-200">
                Memastikan video isyarat tersimpan online dan langsung muncul di semua gawai.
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
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* CURRENT STATUS CARD */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Status Penyimpanan Saat Ini:
              </span>
              <button
                onClick={loadConfig}
                disabled={isLoading}
                className="px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                <span>Cek Ulang</span>
              </button>
            </div>

            {isLoading ? (
              <div className="py-4 text-center text-xs text-slate-500">
                Memeriksa status penyimpanan cloud...
              </div>
            ) : config?.activeProvider === "cloudinary" ? (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-start gap-3 text-emerald-950">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-sm text-emerald-950">
                      Cloudinary CDN Storage Aktif 🟢
                    </p>
                    <span className="px-2 py-0.2 bg-emerald-200 text-emerald-900 rounded-md text-[10px] font-black">
                      Cloud Online
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Video yang diunggah disimpan di server cloud Cloudinary CDN. Video otomatis mendapatkan URL publik permanen dan bisa dibuka di semua gawai atau perangkat mana pun.
                  </p>
                  {config.cloudinary.cloudName && (
                    <p className="text-[11px] font-mono font-bold text-emerald-900">
                      Cloud Name: {config.cloudinary.cloudName}
                    </p>
                  )}
                </div>
              </div>
            ) : config?.activeProvider === "supabase" ? (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-start gap-3 text-emerald-950">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-sm text-emerald-950">
                      Supabase Storage &amp; Database Aktif 🟢
                    </p>
                    <span className="px-2 py-0.2 bg-emerald-200 text-emerald-900 rounded-md text-[10px] font-black">
                      Cloud Online
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Video dan nama kosakata SIBI tersimpan di bucket <strong>{config.supabase.bucket}</strong> dan disinkronkan ke database Supabase.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-3 text-amber-950">
                <Server className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-sm text-amber-950">
                      Penyimpanan Server Publik Aktif 🟡
                    </p>
                    <span className="px-2 py-0.2 bg-amber-200 text-amber-950 rounded-md text-[10px] font-black">
                      Public HTTP
                    </span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Video yang Anda unggah saat ini disimpan ke folder server publik <code>/uploads/videos/</code> sehingga dapat diakses via internet oleh perangkat lain yang terhubung ke server ini.
                  </p>
                  <p className="text-[11px] text-amber-800 font-bold">
                    💡 Agar video tersimpan permanen di cloud storage tanpa batas (Cloudinary / Supabase), masukkan API Key pada file <code>.env</code> seperti panduan di bawah.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ONLINE SYNC & LOCAL ASSETS MIGRATION CARD */}
          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 text-white rounded-2xl p-4.5 border border-indigo-700/50 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-yellow-400 text-slate-950 flex items-center justify-center font-black">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <span>Unggah &amp; Sinkronkan Aset Lokal ke Online</span>
                    <span className="px-1.5 py-0.5 bg-yellow-400 text-slate-950 rounded text-[9px] font-black">
                      Otomatis
                    </span>
                  </h4>
                  <p className="text-[11px] text-blue-200">
                    Memeriksa memori browser laptop ini dan mengunggah video &amp; foto isyarat guru ke Cloudinary CDN.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  triggerHaptic(30);
                  setIsSyncing(true);
                  setSyncStatusMsg("Sedang memeriksa & mengunggah aset ke Cloudinary...");
                  try {
                    const res = await syncAllLocalAssetsToCloud();
                    await loadConfig();
                    playSuccessSound();
                    setSyncStatusMsg(res.message);
                  } catch (e: any) {
                    setSyncStatusMsg("Gagal menyinkronkan aset: " + (e.message || "Periksa koneksi internet"));
                  } finally {
                    setIsSyncing(false);
                    setTimeout(() => setSyncStatusMsg(null), 8000);
                  }
                }}
                disabled={isSyncing}
                className="px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 active:scale-95 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all flex-shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isSyncing ? "Mengunggah..." : "Unggah Sekarang"}</span>
              </button>
            </div>

            {syncStatusMsg && (
              <div className="p-3 bg-blue-900/60 border border-blue-400/40 rounded-xl text-xs text-yellow-200 flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{syncStatusMsg}</span>
              </div>
            )}
          </div>

          {/* TAB PETUNJUK PENYIAPAN VARIABEL API KEY (.ENV) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black text-slate-800 uppercase tracking-wider">
                Panduan Pengaturan Variabel (.env) Cloud:
              </label>
              <span className="text-[11px] text-slate-500 font-bold">Pilih salah satu:</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  setActiveGuideTab("cloudinary");
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeGuideTab === "cloudinary"
                    ? "bg-white text-blue-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Cloud className="w-4 h-4 text-blue-600" />
                <span>Opsi 1: Cloudinary</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  setActiveGuideTab("supabase");
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeGuideTab === "supabase"
                    ? "bg-white text-emerald-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Database className="w-4 h-4 text-emerald-600" />
                <span>Opsi 2: Supabase (.env)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  setActiveGuideTab("sql_schema");
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeGuideTab === "sql_schema"
                    ? "bg-white text-indigo-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Database className="w-4 h-4 text-indigo-600" />
                <span>Skrip SQL Supabase</span>
              </button>
            </div>

            {/* DETAIL OPSI 1: CLOUDINARY */}
            {activeGuideTab === "cloudinary" && (
              <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-blue-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-yellow-500" />
                    <span>Langkah Menghubungkan Cloudinary Video CDN:</span>
                  </h4>
                  <a
                    href="https://cloudinary.com/users/register_free"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <span>Daftar Gratis</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <ol className="text-xs text-slate-700 space-y-1.5 list-decimal pl-4">
                  <li>
                    Buka dashboard Cloudinary di{" "}
                    <a
                      href="https://console.cloudinary.com"
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-700 font-bold underline"
                    >
                      console.cloudinary.com
                    </a>
                  </li>
                  <li>
                    Salin <strong>Cloud Name</strong>, <strong>API Key</strong>, dan{" "}
                    <strong>API Secret</strong> dari halaman dashboard.
                  </li>
                  <li>
                    Buka file <code>.env</code> di aplikasi ini dan masukkan nilainya:
                  </li>
                </ol>

                <div className="relative bg-slate-900 text-slate-100 rounded-xl p-3 font-mono text-[11px] space-y-1">
                  <button
                    onClick={() =>
                      handleCopy(
                        `CLOUDINARY_CLOUD_NAME="nama_cloud_anda"\nCLOUDINARY_API_KEY="api_key_anda"\nCLOUDINARY_API_SECRET="api_secret_anda"`,
                        "cloudinary"
                      )
                    }
                    className="absolute top-2.5 right-2.5 px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded-md text-[10px] font-sans font-bold flex items-center gap-1 cursor-pointer transition-all"
                  >
                    {copiedKey === "cloudinary" ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Template</span>
                      </>
                    )}
                  </button>
                  <p className="text-blue-300"># Masukkan di file .env:</p>
                  <p>CLOUDINARY_CLOUD_NAME=&quot;nama_cloud_anda&quot;</p>
                  <p>CLOUDINARY_API_KEY=&quot;api_key_anda&quot;</p>
                  <p>CLOUDINARY_API_SECRET=&quot;api_secret_anda&quot;</p>
                </div>
              </div>
            )}

            {/* DETAIL OPSI 2: SUPABASE */}
            {activeGuideTab === "supabase" && (
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-emerald-600" />
                    <span>Langkah Menghubungkan Supabase Storage &amp; Database:</span>
                  </h4>
                  <a
                    href="https://supabase.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                  >
                    <span>Buka Supabase</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <ol className="text-xs text-slate-700 space-y-1.5 list-decimal pl-4">
                  <li>
                    Buat bucket baru bernama <strong>sibi-videos</strong> di menu <strong>Storage</strong> di Supabase (aktifkan toggle <em>Public bucket</em>).
                  </li>
                  <li>
                    Salin <strong>Project URL</strong> dan <strong>anon/service_role key</strong> dari menu <em>Project Settings → API</em>.
                  </li>
                  <li>
                    Masukkan ke dalam file <code>.env</code> aplikasi:
                  </li>
                </ol>

                <div className="relative bg-slate-900 text-slate-100 rounded-xl p-3 font-mono text-[11px] space-y-1">
                  <button
                    onClick={() =>
                      handleCopy(
                        `SUPABASE_URL="https://proyek_anda.supabase.co"\nSUPABASE_KEY="anon_atau_service_role_key"\nSUPABASE_STORAGE_BUCKET="sibi-videos"`,
                        "supabase"
                      )
                    }
                    className="absolute top-2.5 right-2.5 px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded-md text-[10px] font-sans font-bold flex items-center gap-1 cursor-pointer transition-all"
                  >
                    {copiedKey === "supabase" ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Template</span>
                      </>
                    )}
                  </button>
                  <p className="text-emerald-300"># Masukkan di file .env:</p>
                  <p>SUPABASE_URL=&quot;https://proyek_anda.supabase.co&quot;</p>
                  <p>SUPABASE_KEY=&quot;kunci_api_anda&quot;</p>
                  <p>SUPABASE_STORAGE_BUCKET=&quot;sibi-videos&quot;</p>
                </div>
              </div>
            )}

            {/* DETAIL OPSI 3: SKRIP SQL SUPABASE */}
            {activeGuideTab === "sql_schema" && (
              <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-indigo-600" />
                    <span>Skrip SQL Tabel sibi_videos untuk Supabase SQL Editor:</span>
                  </h4>
                  <span className="text-[10px] bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded-md font-bold">
                    Otomatis Sinkron
                  </span>
                </div>

                <p className="text-xs text-slate-700">
                  Jalankan skrip ini sekali di menu <strong>SQL Editor</strong> di dashboard Supabase Anda agar tabel <code>sibi_videos</code> terbuat secara otomatis:
                </p>

                <div className="relative bg-slate-900 text-slate-100 rounded-xl p-3 font-mono text-[10.5px] max-h-56 overflow-y-auto leading-relaxed">
                  <button
                    onClick={() => handleCopy(supabaseSqlSchema, "sql_schema")}
                    className="absolute top-2.5 right-2.5 px-2 py-1 bg-white/10 hover:bg-white/20 text-white rounded-md text-[10px] font-sans font-bold flex items-center gap-1 cursor-pointer transition-all z-10"
                  >
                    {copiedKey === "sql_schema" ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Skrip SQL</span>
                      </>
                    )}
                  </button>
                  <pre className="text-indigo-200">{supabaseSqlSchema}</pre>
                </div>
              </div>
            )}
          </div>

          {/* BENEFIT HIGHLIGHT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
            <div className="p-3 bg-slate-100 rounded-xl flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p>
                <strong>Lintas Gawai:</strong> Video yang Anda upload dari HP guru langsung bisa diputar oleh murid di tablet atau laptop kelas.
              </p>
            </div>
            <div className="p-3 bg-slate-100 rounded-xl flex items-start gap-2">
              <Video className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <p>
                <strong>Kualitas Cepat:</strong> Menggunakan CDN streaming sehingga video langsung berputar tanpa buffering berat.
              </p>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
