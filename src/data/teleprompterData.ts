import { TeleprompterLevel, TeleprompterPromptItem } from "../types";

export interface TeleprompterLevelMeta {
  level: TeleprompterLevel;
  stepNumber: string;
  subtitle: string;
  wordRangeLabel: string;
  description: string;
  defaultWordPaceMs: number;
}

export const TELEPROMPTER_LEVEL_INFO: Record<TeleprompterLevel, TeleprompterLevelMeta> = {
  Dasar: {
    level: "Dasar",
    stepNumber: "Level 1",
    subtitle: "Kata & Frasa Pendek (2 Kata)",
    wordRangeLabel: "2 Kata · Tempo Lambat",
    description:
      "Latihan vokal terbuka (A, I, U, E, O) dan konsonan bibir yang mudah diamati di cermin (P, B, M, S, K, T).",
    defaultWordPaceMs: 1350,
  },
  Mudah: {
    level: "Mudah",
    stepNumber: "Level 2",
    subtitle: "Kalimat Harian Sederhana (4 Kata)",
    wordRangeLabel: "4 Kata · Tempo Teratur",
    description:
      "Latihan merangkai kalimat pendek sehari-hari berpola Subjek–Predikat–Objek dengan jeda napas teratur.",
    defaultWordPaceMs: 1050,
  },
  Sulit: {
    level: "Sulit",
    stepNumber: "Level 3",
    subtitle: "Kalimat Utuh & Gugus Konsonan (6–8 Kata)",
    wordRangeLabel: "6–8 Kata · Tempo Alami",
    description:
      "Latihan kelancaran artikulasi kalimat panjang dengan bunyi sengau dan gugus konsonan (NG, NY, SY, PR, BER, MEN).",
    defaultWordPaceMs: 850,
  },
};

