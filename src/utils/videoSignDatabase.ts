import { VideoSignItem, SPOKCategory, SPOKSentence } from "../types";
import { syncLocalSignsToCloud } from "./customSignDatabase";
import { syncLocalScannedWordsToCloud } from "./database";

const DB_NAME = "sibi_video_storage_v1";
const STORE_NAME = "video_items";
const LOCAL_STORAGE_KEY = "deaf_learning_video_signs_meta_v1";

// 32 Preset SIBI Vocabularies across SPOK
export const PRESET_VIDEO_VOCABULARY: VideoSignItem[] = [
  // ==================== SUBJEK (S) ====================
  {
    id: "s-saya",
    kata: "SAYA",
    suku_kata: "Sa - ya",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Orang",
    emoji: "🙋‍♂️",
    gesture_preset: "pointing_chest",
    deskripsi_isyarat: "Jari telunjuk tangan kanan menunjuk perlahan ke dada sendiri dengan mantap.",
    panduan_bibir: "Bibir terbuka agak lebar 'Sa', lalu santai 'ya'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "s-kamu",
    kata: "KAMU",
    suku_kata: "Ka - mu",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Orang",
    emoji: "👉",
    gesture_preset: "pointing_forward",
    deskripsi_isyarat: "Jari telunjuk tangan kanan lurus menunjuk ke arah lawan bicara di depan.",
    panduan_bibir: "Bibir terbuka 'Ka', kemudian mengerucut bulat 'mu'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "s-ibu",
    kata: "IBU",
    suku_kata: "I - bu",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Keluarga",
    emoji: "👩",
    gesture_preset: "touch_chin_cheek",
    deskripsi_isyarat: "Ibu jari terbuka menyentuh dagu atau pipi dengan lembut khas isyarat perempuan.",
    panduan_bibir: "Bibir tersenyum mendatar 'I', lalu menutup rapat dan membulat 'bu'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "s-ayah",
    kata: "AYAH",
    suku_kata: "A - yah",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Keluarga",
    emoji: "👨",
    gesture_preset: "touch_forehead",
    deskripsi_isyarat: "Ibu jari tangan terbuka menyentuh dahi samping kanan khas isyarat figur ayah.",
    panduan_bibir: "Mulut terbuka rileks 'A', lalu hembuskan nafas lembut 'yah'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "s-guru",
    kata: "GURU",
    suku_kata: "Gu - ru",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Pendidikan",
    emoji: "🧑‍🏫",
    gesture_preset: "teacher_teach",
    deskripsi_isyarat: "Kedua tangan membentuk huruf G lalu digerakkan maju dari samping kepala ke depan.",
    panduan_bibir: "Bibir membulat sedikit 'Gu', lidah melengkung di langit-langit 'ru'.",
    video_type: "builtin_animated",
    duration_seconds: 2.8,
  },
  {
    id: "s-teman",
    kata: "TEMAN",
    suku_kata: "Te - man",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Sosial",
    emoji: "🤝",
    gesture_preset: "interlock_fingers",
    deskripsi_isyarat: "Jari telunjuk kedua tangan saling mengait bergantian melambangkan kebersamaan.",
    panduan_bibir: "Ujung lidah di belakang gigi atas 'Te', lalu bibir menutup 'man'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "s-kami",
    kata: "KAMI",
    suku_kata: "Ka - mi",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Orang",
    emoji: "👥",
    gesture_preset: "circle_chest",
    deskripsi_isyarat: "Jari telunjuk menyentuh dada kanan lalu berputar melingkar ke dada kiri.",
    panduan_bibir: "Bibir terbuka 'Ka', bibir terkatup lalu tersenyum 'mi'.",
    video_type: "builtin_animated",
    duration_seconds: 2.6,
  },
  {
    id: "s-adik",
    kata: "ADIK",
    suku_kata: "A - dik",
    spok: "S",
    spok_label: "Subjek (Pelaku)",
    kategori_tema: "Keluarga",
    emoji: "🧒",
    gesture_preset: "hand_down_level",
    deskripsi_isyarat: "Telapak tangan menghadap ke bawah digerakkan pada ketinggian rendah.",
    panduan_bibir: "Mulut terbuka 'A', lidah menyentuh gigi atas lalu tahan 'dik'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },

  // ==================== PREDIKAT / KATA KERJA (P) ====================
  {
    id: "p-makan",
    kata: "MAKAN",
    suku_kata: "Ma - kan",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Aktivitas",
    emoji: "🍚",
    gesture_preset: "hand_to_mouth",
    deskripsi_isyarat: "Ujung-ujung jari tangan kanan menguncup, digerakkan mendekati mulut 2 kali berulang.",
    panduan_bibir: "Kedua bibir terkatup rapat 'Ma', lalu mulut terbuka lebar 'kan'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "p-minum",
    kata: "MINUM",
    suku_kata: "Mi - num",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Aktivitas",
    emoji: "🥛",
    gesture_preset: "tilt_cup",
    deskripsi_isyarat: "Tangan membentuk huruf C seperti memegang cangkir, dimiringkan ke arah mulut.",
    panduan_bibir: "Bibir menutup rapat 'Mi', lalu mulut agak maju dan menutup 'num'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "p-belajar",
    kata: "BELAJAR",
    suku_kata: "Be - la - jar",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Pendidikan",
    emoji: "✏️",
    gesture_preset: "palm_to_head",
    deskripsi_isyarat: "Ujung jari tangan kanan mengambil dari telapak kiri lalu diarahkan ke dahi.",
    panduan_bibir: "Bibir rapat 'Be', lidah di atas 'la', lalu gigi bersiap 'jar'.",
    video_type: "builtin_animated",
    duration_seconds: 2.8,
  },
  {
    id: "p-membaca",
    kata: "MEMBACA",
    suku_kata: "Mem - ba - ca",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Pendidikan",
    emoji: "📖",
    gesture_preset: "scan_v_fingers",
    deskripsi_isyarat: "Dua jari (huruf V) melambangkan mata menatap dan bergerak naik turun di atas telapak kiri.",
    panduan_bibir: "Bibir merapat 'Mem', terbuka 'ba', lidah bersuara desis 'ca'.",
    video_type: "builtin_animated",
    duration_seconds: 2.7,
  },
  {
    id: "p-menulis",
    kata: "MENULIS",
    suku_kata: "Me - nu - lis",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Pendidikan",
    emoji: "📝",
    gesture_preset: "write_on_palm",
    deskripsi_isyarat: "Tangan kanan memegang pena imajiner menggores di atas telapak tangan kiri.",
    panduan_bibir: "Bibir terkatup 'Me', mengerucut bulat 'nu', lalu desis lembut 'lis'.",
    video_type: "builtin_animated",
    duration_seconds: 2.6,
  },
  {
    id: "p-melihat",
    kata: "MELIHAT",
    suku_kata: "Me - li - hat",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Indra",
    emoji: "👀",
    gesture_preset: "v_from_eyes",
    deskripsi_isyarat: "Dua jari tangan kanan (V) diarahkan dari mata ke arah depan objek.",
    panduan_bibir: "Bibir terkatup 'Me', lidah melentur 'li', lalu buka hembuskan 'hat'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "p-bermain",
    kata: "BERMAIN",
    suku_kata: "Ber - ma - in",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Aktivitas",
    emoji: "⚽",
    gesture_preset: "shake_y_hands",
    deskripsi_isyarat: "Kedua tangan membentuk huruf Y lalu digoyang-goyangkan dengan gembira.",
    panduan_bibir: "Bibir merapat 'Ber', buka santai 'ma', lalu mendatar 'in'.",
    video_type: "builtin_animated",
    duration_seconds: 2.6,
  },
  {
    id: "p-membantu",
    kata: "MEMBANTU",
    suku_kata: "Mem - ban - tu",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Sosial",
    emoji: "🤲",
    gesture_preset: "lift_fist",
    deskripsi_isyarat: "Tangan kiri menopang kepalan tangan kanan yang mengacung ibu jari lalu diangkat maju.",
    panduan_bibir: "Bibir rapat 'Mem', lalu 'ban', kemudian mengerucut 'tu'.",
    video_type: "builtin_animated",
    duration_seconds: 2.7,
  },
  {
    id: "p-memasak",
    kata: "MEMASAK",
    suku_kata: "Me - ma - sak",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Aktivitas",
    emoji: "🍳",
    gesture_preset: "stir_pot",
    deskripsi_isyarat: "Tangan kanan membuat gerakan membalik atau mengaduk di atas telapak kiri.",
    panduan_bibir: "Bibir terkatup 'Me', lalu 'ma', diakhiri 'sak'.",
    video_type: "builtin_animated",
    duration_seconds: 2.6,
  },
  {
    id: "p-suka",
    kata: "SUKA",
    suku_kata: "Su - ka",
    spok: "P",
    spok_label: "Predikat (Aktivitas)",
    kategori_tema: "Emosi",
    emoji: "❤️",
    gesture_preset: "rub_chest_heart",
    deskripsi_isyarat: "Ibu jari dan jari tengah menempel di dada lalu ditarik ke depan sambil menguncup.",
    panduan_bibir: "Bibir mengerucut 'Su', lalu terbuka santai 'ka'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },

  // ==================== OBJEK (O) ====================
  {
    id: "o-buku",
    kata: "BUKU",
    suku_kata: "Bu - ku",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Benda Belajar",
    emoji: "📚",
    gesture_preset: "open_book_palms",
    deskripsi_isyarat: "Kedua telapak tangan menempel rapat lalu dibuka perlahan seperti membuka buku.",
    panduan_bibir: "Bibir membulat 'Bu', lalu mengerucut lagi 'ku'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-nasi",
    kata: "NASI",
    suku_kata: "Na - si",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Makanan",
    emoji: "🍚",
    gesture_preset: "spoon_rice",
    deskripsi_isyarat: "Tangan kiri membentuk mangkuk, tangan kanan menyendok butiran nasi ke atas.",
    panduan_bibir: "Lidah di belakang gigi atas 'Na', bibir tersenyum desis 'si'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-air",
    kata: "AIR",
    suku_kata: "A - ir",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Minuman",
    emoji: "💧",
    gesture_preset: "w_chin_tap",
    deskripsi_isyarat: "Tangan kanan membentuk huruf W menyentuh dagu dua kali lembut.",
    panduan_bibir: "Mulut terbuka rileks 'A', bibir mendatar 'ir'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-susu",
    kata: "SUSU",
    suku_kata: "Su - su",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Minuman",
    emoji: "🥛",
    gesture_preset: "squeeze_fist",
    deskripsi_isyarat: "Tangan kanan mengepal lalu membuka-menutup ritmis seperti memerah susu.",
    panduan_bibir: "Bibir mengerucut dua kali 'Su - su'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-apel",
    kata: "APEL",
    suku_kata: "A - pel",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Buah",
    emoji: "🍎",
    gesture_preset: "twist_cheek",
    deskripsi_isyarat: "Buku jari telunjuk tangan kanan diputar di pipi seperti menggigit buah apel.",
    panduan_bibir: "Mulut terbuka 'A', lalu bibir menutup dan mendatar 'pel'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-rumah",
    kata: "RUMAH",
    suku_kata: "Ru - mah",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Tempat",
    emoji: "🏠",
    gesture_preset: "roof_shape",
    deskripsi_isyarat: "Ujung jari kedua tangan saling bersentuhan miring membentuk atap rumah.",
    panduan_bibir: "Bibir maju 'Ru', lalu mulut terbuka hembuskan nafas 'mah'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-sekolah",
    kata: "SEKOLAH",
    suku_kata: "Se - ko - lah",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Tempat",
    emoji: "🏫",
    gesture_preset: "clap_palms_flat",
    deskripsi_isyarat: "Kedua telapak tangan menepuk mendatar dua kali melambangkan tempat belajar sekolah.",
    panduan_bibir: "Bibir desis 'Se', membulat 'ko', lalu terbuka 'lah'.",
    video_type: "builtin_animated",
    duration_seconds: 2.7,
  },
  {
    id: "o-bola",
    kata: "BOLA",
    suku_kata: "Bo - la",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Mainan",
    emoji: "⚽",
    gesture_preset: "curve_ball_hands",
    deskripsi_isyarat: "Kedua tangan melengkung berhadapan membentuk lingkaran bola bulat.",
    panduan_bibir: "Bibir membulat 'Bo', lidah ke langit-langit 'la'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },
  {
    id: "o-baju",
    kata: "BAJU",
    suku_kata: "Ba - ju",
    spok: "O",
    spok_label: "Objek (Sasaran/Benda)",
    kategori_tema: "Pakaian",
    emoji: "👕",
    gesture_preset: "pinch_shirt",
    deskripsi_isyarat: "Ibu jari dan telunjuk mencubit sedikit kain pakaian di bagian dada lalu digoyangkan.",
    panduan_bibir: "Bibir merapat terbuka 'Ba', lalu bibir membulat maju 'ju'.",
    video_type: "builtin_animated",
    duration_seconds: 2.5,
  },

  // ==================== KETERANGAN (K) ====================
  {
    id: "k-di-sekolah",
    kata: "DI SEKOLAH",
    suku_kata: "Di Se - ko - lah",
    spok: "K",
    spok_label: "Keterangan (Tempat)",
    kategori_tema: "Tempat",
    emoji: "🏫",
    gesture_preset: "point_down_school",
    deskripsi_isyarat: "Telunjuk menunjuk ke bawah (DI), diikuti tepukan telapak sekolah.",
    panduan_bibir: "Lidah sentuh gigi atas 'Di', lalu 'Se-ko-lah'.",
    video_type: "builtin_animated",
    duration_seconds: 3.0,
  },
  {
    id: "k-di-rumah",
    kata: "DI RUMAH",
    suku_kata: "Di Ru - mah",
    spok: "K",
    spok_label: "Keterangan (Tempat)",
    kategori_tema: "Tempat",
    emoji: "🏡",
    gesture_preset: "point_down_roof",
    deskripsi_isyarat: "Telunjuk menunjuk ke bawah (DI), lalu kedua tangan membentuk atap segitiga (RUMAH).",
    panduan_bibir: "Ujung lidah 'Di', bibir maju 'Ru', lalu 'mah'.",
    video_type: "builtin_animated",
    duration_seconds: 3.0,
  },
  {
    id: "k-pagi-hari",
    kata: "PAGI HARI",
    suku_kata: "Pa - gi Ha - ri",
    spok: "K",
    spok_label: "Keterangan (Waktu)",
    kategori_tema: "Waktu",
    emoji: "🌅",
    gesture_preset: "sunrise_arm",
    deskripsi_isyarat: "Tangan kanan naik tegak perlahan dari balik lengan kiri seperti matahari terbit.",
    panduan_bibir: "Bibir rapat 'Pa', lidah ke belakang 'gi', lalu 'Ha-ri'.",
    video_type: "builtin_animated",
    duration_seconds: 3.0,
  },
  {
    id: "k-sore-hari",
    kata: "SORE HARI",
    suku_kata: "So - re Ha - ri",
    spok: "K",
    spok_label: "Keterangan (Waktu)",
    kategori_tema: "Waktu",
    emoji: "🌇",
    gesture_preset: "sunset_arm",
    deskripsi_isyarat: "Tangan kanan melengkung turun perlahan melambangkan matahari terbenam di ufuk barat.",
    panduan_bibir: "Bibir membulat 'So', lidah lentik 're', 'Ha-ri'.",
    video_type: "builtin_animated",
    duration_seconds: 3.0,
  },
  {
    id: "k-setiap-hari",
    kata: "SETIAP HARI",
    suku_kata: "Se - ti - ap Ha - ri",
    spok: "K",
    spok_label: "Keterangan (Waktu)",
    kategori_tema: "Waktu",
    emoji: "📅",
    gesture_preset: "thumb_down_repeated",
    deskripsi_isyarat: "Buku jari tangan digoreskan berulang di pipi/dada melambangkan rutinitas harian.",
    panduan_bibir: "Bibir desis 'Se', 'ti-ap', lalu 'Ha-ri'.",
    video_type: "builtin_animated",
    duration_seconds: 3.0,
  },
  {
    id: "k-dengan-senang",
    kata: "DENGAN SENANG",
    suku_kata: "De - ngan Se - nang",
    spok: "K",
    spok_label: "Keterangan (Cara/Suasana)",
    kategori_tema: "Perasaan",
    emoji: "😊",
    gesture_preset: "circle_chest_smile",
    deskripsi_isyarat: "Kedua telapak terbuka mengusap dada berputar ke atas diiringi senyum ceria.",
    panduan_bibir: "Mulut senyum lebar 'De-ngan Se-nang' ceria.",
    video_type: "builtin_animated",
    duration_seconds: 3.0,
  },
];

// Preset SPOK sentences for quick practice
export const PRESET_SPOK_SENTENCES = [
  {
    id: "sent-1",
    judul: "Belajar di Sekolah",
    deskripsi: "Kalimat aktivitas belajar sehari-hari siswa di kelas.",
    subjekId: "s-saya",
    predikatId: "p-belajar",
    objekId: "o-buku",
    keteranganId: "k-di-sekolah",
  },
  {
    id: "sent-2",
    judul: "Makan di Rumah",
    deskripsi: "Kalimat kegiatan makan bersama keluarga di rumah.",
    subjekId: "s-saya",
    predikatId: "p-makan",
    objekId: "o-nasi",
    keteranganId: "k-di-rumah",
  },
  {
    id: "sent-3",
    judul: "Ibu Membaca Buku",
    deskripsi: "Kegiatan ibu membaca buku pada waktu pagi hari.",
    subjekId: "s-ibu",
    predikatId: "p-membaca",
    objekId: "o-buku",
    keteranganId: "k-pagi-hari",
  },
  {
    id: "sent-4",
    judul: "Bermain Bola Sore Hari",
    deskripsi: "Aktivitas menyenangkan bersama kawan saat sore.",
    subjekId: "s-kami",
    predikatId: "p-bermain",
    objekId: "o-bola",
    keteranganId: "k-sore-hari",
  },
  {
    id: "sent-5",
    judul: "Guru Membantu Murid",
    deskripsi: "Sikap mulia guru mendampingi murid dengan gembira.",
    subjekId: "s-guru",
    predikatId: "p-membantu",
    objekId: "o-sekolah",
    keteranganId: "k-dengan-senang",
  },
  {
    id: "sent-6",
    judul: "Adik Minum Susu",
    deskripsi: "Kebiasaan sehat adik minum susu setiap hari.",
    subjekId: "s-adik",
    predikatId: "p-minum",
    objekId: "o-susu",
    keteranganId: "k-setiap-hari",
  },
];

// ==================== INDEXED-DB PERSISTENCE FOR LARGE VIDEOS ====================

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB not available"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event: any) => {
      const db = event.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// In-memory cache
let cachedCustomItems: VideoSignItem[] | null = null;

export interface VideoDisplaySettings {
  showOnlyCustomVideos: boolean;
  defaultPlaybackSpeed: number;
  defaultMirrored: boolean;
  updatedAt?: number;
  deletedWords?: string[];
}

export function isImageMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  if (url.startsWith("data:image/")) return true;
  return /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i.test(url);
}

/**
 * Generates an instant lightweight JPEG first-frame poster (~13KB, CDN immutable cached)
 * from any Cloudinary video URL so video cards & modals never show a blank black box.
 */
export function getVideoPosterUrl(url?: string | null): string | null {
  if (!url || isImageMediaUrl(url)) return url || null;
  if (url.includes("res.cloudinary.com") && url.includes("/video/upload/")) {
    const withTransform = url.replace(
      "/video/upload/",
      "/video/upload/so_0.1,w_480,q_auto,f_jpg/"
    );
    return withTransform.replace(/\.(webm|mp4|mov|ogg|mkv)(\?.*)?$/i, ".jpg");
  }
  return null;
}

/**
 * Generates a fast H.264 MP4 stream URL for Cloudinary videos so iOS Safari
 * and mobile browsers without native VP8/VP9 WebM hardware decoding play immediately.
 */
export function getVideoMp4FallbackUrl(url?: string | null): string | null {
  if (!url || isImageMediaUrl(url)) return null;
  if (url.includes("res.cloudinary.com") && url.includes("/video/upload/")) {
    const withTransform = url.replace(
      "/video/upload/",
      "/video/upload/f_mp4,vc_h264,q_auto,w_640/"
    );
    return withTransform.replace(/\.(webm|mp4|mov|ogg|mkv)(\?.*)?$/i, ".mp4");
  }
  return null;
}

const preloadedVideoUrls = new Set<string>();

/**
 * Proactively warms browser HTTP cache for a video's poster frame and initial video bytes
 * so clicking a card starts playback in the centered modal with zero black-screen wait.
 */
export function preloadVideoAsset(url?: string | null): void {
  if (typeof window === "undefined" || !url || url.startsWith("data:")) return;
  const cleanUrl = url.trim();
  if (!cleanUrl || preloadedVideoUrls.has(cleanUrl)) return;
  preloadedVideoUrls.add(cleanUrl);

  const poster = getVideoPosterUrl(cleanUrl);
  if (poster) {
    const img = new Image();
    img.decoding = "async";
    img.src = poster;
  }

  if (!isImageMediaUrl(cleanUrl)) {
    const isAppleWebKit =
      typeof navigator !== "undefined" &&
      /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) &&
      !/Chrome|Chromium|Edg/.test(navigator.userAgent);
    const streamUrl =
      (isAppleWebKit && getVideoMp4FallbackUrl(cleanUrl)) || cleanUrl;

    fetch(streamUrl, {
      method: "GET",
      headers: { Range: "bytes=0-262143" },
      mode: "cors",
    }).catch(() => {});
  }
}

const VIDEO_SETTINGS_LOCAL_KEY = "deaf_learning_video_display_settings_v1";

export function getCachedVideoDisplaySettings(): VideoDisplaySettings {
  try {
    const raw = localStorage.getItem(VIDEO_SETTINGS_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        showOnlyCustomVideos:
          typeof parsed.showOnlyCustomVideos === "boolean"
            ? parsed.showOnlyCustomVideos
            : true,
        defaultPlaybackSpeed: Number(parsed.defaultPlaybackSpeed) || 1.0,
        defaultMirrored: Boolean(parsed.defaultMirrored),
        updatedAt: Number(parsed.updatedAt) || 0,
        deletedWords: Array.isArray(parsed.deletedWords)
          ? parsed.deletedWords
          : [],
      };
    }
  } catch {}
  return {
    showOnlyCustomVideos: true,
    defaultPlaybackSpeed: 1.0,
    defaultMirrored: false,
    updatedAt: 0,
    deletedWords: [],
  };
}

