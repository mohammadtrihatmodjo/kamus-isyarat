import { VideoSignItem, SPOKCategory, SPOKSentence } from "../types";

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

// Fetch custom videos from server endpoint with fallback to IndexedDB and localStorage
export async function getAllCustomVideos(): Promise<VideoSignItem[]> {
  let localItems: VideoSignItem[] = [];

  // 1. Try reading from local IndexedDB first for instant rendering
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
    console.warn("IndexedDB read warning, using fallback:", err);
    localItems = getFallbackLocalStorageItems();
  }

  // 2. Fetch server persistent storage to sync across published links & devices
  try {
    const res = await fetch("/api/custom-videos", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const serverItems: VideoSignItem[] = json.data;

        // Merge server items with local items (server items take precedence or fill missing)
        const itemMap = new Map<string, VideoSignItem>();
        localItems.forEach((it) => itemMap.set(it.id, it));
        serverItems.forEach((it) => itemMap.set(it.id, it));

        const merged = Array.from(itemMap.values());

        // Update IndexedDB with server items in background
        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, "readwrite");
          const store = tx.objectStore(STORE_NAME);
          serverItems.forEach((si) => store.put(si));
        } catch (e) {
          console.warn("Could not sync server items to IndexedDB:", e);
        }

        cachedCustomItems = merged;
        saveFallbackLocalStorageItems(merged);
        return merged;
      }
    }
  } catch (networkErr) {
    console.info("Server custom videos sync skipped (offline or local mode):", networkErr);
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

export async function saveCustomVideoItem(item: VideoSignItem): Promise<void> {
  // 1. Save to IndexedDB immediately for instant offline playback
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn("IndexedDB put failed:", e);
  }

  // 2. Update in-memory cache
  if (cachedCustomItems) {
    const idx = cachedCustomItems.findIndex((x) => x.id === item.id);
    if (idx >= 0) cachedCustomItems[idx] = item;
    else cachedCustomItems.unshift(item);
  } else {
    cachedCustomItems = [item];
  }
  saveFallbackLocalStorageItems(cachedCustomItems);

  // 3. Sync to server backend so video is published and visible on all devices
  try {
    fetch("/api/custom-videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    }).catch((err) => {
      console.warn("Server video sync warning (stored in browser IndexedDB):", err);
    });
  } catch (err) {
    console.warn("Network error syncing video to server:", err);
  }

  // Notify listeners
  window.dispatchEvent(new CustomEvent("sibi_video_updated", { detail: { id: item.id } }));
}

export async function deleteCustomVideoItem(id: string): Promise<void> {
  // 1. Delete from IndexedDB
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn("IndexedDB delete failed:", e);
  }

  if (cachedCustomItems) {
    cachedCustomItems = cachedCustomItems.filter((x) => x.id !== id);
    saveFallbackLocalStorageItems(cachedCustomItems);
  }

  // 2. Delete from server
  try {
    fetch(`/api/custom-videos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch((err) => {
      console.warn("Server delete sync warning:", err);
    });
  } catch (err) {
    console.warn("Network error deleting video from server:", err);
  }

  window.dispatchEvent(new CustomEvent("sibi_video_updated", { detail: { id } }));
}

/**
 * Returns merged list: preset items + user custom items (overriding presets if ID or word matches)
 */
export async function getMergedVideoVocabularies(): Promise<VideoSignItem[]> {
  const customList = await getAllCustomVideos();
  const customMap = new Map<string, VideoSignItem>();

  customList.forEach((c) => {
    customMap.set(c.id, c);
    customMap.set(c.kata.trim().toUpperCase(), c);
  });

  // Apply custom overrides to presets
  const presetsWithOverrides = PRESET_VIDEO_VOCABULARY.map((p) => {
    const override = customMap.get(p.id) || customMap.get(p.kata.trim().toUpperCase());
    return override || p;
  });

  // Filter out any custom items that were pure new words (not in presets)
  const presetKeys = new Set(PRESET_VIDEO_VOCABULARY.map((p) => p.kata.trim().toUpperCase()));
  const brandNewCustomItems = customList.filter(
    (c) =>
      !presetKeys.has(c.kata.trim().toUpperCase()) &&
      !c.id.startsWith("s-") &&
      !c.id.startsWith("p-") &&
      !c.id.startsWith("o-") &&
      !c.id.startsWith("k-") &&
      c.id !== "temp-new" // Never include temporary recording item
  );

  return [...brandNewCustomItems, ...presetsWithOverrides];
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
