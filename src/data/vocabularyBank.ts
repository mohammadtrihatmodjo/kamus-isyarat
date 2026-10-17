import { IdentifiedObject } from "../types";
import { SAMPLE_OBJECTS } from "./alphabetData";

export interface VocabularyItem extends IdentifiedObject {
  emoji?: string;
}

/**
 * Pemecah suku kata Bahasa Indonesia cerdas
 * Membantu murid tunarungu melihat pemotongan suku kata untuk kata kustom
 */
export function splitIndonesianSyllables(rawWord: string): string {
  const word = (rawWord || "").trim().toLowerCase();
  if (!word) return "";
  if (word.length <= 2) return word.toUpperCase();

  // Known word dictionary overrides
  const overrides: Record<string, string> = {
    ibu: "I - bu",
    ayah: "A - yah",
    mata: "Ma - ta",
    hidung: "Hi - dung",
    telinga: "Te - li - nga",
    mulut: "Mu - lut",
    gigi: "Gi - gi",
    lidah: "Li - dah",
    bibir: "Bi - bir",
    tangan: "Ta - ngan",
    kaki: "Ka - ki",
    jari: "Ja - ri",
    leher: "Le - her",
    meja: "Me - ja",
    kursi: "Kur - si",
    buku: "Bu - ku",
    pensil: "Pen - sil",
    tas: "Tas",
    pintu: "Pin - tu",
    jendela: "Jen - de - la",
    rumah: "Ru - mah",
    air: "A - ir",
    susu: "Su - su",
    roti: "Ro - ti",
    nasi: "Na - si",
    apel: "A - pel",
    jeruk: "Je - ruk",
    pisang: "Pi - sang",
    ikan: "I - kan",
    ayam: "A - yam",
    kucing: "Ku - cing",
    burung: "Bu - rung",
    kelinci: "Ke - lin - ci",
    sepatu: "Se - pa - tu",
    topi: "To - pi",
    baju: "Ba - ju",
    celana: "Ce - la - na",
    mobil: "Mo - bil",
    sepeda: "Se - pe - da",
    bunga: "Bu - nga",
    pohon: "Po - hon",
    matahari: "Ma - ta - ha - ri",
    bintang: "Bin - tang",
    awan: "A - wan",
    hujan: "Hu - jan",
    bola: "Bo - la",
    botol: "Bo - tol",
    gelas: "Ge - las",
    kakak: "Ka - kak",
    adik: "A - dik",
    guru: "Gu - ru",
    teman: "Te - man",
    senang: "Se - nang",
    pintar: "Pin - tar",
    belajar: "Be - la - jar",
    bicara: "Bi - ca - ra",
    isyarat: "I - sya - rat",
  };

  if (overrides[word]) {
    return overrides[word].toUpperCase();
  }

  // Regex-based Indonesian syllable splitter
  // Patterns: digraphs (ng, ny, sy, kh) treated as single consonant
  const vowels = "aeiou";
  let working = word
    .replace(/ng/g, "ŋ")
    .replace(/ny/g, "ɲ")
    .replace(/sy/g, "ʃ")
    .replace(/kh/g, "x");

  const parts: string[] = [];
  let current = "";

  for (let i = 0; i < working.length; i++) {
    current += working[i];
    const isVowel = vowels.includes(working[i]);
    const nextChar = working[i + 1];
    const nextNextChar = working[i + 2];

    if (isVowel && nextChar) {
      const nextIsVowel = vowels.includes(nextChar);
      const nextIsConsonant = !nextIsVowel;
      const nextNextIsVowel = nextNextChar ? vowels.includes(nextNextChar) : false;

      if (nextIsVowel) {
        // V-V boundary: e.g. a-ir, d-u-a
        parts.push(current);
        current = "";
      } else if (nextIsConsonant && nextNextIsVowel) {
        // V-CV boundary: e.g. bu-ku, ma-ta
        parts.push(current);
        current = "";
      } else if (nextIsConsonant && !nextNextIsVowel && working[i + 3] && vowels.includes(working[i + 3])) {
        // VC-CV boundary: e.g. pin-tu, kur-si
        current += nextChar;
        i++;
        parts.push(current);
        current = "";
      }
    }
  }

  if (current) {
    parts.push(current);
  }

  return parts
    .map((p) =>
      p
        .replace(/ŋ/g, "ng")
        .replace(/ɲ/g, "ny")
        .replace(/ʃ/g, "sy")
        .replace(/x/g, "kh")
        .toUpperCase()
    )
    .join(" - ");
}