export async function fetchVideoDisplaySettings(): Promise<VideoDisplaySettings> {
  try {
    const res = await fetch("/api/video-settings", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const settings: VideoDisplaySettings = {
          showOnlyCustomVideos:
            typeof json.data.showOnlyCustomVideos === "boolean"
              ? json.data.showOnlyCustomVideos
              : true,
          defaultPlaybackSpeed: Number(json.data.defaultPlaybackSpeed) || 1.0,
          defaultMirrored: Boolean(json.data.defaultMirrored),
          updatedAt: Number(json.data.updatedAt) || 0,
          deletedWords: Array.isArray(json.data.deletedWords)
            ? json.data.deletedWords
            : [],
        };
        try {
          localStorage.setItem(VIDEO_SETTINGS_LOCAL_KEY, JSON.stringify(settings));
        } catch {}
        return settings;
      }
    }
  } catch (err) {
    console.warn("Offline fallback for video display settings:", err);
  }
  return getCachedVideoDisplaySettings();
}

export async function saveVideoDisplaySettings(
  patch: Partial<VideoDisplaySettings>
): Promise<VideoDisplaySettings> {
  const optimistic: VideoDisplaySettings = {
    ...getCachedVideoDisplaySettings(),
    ...patch,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(VIDEO_SETTINGS_LOCAL_KEY, JSON.stringify(optimistic));
  } catch {}

  try {
    const res = await fetch("/api/video-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(optimistic),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const synced: VideoDisplaySettings = {
          showOnlyCustomVideos:
            typeof json.data.showOnlyCustomVideos === "boolean"
              ? json.data.showOnlyCustomVideos
              : optimistic.showOnlyCustomVideos,
          defaultPlaybackSpeed:
            Number(json.data.defaultPlaybackSpeed) ||
            optimistic.defaultPlaybackSpeed,
          defaultMirrored: Boolean(json.data.defaultMirrored),
          updatedAt: Number(json.data.updatedAt) || optimistic.updatedAt,
          deletedWords: Array.isArray(json.data.deletedWords)
            ? json.data.deletedWords
            : optimistic.deletedWords || [],
        };
        try {
          localStorage.setItem(VIDEO_SETTINGS_LOCAL_KEY, JSON.stringify(synced));
        } catch {}
        window.dispatchEvent(
          new CustomEvent("sibi_video_settings_updated", { detail: synced })
        );
        return synced;
      }
    }
  } catch (err) {
    console.warn("Could not sync video settings to cloud:", err);
  }

  window.dispatchEvent(
    new CustomEvent("sibi_video_settings_updated", { detail: optimistic })
  );
  return optimistic;
}

