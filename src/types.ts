export interface IdentifiedObject {
  id?: string;
  nama: string;
  suku_kata: string;
  ejaan: string;
  kategori: string;
  deskripsi_singkat: string;
  panduan_bibir_ringkas: string;
  foto_url?: string;
  waktu?: string;
  timestamp?: number;
  practice_count?: number;
  is_favorite?: boolean;
  cloud_provider?: "cloudinary" | "supabase" | "server_storage" | string;
  is_cloud_synced?: boolean;
}

export interface ScannedWordItem extends IdentifiedObject {
  id: string;
  timestamp: number;
}

export type AppTab =
  | "foto_benda"
  | "kosa_kata"
  | "artikulasi"
  | "kamus_sibi"
  | "deteksi_isyarat"
  | "kosa_kata_video"
  | "progress_guru";

export type UserRole = "guru" | "murid";

export interface DeviceInfo {
  perangkat: string; // e.g. "HP Android (Samsung)", "iPhone (iOS)", "Laptop Windows"
  tipePerangkat: "hp" | "tablet" | "laptop" | "desktop";
  os: string;        // e.g. "Android 14", "Windows 11", "iOS 18"
  browser: string;   // e.g. "Chrome Mobile", "Safari", "Edge"
  resolusiLayar?: string;
  userAgent?: string;
}

export interface UserSession {
  id: string;
  nama: string;
  role: UserRole;
  kelas?: string;
  loginAt: number;
  token?: string;
  avatarColor?: string;
  deviceInfo?: DeviceInfo;
}