/**
 * Bank Kosa Kata Terstruktur untuk Terapi Artikulasi & Pembelajaran Teman Tuli
 */
export const PRACTICE_VOCABULARY_BANK: VocabularyItem[] = [
  // --- BENDA KELAS & BELAJAR ---
  {
    nama: "BUKU",
    suku_kata: "Bu - ku",
    ejaan: "B - U - K - U",
    kategori: "Benda Belajar",
    emoji: "📚",
    deskripsi_singkat: "Kumpulan lembaran kertas berisi tulisan dan gambar untuk membaca.",
    panduan_bibir_ringkas: "Katupkan kedua bibir erat untuk 'Bu', lalu majukan bibir bulat untuk 'ku'.",
    foto_url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "PENSIL",
    suku_kata: "Pen - sil",
    ejaan: "P - E - N - S - I - L",
    kategori: "Benda Belajar",
    emoji: "✏️",
    deskripsi_singkat: "Alat tulis berinti karbon untuk menulis dan menggambar.",
    panduan_bibir_ringkas: "Letupkan bibir rapat 'Pen', lalu rapatkan gigi dan tersenyum desis 'sil'.",
    foto_url: "https://images.unsplash.com/photo-1585336261026-7f51197775a2?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "MEJA",
    suku_kata: "Me - ja",
    ejaan: "M - E - J - A",
    kategori: "Benda Belajar",
    emoji: "🪑",
    deskripsi_singkat: "Perabot datar berkaki untuk alas menulis dan meletakkan benda.",
    panduan_bibir_ringkas: "Bibir rapat dengung 'Me', lalu buka rahang dengan sentuhan langit-langit 'ja'.",
    foto_url: "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "BOLA",
    suku_kata: "Bo - la",
    ejaan: "B - O - L - A",
    kategori: "Benda Belajar",
    emoji: "⚽",
    deskripsi_singkat: "Benda bulat kenyal yang digunakan untuk bermain dan berolahraga.",
    panduan_bibir_ringkas: "Bibir membulat setelah letupan 'Bo', lalu ujung lidah naik menyentuh gusi atas 'la'.",
    foto_url: "https://images.unsplash.com/photo-1614632537423-1e6c2e7e0aab?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "TAS",
    suku_kata: "Tas",
    ejaan: "T - A - S",
    kategori: "Benda Belajar",
    emoji: "🎒",
    deskripsi_singkat: "Wadah bertali untuk membawa buku dan peralatan sekolah.",
    panduan_bibir_ringkas: "Ujung lidah menepuk gigi atas 'Ta', lalu hembuskan desis lembut 's'.",
    foto_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "BOTOL",
    suku_kata: "Bo - tol",
    ejaan: "B - O - T - O - L",
    kategori: "Peralatan Minum",
    emoji: "🧴",
    deskripsi_singkat: "Wadah praktis untuk menyimpan air minum segar sehari-hari.",
    panduan_bibir_ringkas: "Bibir bulat 'Bo', lalu lidah mengetuk langit-langit depan 'tol'.",
    foto_url: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "GELAS",
    suku_kata: "Ge - las",
    ejaan: "G - E - L - A - S",
    kategori: "Peralatan Minum",
    emoji: "🥛",
    deskripsi_singkat: "Wadah minum dari kaca atau plastik untuk meminum air.",
    panduan_bibir_ringkas: "Getaran tenggorokan kuat 'Ge', lalu lidah naik menyentuh langit-langit 'las'.",
    foto_url: "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=600&auto=format&fit=crop&q=80",
  },

  // --- ANGGOTA TUBUH & WAJAH ---
  {
    nama: "MATA",
    suku_kata: "Ma - ta",
    ejaan: "M - A - T - A",
    kategori: "Anggota Tubuh",
    emoji: "👀",
    deskripsi_singkat: "Indra penglihatan penting untuk melihat dunia, warna, dan membaca.",
    panduan_bibir_ringkas: "Bibir dikatupkan rapat dengung 'Ma', lalu lidah menepuk gusi atas membuka 'ta'.",
    foto_url: "https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "HIDUNG",
    suku_kata: "Hi - dung",
    ejaan: "H - I - D - U - N - G",
    kategori: "Anggota Tubuh",
    emoji: "👃",
    deskripsi_singkat: "Indra penciuman untuk bernapas dan menghirup aroma segar.",
    panduan_bibir_ringkas: "Tarik bibir tersenyum 'Hi', lalu letupkan lidah dan moncongkan bibir 'dung'.",
    foto_url: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "TELINGA",
    suku_kata: "Te - li - nga",
    ejaan: "T - E - L - I - N - G - A",
    kategori: "Anggota Tubuh",
    emoji: "👂",
    deskripsi_singkat: "Indra pendengaran untuk merasakan getaran suara dan bunyi.",
    panduan_bibir_ringkas: "Ketuk lidah 'Te', tarik bibir senyum 'li', dan getarkan pangkal lidah 'nga'.",
    foto_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "MULUT",
    suku_kata: "Mu - lut",
    ejaan: "M - U - L - U - T",
    kategori: "Anggota Tubuh",
    emoji: "👄",
    deskripsi_singkat: "Bagian wajah untuk berbicara, makan, dan melatih bentuk bibir.",
    panduan_bibir_ringkas: "Moncongkan bibir bulat 'Mu', lalu lidah menempel gusi atas 'lut'.",
    foto_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "GIGI",
    suku_kata: "Gi - gi",
    ejaan: "G - I - G - I",
    kategori: "Anggota Tubuh",
    emoji: "🦷",
    deskripsi_singkat: "Lapisan putih keras di dalam mulut untuk mengunyah makanan.",
    panduan_bibir_ringkas: "Tarik bibir tersenyum lebar dengan gigi tampak, getarkan pangkal tenggorokan 'Gi - gi'.",
    foto_url: "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "TANGAN",
    suku_kata: "Ta - ngan",
    ejaan: "T - A - N - G - A - N",
    kategori: "Anggota Tubuh",
    emoji: "✋",
    deskripsi_singkat: "Anggota badan utama untuk membuat gerakan isyarat SIBI dan memegang.",
    panduan_bibir_ringkas: "Ketuk lidah membuka lebar 'Ta', lalu dengungkan hidung 'ngan'.",
    foto_url: "https://images.unsplash.com/photo-1532712938310-34cb3982ef74?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "KAKI",
    suku_kata: "Ka - ki",
    ejaan: "K - A - K - I",
    kategori: "Anggota Tubuh",
    emoji: "🦶",
    deskripsi_singkat: "Anggota badan bagian bawah untuk berdiri, berjalan, dan melompat.",
    panduan_bibir_ringkas: "Pangkal lidah lepas membuka lebar 'Ka', lalu tarik senyum 'ki'.",
    foto_url: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=600&auto=format&fit=crop&q=80",
  },

  // --- KELUARGA & SAHABAT ---
  {
    nama: "IBU",
    suku_kata: "I - bu",
    ejaan: "I - B - U",
    kategori: "Keluarga",
    emoji: "👩",
    deskripsi_singkat: "Orang tua perempuan tercinta yang penuh kasih sayang.",
    panduan_bibir_ringkas: "Tersenyum lebar dengan lidah naik 'I', lalu katupkan bibir moncong bulat 'bu'.",
    foto_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "AYAH",
    suku_kata: "A - yah",
    ejaan: "A - Y - A - H",
    kategori: "Keluarga",
    emoji: "👨",
    deskripsi_singkat: "Orang tua laki-laki penyayang yang selalu melindungi keluarga.",
    panduan_bibir_ringkas: "Buka mulut lebar 'A', lalu hembuskan napas lembut dari tenggorokan 'yah'.",
    foto_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "KAKAK",
    suku_kata: "Ka - kak",
    ejaan: "K - A - K - A - K",
    kategori: "Keluarga",
    emoji: "🧑",
    deskripsi_singkat: "Saudara yang lebih tua yang selalu menemani dan membantu.",
    panduan_bibir_ringkas: "Buka mulut lebar dengan letupan pangkal lidah 'Ka - kak'.",
    foto_url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "ADIK",
    suku_kata: "A - dik",
    ejaan: "A - D - I - K",
    kategori: "Keluarga",
    emoji: "🧒",
    deskripsi_singkat: "Saudara yang lebih muda dan menggemaskan.",
    panduan_bibir_ringkas: "Buka mulut lebar 'A', lalu ketuk lidah di gigi atas 'dik'.",
    foto_url: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "GURU",
    suku_kata: "Gu - ru",
    ejaan: "G - U - R - U",
    kategori: "Keluarga",
    emoji: "👩‍🏫",
    deskripsi_singkat: "Pendidik teladan yang membimbing murid belajar dengan sabar.",
    panduan_bibir_ringkas: "Moncongkan bibir bulat getar pangkal tenggorokan 'Gu', lalu getarkan lidah 'ru'.",
    foto_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&auto=format&fit=crop&q=80",
  },

  // --- MAKANAN & MINUMAN ---
  {
    nama: "AIR",
    suku_kata: "A - ir",
    ejaan: "A - I - R",
    kategori: "Makanan & Minuman",
    emoji: "💧",
    deskripsi_singkat: "Cairan jernih segar yang kita minum untuk menjaga kesehatan tubuh.",
    panduan_bibir_ringkas: "Buka rahang santai 'A', lalu senyum mendatar dengan getaran ujung lidah 'ir'.",
    foto_url: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "SUSU",
    suku_kata: "Su - su",
    ejaan: "S - U - S - U",
    kategori: "Makanan & Minuman",
    emoji: "🥛",
    deskripsi_singkat: "Minuman putih bernutrisi tinggi kaya kalsium untuk tulang kuat.",
    panduan_bibir_ringkas: "Desiskan gigi lalu majukan bibir bulat 'Su - su'.",
    foto_url: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "ROTI",
    suku_kata: "Ro - ti",
    ejaan: "R - O - T - I",
    kategori: "Makanan & Minuman",
    emoji: "🍞",
    deskripsi_singkat: "Makanan lezat empuk dari tepung gandum untuk sarapan.",
    panduan_bibir_ringkas: "Getarkan lidah dengan bibir bulat 'Ro', lalu tepuk lidah senyum 'ti'.",
    foto_url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "NASI",
    suku_kata: "Na - si",
    ejaan: "N - A - S - I",
    kategori: "Makanan & Minuman",
    emoji: "🍚",
    deskripsi_singkat: "Makanan pokok orang Indonesia yang berasal dari beras matang.",
    panduan_bibir_ringkas: "Lidah menempel gusi atas 'Na', lalu desiskan gigi senyum lebar 'si'.",
    foto_url: "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "APEL",
    suku_kata: "A - pel",
    ejaan: "A - P - E - L",
    kategori: "Buah Segar",
    emoji: "🍎",
    deskripsi_singkat: "Buah manis renyah berwarna merah atau hijau kaya vitamin.",
    panduan_bibir_ringkas: "Buka mulut lebar 'A', lalu letupkan bibir rapat 'pel'.",
    foto_url: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "PISANG",
    suku_kata: "Pi - sang",
    ejaan: "P - I - S - A - N - G",
    kategori: "Buah Segar",
    emoji: "🍌",
    deskripsi_singkat: "Buah manis berkulit kuning lembut kaya energi dan kalium.",
    panduan_bibir_ringkas: "Letupkan bibir senyum 'Pi', lalu desiskan gigi dan dengung hidung 'sang'.",
    foto_url: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&auto=format&fit=crop&q=80",
  },

  // --- HEWAN ---
  {
    nama: "KUCING",
    suku_kata: "Ku - cing",
    ejaan: "K - U - C - I - N - G",
    kategori: "Hewan",
    emoji: "🐱",
    deskripsi_singkat: "Hewan lucu berkaki empat berbulu halus yang suka bermain.",
    panduan_bibir_ringkas: "Pangkal lidah bibir bulat 'Ku', lalu desiskan senyum mendatar 'cing'.",
    foto_url: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "IKAN",
    suku_kata: "I - kan",
    ejaan: "I - K - A - N",
    kategori: "Hewan",
    emoji: "🐟",
    deskripsi_singkat: "Hewan air yang berenang dengan sirip dan bernapas dengan insang.",
    panduan_bibir_ringkas: "Tersenyum lebar mendatar 'I', lalu pangkal lidah melepas buka 'kan'.",
    foto_url: "https://images.unsplash.com/photo-1522069169874-c58ec4b76be5?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "BURUNG",
    suku_kata: "Bu - rung",
    ejaan: "B - U - R - U - N - G",
    kategori: "Hewan",
    emoji: "🐦",
    deskripsi_singkat: "Hewan bersayap indah yang dapat terbang bebas di angkasa.",
    panduan_bibir_ringkas: "Katupkan bibir moncong 'Bu', lalu getarkan lidah mendengung 'rung'.",
    foto_url: "https://images.unsplash.com/photo-1452570053594-1b985d6ea890?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "AYAM",
    suku_kata: "A - yam",
    ejaan: "A - Y - A - M",
    kategori: "Hewan",
    emoji: "🐔",
    deskripsi_singkat: "Unggas berkokok pagi hari yang bertelur dan memberi daging lezat.",
    panduan_bibir_ringkas: "Buka mulut lebar 'A', lalu tutup rapat kedua bibir 'yam'.",
    foto_url: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=600&auto=format&fit=crop&q=80",
  },

  // --- PAKAIAN & ALAS KAKI ---
  {
    nama: "SEPATU",
    suku_kata: "Se - pa - tu",
    ejaan: "S - E - P - A - T - U",
    kategori: "Pakaian",
    emoji: "👟",
    deskripsi_singkat: "Alas kaki pelindung kaki saat beraktivitas di luar rumah.",
    panduan_bibir_ringkas: "Desiskan gigi 'Se', letupkan bibir 'pa', lalu ketuk lidah bibir bulat 'tu'.",
    foto_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "TOPI",
    suku_kata: "To - pi",
    ejaan: "T - O - P - I",
    kategori: "Pakaian",
    emoji: "🧢",
    deskripsi_singkat: "Penutup kepala pelindung dari terik sinar matahari.",
    panduan_bibir_ringkas: "Ketuk lidah dengan bibir bulat 'To', lalu letupkan bibir senyum 'pi'.",
    foto_url: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "BAJU",
    suku_kata: "Ba - ju",
    ejaan: "B - A - J - U",
    kategori: "Pakaian",
    emoji: "👕",
    deskripsi_singkat: "Pakaian yang dikenakan di badan agar rapi, hangat, dan sopan.",
    panduan_bibir_ringkas: "Katupkan bibir buka lebar 'Ba', lalu bibir membulat maju 'ju'.",
    foto_url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80",
  },

  // --- RUMAH & KENDARAAN ---
  {
    nama: "RUMAH",
    suku_kata: "Ru - mah",
    ejaan: "R - U - M - A - H",
    kategori: "Lingkungan",
    emoji: "🏠",
    deskripsi_singkat: "Tempat tinggal dan berkumpul bersama keluarga dengan rasa aman.",
    panduan_bibir_ringkas: "Getarkan lidah bibir bulat 'Ru', lalu rapatkan bibir hembus 'mah'.",
    foto_url: "https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "MOBIL",
    suku_kata: "Mo - bil",
    ejaan: "M - O - B - I - L",
    kategori: "Transportasi",
    emoji: "🚗",
    deskripsi_singkat: "Kendaraan roda empat bermesin untuk bepergian bersama.",
    panduan_bibir_ringkas: "Bibir dengung bulat 'Mo', lalu letupkan bibir senyum ujung lidah naik 'bil'.",
    foto_url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "SEPEDA",
    suku_kata: "Se - pe - da",
    ejaan: "S - E - P - E - D - A",
    kategori: "Transportasi",
    emoji: "🚲",
    deskripsi_singkat: "Kendaraan roda dua yang dikayuh menggunakan kekuatan kaki.",
    panduan_bibir_ringkas: "Desiskan gigi 'Se', letupkan bibir 'pe', lalu tepuk lidah buka lebar 'da'.",
    foto_url: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "BUNGA",
    suku_kata: "Bu - nga",
    ejaan: "B - U - N - G - A",
    kategori: "Lingkungan",
    emoji: "🌸",
    deskripsi_singkat: "Bagian tanaman yang berwarna indah dan beraroma harum di taman.",
    panduan_bibir_ringkas: "Katupkan bibir moncong 'Bu', lalu getarkan dengung pangkal lidah 'nga'.",
    foto_url: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "POHON",
    suku_kata: "Po - hon",
    ejaan: "P - O - H - O - N",
    kategori: "Lingkungan",
    emoji: "🌳",
    deskripsi_singkat: "Tumbuhan berbatang kayu rindang yang menghasilkan oksigen bersih.",
    panduan_bibir_ringkas: "Letupkan bibir bulat 'Po', lalu hembuskan napas lembut bulat 'hon'.",
    foto_url: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&auto=format&fit=crop&q=80",
  },
  {
    nama: "BINTANG",
    suku_kata: "Bin - tang",
    ejaan: "B - I - N - T - A - N - G",
    kategori: "Alam",
    emoji: "⭐",
    deskripsi_singkat: "Benda langit bercahaya indah berkelap-kelip di malam hari.",
    panduan_bibir_ringkas: "Katupkan bibir senyum 'Bin', lalu tepuk lidah dengung 'tang'.",
    foto_url: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=600&auto=format&fit=crop&q=80",
  },
];