// Fetch custom videos from authoritative server/cloud endpoint with offline fallback to IndexedDB
export async function getAllCustomVideos(): Promise<VideoSignItem[]> {
  let localItems: VideoSignItem[] = [];

  try {
    const db = await openDB();
    localItems = await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve(getFallbackLocalStorageItems());
    });
  } catch (err) {
    localItems = getFallbackLocalStorageItems();
  }

  // First push any unsynced local data: recordings before reconciling with authoritative server state
  const pendingLocalDataItems = localItems.filter(
    (it) => it && it.id !== "temp-new" && it.video_url?.startsWith("data:")
  );
  if (pendingLocalDataItems.length > 0) {
    try {
      await syncLocalVideosToCloud();
    } catch {}
  }

  // Fetch authoritative Cloud/Server list so every device (PC, HP, Tablet) shows the exact same videos
  try {
    const res = await fetch("/api/custom-videos", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const serverItems: VideoSignItem[] = json.data;

        // Replace local IndexedDB & localStorage cache with authoritative server state (removes deleted zombie items!)
        try {
          const db = await openDB();
          await new Promise<void>((resolve) => {
            const tx = db.transaction(STORE_NAME, "readwrite");
            const store = tx.objectStore(STORE_NAME);
            store.clear();
            serverItems.forEach((si) => store.put(si));
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch (e) {
          console.warn("Could not reconcile IndexedDB with server items:", e);
        }

        cachedCustomItems = serverItems;
        saveFallbackLocalStorageItems(serverItems);
        return serverItems;
      }
    }
  } catch (networkErr) {
    console.info("Server custom videos sync skipped (offline fallback):", networkErr);
  }

  cachedCustomItems = localItems;
  return localItems;
}

function getFallbackLocalStorageItems(): VideoSignItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFallbackLocalStorageItems(items: VideoSignItem[]) {
  try {
    // Only store lightweight metadata in localStorage without heavy video payloads
    const light = items.map((i) => ({
      ...i,
      video_url: i.video_url?.startsWith("data:") ? i.video_url.slice(0, 80) + "..." : i.video_url,
    }));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(light));
  } catch (e) {
    console.warn("Could not save to localStorage fallback:", e);
  }
}