export interface StudentSessionRecord {
  id: string;
  nama: string;
  kelas: string;
  role: "murid" | "guru";
  loginAt: number;
  lastActiveAt: number;
  isOnline: boolean;
  totalExercises: number;
  // Realtime Device & Platform Tracking
  perangkat?: string;
  tipePerangkat?: "hp" | "tablet" | "laptop" | "desktop";
  os?: string;
  browser?: string;
  resolusiLayar?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface StudentProgressRecord {
  id: string;
  studentName: string;
  studentClass: string;
  activityType:
    | "artikulasi_suku_kata"
    | "artikulasi_kata"
    | "teleprompter_artikulasi"
    | "kuis_sibi"
    | "kosa_kata"
    | "video_spok"
    | "kosa_kata_video";
  targetWord: string; // e.g. "PA", "PI", "IBU", "BUKU"
  kategori: string;
  skor: number; // 0 - 100
  status: "Sangat Bagus" | "Bagus" | "Perlu Bimbingan";
  bintang: number; // 1 - 3
  catatanDetail: string;
  timestamp: number;
  audioDurationSeconds?: number;
}

export interface StudentTeacherNote {
  id: string;
  studentName: string;
  teacherName: string;
  catatan: string;
  bintangApresiasi: number;
  timestamp: number;
}

export type SPOKCategory = "S" | "P" | "O" | "K";

export interface VideoSignItem {
  id: string;
  kata: string;
  suku_kata: string;
  spok: SPOKCategory;
  spok_label: string; // "Subjek (Pelaku)", "Predikat (Aktivitas)", "Objek (Benda/Sasaran)", "Keterangan (Waktu/Tempat)"
  kategori_tema: string;
  deskripsi_isyarat: string;
  panduan_bibir: string;
  video_url?: string; // real video data URL or blob URL
  video_type?: "custom_upload" | "custom_recorded" | "builtin_animated";
  gesture_preset?: string; // key for animated canvas motion playback
  emoji?: string;
  is_custom?: boolean;
  created_at?: number;
  updated_at?: number | string;
  duration_seconds?: number;
  cloud_provider?: "cloudinary" | "supabase" | "server_storage" | string;
}

export interface SPOKSentenceSlot {
  slot: SPOKCategory;
  item: VideoSignItem;
}

export interface SPOKSentence {
  id: string;
  judul?: string;
  words: SPOKSentenceSlot[];
}

export interface SignDetectionResult {
  hand_detected?: boolean;
  detected_letter: string;
  alternatif_huruf?: string;
  posisi_ibu_jari_detail?: string;
  jumlah_jari_menutup_atas_jempol?: number;
  confidence_percent: number;
  status: "BENAR / SUDAH TEPAT" | "SUDAH MENDEKATI" | "BELUM SESUAI";
  kesesuaian: "Benar" | "Mendekati" | "Perlu Latihan";
  bintang: number;
  skor_persen: number;
  pesan_motivasi: string;
  analisis_posisi_jari: string;
  saran_perbaikan: string;
  is_match: boolean;
  timestamp?: number;
  snapshot_url?: string;
  target_letter?: string;
}

export type TeleprompterLevel = "Dasar" | "Mudah" | "Sulit";

export interface TeleprompterPromptItem {
  id: string;
  level: TeleprompterLevel;
  teks: string;
  suku_kata: string;
  fokus_artikulasi: string;
  panduan_bibir: string;
  durasi_rekomendasi_detik: number;
}

export interface TeleprompterWordAssessment {
  kata_target: string;
  ucapan_terdeteksi: string;
  status_kata: "benar" | "mendekati" | "salah";
  saran_kata: string;
}

export interface TeleprompterEvaluation {
  level: TeleprompterLevel;
  teks_target: string;
  transkripsi_ucapan_murid: string;
  ada_suara: boolean;
  is_benar: boolean;
  skor_akhir: number;
  bintang: number;
  predikat: "Sangat Baik (Benar)" | "Cukup Baik (Mendekati)" | "Perlu Latihan Lagi (Belum Tepat)";
  perbandingan_kata: TeleprompterWordAssessment[];
  ringkasan_penilaian: string;
  saran_artikulasi: string;
}

export type ArticulationMatchStatus = "BENAR / SUDAH TEPAT" | "SUDAH MENDEKATI" | "PERLU LATIHAN LAGI";

export interface SpeechEvaluation {
  status: string;
  bintang: number;
  pesan: string;
  detail_artikulasi: string;
  tips_bibir: string;
  skor_persen?: number;
  kesesuaian?: "Benar" | "Mendekati" | "Perlu Latihan";
}

export interface ArticulationEvaluation {
  status: ArticulationMatchStatus | string;
  kesesuaian: "Benar" | "Mendekati" | "Perlu Latihan";
  bintang: number;
  skor_persen: number;
  pesan: string;
  detail_artikulasi: string;
  tips_bibir: string;
}

export interface LetterGuide {
  letter: string;
  name: string;
  type: "vokal" | "konsonan";
  hand_sign_description: string;
  lip_shape_name: string;
  lip_shape_type: "A" | "I" | "U" | "E" | "O" | "BILABIAL" | "LABIODENTAL" | "ALVEOLAR" | "VELAR" | "SIBILANT" | "OPEN_RELAX";
  lip_guide: string;
  tactile_tip: string;
  example_word: string;
}

export interface SampleObject {
  nama: string;
  suku_kata: string;
  ejaan: string;
  kategori: string;
  emoji: string;
  deskripsi_singkat: string;
  panduan_bibir_ringkas: string;
  image_url: string;
}

export type KetuntasanLevel = "Mahir" | "Cakap" | "Berkembang";

export interface ThemeProgressInfo {
  themeId: string;
  themeName: string;
  icon: string;
  practiceCount: number;
  minRequired: number; // 3
  isCompleted: boolean;
  hasVideoPractice: boolean;
  avgScore: number;
  level: KetuntasanLevel;
}

export interface StudentCertificate {
  id: string;
  nomorSertifikat: string;
  studentName: string;
  studentClass: string;
  temaLatihan: string;
  kategoriKetuntasan: KetuntasanLevel;
  skorRataRata: number;
  totalLatihan: number;
  tanggalTerbit: number;
  guruNama: string;
  catatanGuru?: string;
  levelBadge: "Gold" | "Silver" | "Bronze";
  statusKenaikan?: "Level Naik" | "Tetap" | "Baru";
  previousLevel?: KetuntasanLevel;
  riwayatKenaikan?: {
    level: KetuntasanLevel;
    skor: number;
    waktu: number;
  }[];
}

export interface StudentEligibilitySummary {
  studentName: string;
  studentClass: string;
  isEligible: boolean;
  totalPracticeCount: number;
  hasVideoVocabularyPractice: boolean;
  themes: ThemeProgressInfo[];
  currentMasteryLevel: KetuntasanLevel;
  overallAvgScore: number;
  existingCertificate?: StudentCertificate;
  canUpgrade: boolean;
  upgradeMessage?: string;
}
