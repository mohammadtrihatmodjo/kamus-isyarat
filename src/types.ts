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
  | "kosa_kata_video";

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
  duration_seconds?: number;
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
  detected_letter: string;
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