export interface StorageConfigInfo {
  success: boolean;
  activeProvider: "cloudinary" | "supabase" | "server_storage";
  cloudinary: {
    isConfigured: boolean;
    cloudName: string;
  };
  supabase: {
    isConfigured: boolean;
    url: string;
    bucket: string;
  };
  serverStorage: {
    active: boolean;
    publicUrlPrefix: string;
  };
  message: string;
}

export async function fetchStorageConfig(): Promise<StorageConfigInfo | null> {
  try {
    const res = await fetch("/api/storage-config", { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn("Could not fetch storage config:", e);
  }
  return null;
}

export async function uploadVideoFile(
  fileOrBlob: File | Blob,
  wordName: string
): Promise<{ success: boolean; publicUrl: string; provider: string; message: string }> {
  // 1. Try uploading as multipart FormData (standard stream, ideal for cloud storage)
  try {
    const formData = new FormData();
    const filename =
      fileOrBlob instanceof File
        ? fileOrBlob.name
        : `${wordName.toLowerCase()}_${Date.now()}.webm`;
    formData.append("video", fileOrBlob, filename);
    formData.append("kata", wordName);

    const res = await fetch("/api/upload-video", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.publicUrl) {
        return {
          success: true,
          publicUrl: data.publicUrl,
          provider: data.provider,
          message: data.message,
        };
      }
    }
  } catch (err) {
    console.warn("FormData upload failed, trying JSON fallback:", err);
  }

  // 2. Fallback: convert to base64 DataURL and send
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(fileOrBlob);
    });

    const res = await fetch("/api/upload-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoDataUrl: dataUrl, kata: wordName }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.publicUrl) {
        return {
          success: true,
          publicUrl: data.publicUrl,
          provider: data.provider,
          message: data.message,
        };
      }
    }
  } catch (err2) {
    console.error("Fallback upload error:", err2);
  }

  throw new Error("Gagal mengunggah video ke cloud storage.");
}