export const TELEPROMPTER_ITEMS: TeleprompterPromptItem[] = [
  // =====================================================
  // LEVEL 1: DASAR (2 Kata Sederhana - Bilabial & Vokal)
  // =====================================================
  {
    id: "dasar-1",
    level: "Dasar",
    teks: "PAPA MAMA",
    suku_kata: "Pa-pa · Ma-ma",
    fokus_artikulasi: "Konsonan katup bibir /P/ dan /M/ diikuti vokal terbuka lebar /A/.",
    panduan_bibir:
      "Rapatkan kedua bibir terlebih dahulu, lalu buka mulut lebar saat membunyikan 'A'. Rasakan getaran halus di bibir dan hidung saat 'MA'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-2",
    level: "Dasar",
    teks: "SAYA BISA",
    suku_kata: "Sa-ya · Bi-sa",
    fokus_artikulasi: "Desis gigi depan /S/, letupan bibir /B/, serta kontras vokal /A/ dan /I/.",
    panduan_bibir:
      "Rapatkan gigi depan sambil mengalirkan udara halus untuk 'SA', lalu tarik sudut bibir melebar seperti tersenyum saat 'BI'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-3",
    level: "Dasar",
    teks: "BUKU BARU",
    suku_kata: "Bu-ku · Ba-ru",
    fokus_artikulasi: "Transisi bibir membulat maju /U/ ke bukaan mulut lebar /A/.",
    panduan_bibir:
      "Majukan bibir membulat kecil untuk 'BU-KU', lalu buka rahang lebar untuk 'BA' dan getarkan ujung lidah di langit-langit untuk 'RU'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-4",
    level: "Dasar",
    teks: "MINUM SUSU",
    suku_kata: "Mi-num · Su-su",
    fokus_artikulasi: "Kontras bibir melebar /I/ dengan bibir mencucu bulat /U/ serta desis /S/.",
    panduan_bibir:
      "Tersenyum lebar saat 'MI', tutup bibir kembali di akhir 'NUM', lalu bulatkan bibir ke depan saat mengucapkan 'SU-SU'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-5",
    level: "Dasar",
    teks: "MAKAN NASI",
    suku_kata: "Ma-kan · Na-si",
    fokus_artikulasi: "Bunyi sengau /M/ dan /N/ dengan akhiran konsonan tutup /N/.",
    panduan_bibir:
      "Buka mulut jelas pada 'MA', tempelkan ujung lidah ke gusi atas saat menutup 'KAN' dan mengawali 'NA', akhiri senyum tipis 'SI'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-6",
    level: "Dasar",
    teks: "IBU GURU",
    suku_kata: "I-bu · Gu-ru",
    fokus_artikulasi: "Vokal senyum /I/, bibir bulat /U/, dan getaran pangkal lidah /G/.",
    panduan_bibir:
      "Tarik bibir ke samping untuk 'I', rapatkan lalu bulatkan bibir untuk 'BU', dan rasakan getaran di pangkal leher saat 'GU-RU'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-7",
    level: "Dasar",
    teks: "BOLA BIRU",
    suku_kata: "Bo-la · Bi-ru",
    fokus_artikulasi: "Perbedaan bentuk bibir bundar /O/, terbuka /A/, senyum /I/, dan maju /U/.",
    panduan_bibir:
      "Bentuk bibir bundar penuh pada 'BO', angkat ujung lidah untuk 'LA', lalu ubah ke senyum 'BI' dan bibir maju 'RU'.",
    durasi_rekomendasi_detik: 4,
  },
  {
    id: "dasar-8",
    level: "Dasar",
    teks: "TERIMA KASIH",
    suku_kata: "Te-ri-ma · Ka-sih",
    fokus_artikulasi: "Ungkapan sopan harian dengan akhiran hembusan napas halus /H/.",
    panduan_bibir:
      "Ucapkan tiap suku kata 'TE-RI-MA' secara utuh tanpa terburu-buru, lalu hembuskan udara lembut di akhir kata 'KA-SIH'.",
    durasi_rekomendasi_detik: 5,
  },

  // =====================================================
  // LEVEL 2: MUDAH (4 Kata - Kalimat SPO Sehari-hari)
  // =====================================================
  {
    id: "mudah-1",
    level: "Mudah",
    teks: "SELAMAT PAGI IBU GURU",
    suku_kata: "Se-la-mat · Pa-gi · I-bu · Gu-ru",
    fokus_artikulasi: "Kalimat sapaan kelas dengan ketepatan konsonan akhir /T/ pada 'SELAMAT'.",
    panduan_bibir:
      "Jaga ritme antar kata. Pastikan ujung lidah menyentuh gusi atas di akhir 'SE-LA-MAT' sebelum lanjut ke 'PA-GI'.",
    durasi_rekomendasi_detik: 6,
  },
  {
    id: "mudah-2",
    level: "Mudah",
    teks: "SAYA SUKA BACA BUKU",
    suku_kata: "Sa-ya · Su-ka · Ba-ca · Bu-ku",
    fokus_artikulasi: " Suku kata terbuka berirama dengan konsonan /S/, /K/, /B/, dan /C/.",
    panduan_bibir:
      "Buka mulut dengan jelas pada setiap bunyi 'A' dan bulatkan bibir dengan tegas pada suku kata 'SU', 'BU', dan 'KU'.",
    durasi_rekomendasi_detik: 6,
  },
  {
    id: "mudah-3",
    level: "Mudah",
    teks: "KAMI BELAJAR DI SEKOLAH",
    suku_kata: "Ka-mi · Be-la-jar · Di · Se-ko-lah",
    fokus_artikulasi: "Akhiran getar lidah /R/ pada 'BELAJAR' dan hembusan /H/ pada 'SEKOLAH'.",
    panduan_bibir:
      "Jangan menelan suku kata tengah 'LA' dan 'KO'. Bentuk bibir bundar jelas saat mengucapkan 'KO' pada kata 'SEKOLAH'.",
    durasi_rekomendasi_detik: 6,
  },
  {
    id: "mudah-4",
    level: "Mudah",
    teks: "ADIK MINUM AIR PUTIH",
    suku_kata: "A-dik · Mi-num · A-ir · Pu-tih",
    fokus_artikulasi: "Konsonan hentak akhir /K/ pada 'ADIK' dan transisi vokal rangkap 'A-IR'.",
    panduan_bibir:
      "Buka mulut lebar di awal 'A-DIK', rapatkan bibir penuh saat 'MI-NUM', dan pisahkan jelas vokal 'A' ke 'IR'.",
    durasi_rekomendasi_detik: 6,
  },
  {
    id: "mudah-5",
    level: "Mudah",
    teks: "AYAH PERGI KE KANTOR",
    suku_kata: "A-yah · Per-gi · Ke · Kan-tor",
    fokus_artikulasi: "Suku kata tertutup 'PER', 'KAN', dan 'TOR' dengan vokal bulat /O/.",
    panduan_bibir:
      "Hembuskan napas halus pada 'A-YAH', tekan bibir pada 'PER-GI', dan jaga kejelasan bunyi 'KAN-TOR' hingga akhir.",
    durasi_rekomendasi_detik: 6,
  },
  {
    id: "mudah-6",
    level: "Mudah",
    teks: "TANGAN SAYA BERSIH SEKALI",
    suku_kata: "Ta-ngan · Sa-ya · Ber-sih · Se-ka-li",
    fokus_artikulasi: "Pengenalan bunyi sengau belakang /NG/ pada kata 'TANGAN'.",
    panduan_bibir:
      "Angkat pangkal lidah belakang sambil merasakan getaran di pangkal hidung/leher saat mengucapkan 'TA-NGAN'.",
    durasi_rekomendasi_detik: 6,
  },
  {
    id: "mudah-7",
    level: "Mudah",
    teks: "MARI KITA BERMAIN BERSAMA",
    suku_kata: "Ma-ri · Ki-ta · Ber-ma-in · Ber-sa-ma",
    fokus_artikulasi: "Awalan 'BER-' beruntun dengan artikulasi bibir /M/ yang tegas.",
    panduan_bibir:
      "Katupkan kedua bibir rapat setiap kali bertemu huruf 'M' dan 'B' agar ritme kata terdengar jelas dan terpisah.",
    durasi_rekomendasi_detik: 7,
  },
  {
    id: "mudah-8",
    level: "Mudah",
    teks: "SAYA SENANG PUNYA TEMAN",
    suku_kata: "Sa-ya · Se-nang · Pu-nya · Te-man",
    fokus_artikulasi: "Perbedaan bunyi sengau /NG/ ('SENANG') dan /NY/ ('PUNYA').",
    panduan_bibir:
      "Untuk 'PU-NYA', tempelkan daun lidah tengah ke langit-langit mulut, lalu buka lebar ke vokal 'A'.",
    durasi_rekomendasi_detik: 6,
  },

  // =====================================================
  // LEVEL 3: SULIT (6–8 Kata - Kalimat Panjang & Kluster)
  // =====================================================
  {
    id: "sulit-1",
    level: "Sulit",
    teks: "SAYA BERLATIH BICARA DENGAN JELAS SETIAP HARI",
    suku_kata: "Sa-ya · Ber-la-tih · Bi-ca-ra · De-ngan · Je-las · Se-ti-ap · Ha-ri",
    fokus_artikulasi: "Kontrol napas kalimat 7 kata dengan konsonan bervariasi (/B/, /C/, /NG/, /J/, /S/, /H/).",
    panduan_bibir:
      "Ambil napas cukup sebelum mulai. Ucapkan kata demi kata mengikuti sorotan layar, jangan mempercepat bagian akhir kalimat.",
    durasi_rekomendasi_detik: 9,
  },
  {
    id: "sulit-2",
    level: "Sulit",
    teks: "KAMI MENDENGARKAN PENJELASAN BAPAK GURU DI KELAS",
    suku_kata: "Ka-mi · Men-de-ngar-kan · Pen-je-las-an · Ba-pak · Gu-ru · Di · Ke-las",
    fokus_artikulasi: "Kata berimbuhan panjang 'MENDENGARKAN' (4 suku kata) dan 'PENJELASAN'.",
    panduan_bibir:
      "Pecah kata panjang menjadi suku kata yang mantap: 'MEN-DE-NGAR-KAN' dan 'PEN-JE-LAS-AN' agar tidak ada suku kata yang hilang.",
    durasi_rekomendasi_detik: 10,
  },
  {
    id: "sulit-3",
    level: "Sulit",
    teks: "JANGAN LUPA MENCUCI TANGAN SEBELUM MAKAN SIANG",
    suku_kata: "Ja-ngan · Lu-pa · Men-cu-ci · Ta-ngan · Se-be-lum · Ma-kan · Si-ang",
    fokus_artikulasi: "Tiga kata berbunyi sengau /NG/ ('JANGAN', 'TANGAN', 'SIANG') dan bunyi /C/ ('MENCUCI').",
    panduan_bibir:
      "Majukan sedikit bibir saat bunyi 'CU-CI', dan pastikan suara sengau 'NG' di akhir kata 'SI-ANG' tetap terdengar.",
    durasi_rekomendasi_detik: 9,
  },
  {
    id: "sulit-4",
    level: "Sulit",
    teks: "MATAHARI BERSINAR SANGAT TERANG PADA PAGI HARI",
    suku_kata: "Ma-ta-ha-ri · Ber-si-nar · Sa-ngat · Te-rang · Pa-da · Pa-gi · Ha-ri",
    fokus_artikulasi: "Kejelasan getar /R/ dan kontras bunyi akhir /T/ ('SANGAT') vs /NG/ ('TERANG').",
    panduan_bibir:
      "Jaga bukaan rahang tetap rileks dan lebar pada vokal 'A' di 'MA-TA-HA-RI', lalu kunci ujung lidah pada akhir 'SA-NGAT'.",
    durasi_rekomendasi_detik: 9,
  },
  {
    id: "sulit-5",
    level: "Sulit",
    teks: "SAYA INGIN MENJADI ANAK YANG MANDIRI DAN BERPRESTASI",
    suku_kata: "Sa-ya · I-ngin · Men-ja-di · A-nak · Yang · Man-di-ri · Dan · Ber-pres-ta-si",
    fokus_artikulasi: "Gugus konsonan kompleks 'PR' dan 'ST' pada kata 'BERPRESTASI'.",
    panduan_bibir:
      "Pada kata 'BER-PRES-TA-SI', rapatkan bibir untuk 'P' lalu langsung getarkan lidah 'R' diikuti desis 'S' yang tajam.",
    durasi_rekomendasi_detik: 10,
  },
  {
    id: "sulit-6",
    level: "Sulit",
    teks: "TOLONG BANTU SAYA MERAPIKAN MEJA BELAJAR INI",
    suku_kata: "To-long · Ban-tu · Sa-ya · Me-ra-pi-kan · Me-ja · Be-la-jar · I-ni",
    fokus_artikulasi: "Kalimat permintaan santun dengan vokal bulat /O/ ('TOLONG') dan imbuhan 'ME-KAN'.",
    panduan_bibir:
      "Bulatkan bibir dengan jelas pada 'TO-LONG', dan ucapkan keempat suku kata 'ME-RA-PI-KAN' secara utuh.",
    durasi_rekomendasi_detik: 9,
  },
  {
    id: "sulit-7",
    level: "Sulit",
    teks: "KELUARGA KAMI SELALU RUKUN DAN SALING MENYAYANGI",
    suku_kata: "Ke-lu-ar-ga · Ka-mi · Se-la-lu · Ru-kun · Dan · Sa-ling · Me-nya-ya-ngi",
    fokus_artikulasi: "Kombinasi vokal berurutan 'LU-AR' dan sengau ganda /NY/ + /NG/ pada 'MENYAYANGI'.",
    panduan_bibir:
      "Beri artikulasi lembut namun jelas pada 'ME-NYA-YA-NGI': lidah tengah menyentuh langit-langit saat 'NYA', lalu pangkal lidah naik saat 'NGI'.",
    durasi_rekomendasi_detik: 10,
  },
  {
    id: "sulit-8",
    level: "Sulit",
    teks: "TERIMA KASIH ATAS BIMBINGAN DAN KESABARAN IBU GURU",
    suku_kata: "Te-ri-ma · Ka-sih · A-tas · Bim-bi-ngan · Dan · Ke-sa-ba-ran · I-bu · Gu-ru",
    fokus_artikulasi: "Kalimat apresiasi 8 kata dengan kluster bilabial 'MB' pada 'BIMBINGAN'.",
    panduan_bibir:
      "Atur jeda napas singkat setelah kata 'BIMBINGAN', lalu lanjutkan 'DAN KESABARAN IBU GURU' dengan volume suara stabil.",
    durasi_rekomendasi_detik: 10,
  },
];

export function getTeleprompterItemsByLevel(level: TeleprompterLevel): TeleprompterPromptItem[] {
  return TELEPROMPTER_ITEMS.filter((item) => item.level === level);
}
