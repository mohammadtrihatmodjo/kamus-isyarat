-- ==============================================================================
-- SKRIP TABEL DATABASE ONLINE UNTUK VIDEO ISYARAT SIBI (SUPABASE)
-- ==============================================================================
-- Petunjuk:
-- 1. Buka dashboard Supabase proyek Anda di https://supabase.com
-- 2. Klik menu "SQL Editor" di bilah samping kiri.
-- 3. Tempel (Paste) seluruh skrip di bawah ini, lalu klik tombol "RUN".
-- ==============================================================================

-- 1. Buat tabel penyimpanan kosakata dan URL video online SIBI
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

-- 2. Buat index pencarian untuk performa cepat saat filter kata
CREATE INDEX IF NOT EXISTS idx_sibi_videos_kata ON public.sibi_videos (kata);
CREATE INDEX IF NOT EXISTS idx_sibi_videos_spok ON public.sibi_videos (spok);

-- 3. Aktifkan Row Level Security (RLS) dan izinkan akses baca & tulis untuk aplikasi
ALTER TABLE public.sibi_videos ENABLE ROW LEVEL SECURITY;

-- Kebijakan Baca: Semua perangkat / gawai (murid & guru) dapat melihat video online
DROP POLICY IF EXISTS "Akses publik baca video SIBI" ON public.sibi_videos;
CREATE POLICY "Akses publik baca video SIBI"
ON public.sibi_videos
FOR SELECT
USING (true);

-- Kebijakan Simpan / Perbarui: Guru dapat menambahkan dan memperbarui video
DROP POLICY IF EXISTS "Akses publik tulis video SIBI" ON public.sibi_videos;
CREATE POLICY "Akses publik tulis video SIBI"
ON public.sibi_videos
FOR ALL
USING (true)
WITH CHECK (true);

-- Selesai! Tabel siap digunakan secara otomatis oleh aplikasi SIBI di semua gawai.