export async function saveCustomVideoItem(item: VideoSignItem): Promise<VideoSignItem> {
  let updatedItem: VideoSignItem = { ...item };

  // If item has a local data: URL, upload it automatically to cloud storage so other devices can access it!
  if (updatedItem.video_url && updatedItem.video_url.startsWith("data:")) {
    try {
      const res = await fetch("/api/upload-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoDataUrl: updatedItem.video_url,
          kata: updatedItem.kata,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.publicUrl) {
          updatedItem.video_url = json.publicUrl;
          updatedItem.cloud_provider = json.provider;
        }
      }
    } catch (e) {
      console.warn("Pre-upload dataURL error:", e);
    }
  }

  // 1. Save to IndexedDB for local offline cache
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(updatedItem);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn("IndexedDB put failed:", e);
  }

  // 2. Update in-memory cache
  if (cachedCustomItems) {
    const idx = cachedCustomItems.findIndex(
      (x) =>
        x.id === updatedItem.id ||
        x.kata.trim().toUpperCase() === updatedItem.kata.trim().toUpperCase()
    );
    if (idx >= 0) cachedCustomItems[idx] = updatedItem;
    else cachedCustomItems.unshift(updatedItem);
  } else {
    cachedCustomItems = [updatedItem];
  }
  saveFallbackLocalStorageItems(cachedCustomItems);

  // 3. Sync to server backend & online database (Cloudinary / Supabase / server json)
  try {
    const res = await fetch("/api/custom-videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedItem),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        updatedItem = json.data;
        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, "readwrite");
          const store = tx.objectStore(STORE_NAME);
          store.put(updatedItem);
        } catch (idbErr) {
          console.warn("Could not sync server record to IndexedDB:", idbErr);
        }
      }
    }
  } catch (err) {
    console.warn("Network error syncing video to online database:", err);
  }

  window.dispatchEvent(new CustomEvent("sibi_video_updated", { detail: { id: updatedItem.id } }));
  return updatedItem;
}