/**
 * Mencari kosa kata dari riwayat tersimpan, sample objek, dan bank kosa kata
 */
export function searchVocabularySuggestions(
  query: string,
  savedWords: IdentifiedObject[] = []
): VocabularyItem[] {
  const q = (query || "").trim().toLowerCase();

  // Gabungkan semua sumber data
  const combinedMap = new Map<string, VocabularyItem>();

  // 1. Saved words from user history (prioritas tinggi)
  savedWords.forEach((sw) => {
    if (sw.nama) {
      const key = sw.nama.trim().toUpperCase();
      combinedMap.set(key, {
        nama: key,
        suku_kata: sw.suku_kata || splitIndonesianSyllables(key),
        ejaan: sw.ejaan || key.split("").join(" - "),
        kategori: sw.kategori || "Riwayat Pindaian",
        deskripsi_singkat: sw.deskripsi_singkat || `Kata dari riwayat foto kamu`,
        panduan_bibir_ringkas: sw.panduan_bibir_ringkas || `Perhatikan bentuk bibir untuk kata ${key}`,
        foto_url: sw.foto_url,
        emoji: "📸",
      });
    }
  });

  // 2. Sample objects
  SAMPLE_OBJECTS.forEach((so) => {
    const key = so.nama.trim().toUpperCase();
    if (!combinedMap.has(key)) {
      combinedMap.set(key, {
        nama: key,
        suku_kata: so.suku_kata,
        ejaan: so.ejaan,
        kategori: so.kategori,
        deskripsi_singkat: so.deskripsi_singkat,
        panduan_bibir_ringkas: so.panduan_bibir_ringkas,
        foto_url: so.image_url,
        emoji: so.emoji,
      });
    }
  });

  // 3. Extended vocabulary bank
  PRACTICE_VOCABULARY_BANK.forEach((vb) => {
    const key = vb.nama.trim().toUpperCase();
    if (!combinedMap.has(key)) {
      combinedMap.set(key, vb);
    }
  });

  const allItems = Array.from(combinedMap.values());

  if (!q) {
    return allItems;
  }

  // Filter based on query
  return allItems.filter((item) => {
    const nameMatch = item.nama.toLowerCase().includes(q);
    const syllableMatch = item.suku_kata?.toLowerCase().includes(q);
    const categoryMatch = item.kategori?.toLowerCase().includes(q);
    return nameMatch || syllableMatch || categoryMatch;
  });
}