export async function deleteCustomVideoItem(
  id: string,
  kata?: string
): Promise<void> {
  const cleanKata = (kata || "").trim().toUpperCase();

  // 1. Delete from IndexedDB (matching id or kata)
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const getAllReq = store.getAll();
      getAllReq.onsuccess = () => {
        const list: VideoSignItem[] = getAllReq.result || [];
        list.forEach((it) => {
          if (
            it.id === id ||
            (cleanKata && it.kata.trim().toUpperCase() === cleanKata)
          ) {
            store.delete(it.id);
          }
        });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (e) {
    console.warn("IndexedDB delete failed:", e);
  }

  if (cachedCustomItems) {
    cachedCustomItems = cachedCustomItems.filter(
      (x) =>
        x.id !== id &&
        (!cleanKata || x.kata.trim().toUpperCase() !== cleanKata)
    );
    saveFallbackLocalStorageItems(cachedCustomItems);
  }

  // 2. AWAIT server & Cloudinary deletion so subsequent loadData() never sees stale asset
  try {
    const query = cleanKata ? `?kata=${encodeURIComponent(cleanKata)}` : "";
    await fetch(`/api/custom-videos/${encodeURIComponent(id)}${query}`, {
      method: "DELETE",
    });
  } catch (err) {
    console.warn("Network error deleting video from server:", err);
  }

  window.dispatchEvent(new CustomEvent("sibi_video_updated", { detail: { id } }));
}

/**
 * Returns merged list: custom items enriched with preset metadata + remaining presets
 */
export async function getMergedVideoVocabularies(): Promise<VideoSignItem[]> {
  const customList = await getAllCustomVideos();
  const customMap = new Map<string, VideoSignItem>();

  // Sort oldest -> newest (preferring real video streams over static images) so newest wins in map
  const sortedCustom = [...customList].sort((a, b) => {
    const aIsImg = isImageMediaUrl(a?.video_url);
    const bIsImg = isImageMediaUrl(b?.video_url);
    if (aIsImg !== bIsImg) return aIsImg ? -1 : 1;
    return (Number(a?.updated_at || a?.created_at || 0)) - (Number(b?.updated_at || b?.created_at || 0));
  });

  sortedCustom.forEach((c) => {
    if (!c || c.id === "temp-new") return;
    customMap.set(c.id, c);
    if (c.kata) {
      customMap.set(c.kata.trim().toUpperCase(), c);
    }
  });

  // Apply custom overrides to presets while keeping canonical preset ID & SPOK across all devices
  const presetsWithOverrides = PRESET_VIDEO_VOCABULARY.map((p) => {
    const override =
      customMap.get(p.id) || customMap.get(p.kata.trim().toUpperCase());
    if (!override || !override.video_url?.trim()) return p;

    return {
      ...p,
      ...override,
      id: p.id,
      kata: p.kata,
      suku_kata: override.suku_kata || p.suku_kata,
      spok: p.spok,
      spok_label: p.spok_label,
      kategori_tema:
        override.kategori_tema && override.kategori_tema !== "Umum"
          ? override.kategori_tema
          : p.kategori_tema,
      emoji: override.emoji || p.emoji,
      gesture_preset: p.gesture_preset,
      deskripsi_isyarat: override.deskripsi_isyarat || p.deskripsi_isyarat,
      panduan_bibir: override.panduan_bibir || p.panduan_bibir,
      is_custom: true,
    };
  });

  // Pure brand-new words not in PRESET_VIDEO_VOCABULARY
  const presetKeys = new Set(
    PRESET_VIDEO_VOCABULARY.map((p) => p.kata.trim().toUpperCase())
  );
  const presetIds = new Set(PRESET_VIDEO_VOCABULARY.map((p) => p.id));

  // Deduplicate brand-new custom items by normalized word (newest first)
  const seenBrandNew = new Set<string>();
  const brandNewCustomItems: VideoSignItem[] = [];
  for (let i = sortedCustom.length - 1; i >= 0; i--) {
    const c = sortedCustom[i];
    if (!c || c.id === "temp-new") continue;
    const normWord = (c.kata || "").trim().toUpperCase();
    if (!normWord || presetKeys.has(normWord) || presetIds.has(c.id)) continue;
    if (seenBrandNew.has(normWord)) continue;
    seenBrandNew.add(normWord);
    brandNewCustomItems.push({
      ...c,
      kata: normWord,
      is_custom: Boolean(c.video_url?.trim()),
    });
  }

  return [...brandNewCustomItems, ...presetsWithOverrides];
}

/**
 * Computes the effective vocabulary list displayed to the user:
 * - Directly displays ONLY user-created videos (items with real `video_url`) by default.
 * - Built-in animations are ONLY displayed if:
 *   (a) a user-created video for that preset word was explicitly deleted (`deletedWords`), OR
 *   (b) ALL user-created videos have been deleted (`userVideos.length === 0`), OR
 *   (c) `showOnlyCustomVideos` is explicitly turned off in Cloud settings.
 */
export function computeEffectiveVideoVocabularies(
  mergedList: VideoSignItem[],
  settings: VideoDisplaySettings
): VideoSignItem[] {
  const userVideos = mergedList.filter((item) =>
    Boolean(item?.video_url && item.video_url.trim())
  );

  if (userVideos.length === 0 || !settings.showOnlyCustomVideos) {
    return mergedList;
  }

  const deletedSet = new Set(
    (settings.deletedWords || []).map((w) => String(w).trim().toUpperCase())
  );

  return mergedList.filter((item) => {
    if (item?.video_url && item.video_url.trim()) return true;
    const normWord = (item?.kata || "").trim().toUpperCase();
    return deletedSet.has(normWord);
  });
}

/**
 * Export all custom videos to a downloadable JSON file
 */
export function exportCustomVideosToJSON(items: VideoSignItem[]): void {
  const customOnly = items.filter((i) => i.is_custom || i.video_url);
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(customOnly, null, 2));
  const dlAnchorElem = document.createElement("a");
  dlAnchorElem.setAttribute("href", dataStr);
  dlAnchorElem.setAttribute("download", `koleksi_video_sibi_guru_${Date.now()}.json`);
  dlAnchorElem.click();
}

/**
 * Import custom videos from JSON text into IndexedDB and server
 */
export async function importCustomVideosFromJSON(jsonText: string): Promise<number> {
  try {
    const items = JSON.parse(jsonText);
    if (!Array.isArray(items)) return 0;

    let validCount = 0;
    for (const item of items) {
      if (item.id && item.kata) {
        await saveCustomVideoItem({
          ...item,
          is_custom: true,
        });
        validCount++;
      }
    }

    // Sync bulk to server
    fetch("/api/custom-videos/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    }).catch(() => {});

    return validCount;
  } catch (e) {
    console.error("Import error:", e);
    return 0;
  }
}

/**
 * Automatically find any local videos in IndexedDB (base64 or local server files)
 * and upload them to Cloudinary CDN so they work on all devices.
 */
export async function syncLocalVideosToCloud(): Promise<{ count: number; items: VideoSignItem[] }> {
  try {
    const db = await openDB();
    const allItems: VideoSignItem[] = await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });

    const localUnsynced = allItems.filter(
      (item) => item.video_url && (item.video_url.startsWith("data:") || item.video_url.startsWith("/uploads/"))
    );

    if (localUnsynced.length === 0) {
      return { count: 0, items: allItems };
    }

    const res = await fetch("/api/sync-local-assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videos: localUnsynced }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.updatedVideos)) {
        // Update IndexedDB with the new CDN URLs
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        data.updatedVideos.forEach((uv: VideoSignItem) => store.put(uv));
        window.dispatchEvent(new CustomEvent("sibi_video_updated", { detail: { action: "sync_all" } }));
        return { count: data.syncedVideos || localUnsynced.length, items: data.updatedVideos };
      }
    }
  } catch (err) {
    console.warn("Could not sync local videos to cloud:", err);
  }
  return { count: 0, items: [] };
}

/**
 * Sync ALL local browser assets (Videos, Teacher Signs & Scanned Object Words) to Cloud
 */
export async function syncAllLocalAssetsToCloud(): Promise<{
  syncedVideos: number;
  syncedSigns: number;
  syncedWords: number;
  message: string;
}> {
  const [videoResult, signResult, wordResult] = await Promise.allSettled([
    syncLocalVideosToCloud(),
    syncLocalSignsToCloud(),
    syncLocalScannedWordsToCloud(),
  ]);

  const syncedVideos = videoResult.status === "fulfilled" ? videoResult.value.count : 0;
  const syncedSigns = signResult.status === "fulfilled" ? signResult.value.count : 0;
  const syncedWords = wordResult.status === "fulfilled" ? wordResult.value.count : 0;

  return {
    syncedVideos,
    syncedSigns,
    syncedWords,
    message:
      syncedVideos > 0 || syncedSigns > 0 || syncedWords > 0
        ? `Sukses mengunggah ${syncedWords} foto kosa kata benda, ${syncedVideos} video, dan ${syncedSigns} foto isyarat ke Cloud online!`
        : `Semua aset (Foto Benda, Video, & Isyarat) sudah tersimpan online di Cloud & siap dibuka di semua perangkat.`,
  };
}

// Background auto-sync check on startup if running in browser
if (typeof window !== "undefined") {
  setTimeout(() => {
    syncAllLocalAssetsToCloud().catch(() => {});
  }, 2000);
}

