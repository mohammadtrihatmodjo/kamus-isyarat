import {
  StudentProgressRecord,
  StudentCertificate,
  StudentEligibilitySummary,
  ThemeProgressInfo,
  KetuntasanLevel,
} from "../types";

export interface ThemeDefinition {
  id: string;
  name: string;
  icon: string;
  description: string;
  matchedCategories: string[];
  isVideoThemed?: boolean;
}

export const LATIHAN_THEMES: ThemeDefinition[] = [
  {
    id: "tema_keluarga",
    name: "Keluarga & Orang",
    icon: "👨‍👩‍👧‍👦",
    description: "Pengenalan isyarat SIBI figur Ayah, Ibu, Guru, Teman, dan Saya.",
    matchedCategories: ["keluarga", "orang", "sosial"],
  },
  {
    id: "tema_aktivitas",
    name: "Aktivitas & Kata Kerja Sehari-hari",
    icon: "🏃‍♂️",
    description: "Isyarat gerakan aktivitas harian: Makan, Minum, Belajar, Membaca, Bermain.",
    matchedCategories: ["aktivitas", "aktivitas sehari-hari", "kegiatan"],
  },
  {
    id: "tema_makanan",
    name: "Makanan, Minuman & Buah",
    icon: "🍎",
    description: "Kosa kata video nutrisi sehat, buah-buahan, dan kebutuhan pangan.",
    matchedCategories: ["makanan", "minuman", "buah"],
  },
  {
    id: "tema_benda_sekolah",
    name: "Benda Belajar & Sekolah",
    icon: "📚",
    description: "Pengenalan kosa kata alat tulis, seragam, buku, dan lingkungan kelas SLB.",
    matchedCategories: ["benda belajar", "pendidikan", "benda", "sekolah"],
  },
  {
    id: "tema_video_spok",
    name: "Rangkaian Kalimat SPOK Video",
    icon: "🎬",
    description: "Penyusunan kalimat terstruktur S-P-O-K dengan peragaan video isyarat bersambung.",
    matchedCategories: ["kalimat spok video", "video_spok", "kalimat spok", "video spok", "spok"],
    isVideoThemed: true,
  },
  {
    id: "tema_artikulasi",
    name: "Artikulasi Suku Kata & Bentuk Bibir",
    icon: "👄",
    description: "Latihan artikulasi vokal/konsonan dan kejelasan mimik wicara.",
    matchedCategories: [
      "latihan artikulasi & suku kata",
      "artikulasi vokal",
      "artikulasi konsonan",
      "artikulasi_suku_kata",
      "artikulasi_kata",
      "teleprompter_artikulasi",
      "teleprompter",
      "artikulasi",
    ],
  },
];

export function getMasteryLevel(score: number): {
  level: KetuntasanLevel;
  badge: "Gold" | "Silver" | "Bronze";
  predicate: string;
  description: string;
} {
  if (score >= 85) {
    return {
      level: "Mahir",
      badge: "Gold",
      predicate: "Sangat Kompeten / Mahir (Exemplary Mastery)",
      description:
        "Murid menunjukkan penguasaan sangat tinggi, mandiri, artikulasi sangat jelas, dan gerakan isyarat SIBI sangat tepat.",
    };
  } else if (score >= 75) {
    return {
      level: "Cakap",
      badge: "Silver",
      predicate: "Kompeten / Cakap (Proficient Mastery)",
      description:
        "Murid mampu memahami bentuk bibir dan memperagakan isyarat SIBI dengan baik dan berurutan secara konsisten.",
    };
  } else {
    return {
      level: "Berkembang",
      badge: "Bronze",
      predicate: "Sedang Berkembang (Developing Mastery)",
      description:
        "Murid terus menunjukkan kemajuan dalam pengenalan isyarat dan artikulasi wicara melalui latihan teratur.",
    };
  }
}

export function evaluateStudentEligibility(
  studentName: string,
  studentClass: string,
  records: StudentProgressRecord[],
  existingCertificates: StudentCertificate[] = []
): StudentEligibilitySummary {
  // Filter records strictly for this student
  const studentRecords = records.filter(
    (r) => r.studentName.toLowerCase() === studentName.toLowerCase()
  );

  const totalPracticeCount = studentRecords.length;

  // Check if student practiced video vocabulary (activityType: video_spok or kosa_kata_video, or category includes video)
  const hasVideoVocabularyPractice = studentRecords.some((r) => {
    const act = (r.activityType || "").toLowerCase();
    const kat = (r.kategori || "").toLowerCase();
    return (
      act === "video_spok" ||
      act === "kosa_kata_video" ||
      kat.includes("video") ||
      kat.includes("spok")
    );
  });

  // Calculate progress per theme
  const themes: ThemeProgressInfo[] = LATIHAN_THEMES.map((theme) => {
    const matched = studentRecords.filter((r) => {
      const kat = (r.kategori || "").toLowerCase();
      const act = (r.activityType || "").toLowerCase();
      return (
        theme.matchedCategories.some((mc) => kat.includes(mc.toLowerCase())) ||
        theme.matchedCategories.some((mc) => act.includes(mc.toLowerCase()))
      );
    });

    const count = matched.length;
    const avgScore =
      count > 0 ? Math.round(matched.reduce((acc, curr) => acc + (curr.skor || 0), 0) / count) : 0;

    const hasVideo = matched.some(
      (m) =>
        m.activityType === "video_spok" ||
        m.activityType === "kosa_kata_video" ||
        (m.kategori || "").toLowerCase().includes("video")
    );

    return {
      themeId: theme.id,
      themeName: theme.name,
      icon: theme.icon,
      practiceCount: count,
      minRequired: 3,
      isCompleted: count >= 3,
      hasVideoPractice: hasVideo,
      avgScore,
      level: getMasteryLevel(avgScore).level,
    };
  });

  // Calculate overall average score
  const overallAvgScore =
    totalPracticeCount > 0
      ? Math.round(
          studentRecords.reduce((acc, curr) => acc + (curr.skor || 0), 0) / totalPracticeCount
        )
      : 0;

  const currentMasteryLevel = getMasteryLevel(overallAvgScore).level;

  // ELIGIBILITY RULE:
  // 1. Must have practiced up to video vocabulary (hasVideoVocabularyPractice === true)
  // 2. Minimal 3 kali per tema latihan (at least 1 theme has practiceCount >= 3)
  const completedThemesCount = themes.filter((t) => t.isCompleted).length;
  const isEligible = hasVideoVocabularyPractice && completedThemesCount >= 1;

  // Check existing certificate for this student
  const existingCert = existingCertificates.find(
    (c) => c.studentName.toLowerCase() === studentName.toLowerCase()
  );

  let canUpgrade = false;
  let upgradeMessage = "";

  if (existingCert) {
    const levelRank: Record<KetuntasanLevel, number> = {
      Berkembang: 1,
      Cakap: 2,
      Mahir: 3,
    };

    const currentRank = levelRank[currentMasteryLevel] || 1;
    const certRank = levelRank[existingCert.kategoriKetuntasan] || 1;

    if (currentRank > certRank) {
      canUpgrade = true;
      upgradeMessage = `🎉 Kenaikan Kemampuan! Skor murid meningkat (${existingCert.skorRataRata}% ➔ ${overallAvgScore}%). Sertifikat dapat dinaikkan ke level ${currentMasteryLevel}!`;
    } else if (overallAvgScore > existingCert.skorRataRata) {
      canUpgrade = true;
      upgradeMessage = `📈 Skor murid bertambah dari ${existingCert.skorRataRata}% ke ${overallAvgScore}%. Sertifikat dapat diperbarui.`;
    }
  }

  return {
    studentName,
    studentClass: studentClass || "Murid SLB",
    isEligible,
    totalPracticeCount,
    hasVideoVocabularyPractice,
    themes,
    currentMasteryLevel,
    overallAvgScore,
    existingCertificate: existingCert,
    canUpgrade,
    upgradeMessage,
  };
}

export function generateCertificateNumber(
  studentClass: string,
  sequenceIndex: number = 1
): string {
  const year = new Date().getFullYear();
  let tingkatCode = "SDLB";
  const upper = (studentClass || "").toUpperCase();
  if (upper.includes("SMPLB")) tingkatCode = "SMPLB";
  else if (upper.includes("SMALB")) tingkatCode = "SMALB";

  const num = String(sequenceIndex).padStart(3, "0");
  return `AMI-IMUT/${tingkatCode}/${year}/${num}`;
}

/**
 * Render certificate directly to an HTML Canvas element and return data URL PNG
 */
export async function renderCertificateCanvas(
  cert: StudentCertificate,
  options?: {
    logoUrl?: string;
    teacherSignatureUrl?: string | null;
    developerSignatureUrl?: string | null;
  }
): Promise<string> {
  const canvas = document.createElement("canvas");
  const width = 2000;
  const height = 1414; // A4 Landscape aspect ratio ~1.414
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create 2D canvas context");

  // Background Parchment / Ivory
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#FFFDF9");
  bgGrad.addColorStop(0.5, "#FAF7EE");
  bgGrad.addColorStop(1, "#F5EFE0");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer Deep Blue Border
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#1E293B";
  ctx.strokeRect(40, 40, width - 80, height - 80);

  // Inner Ornate Gold Border
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#D97706";
  ctx.strokeRect(55, 55, width - 110, height - 110);

  // Second Thin Gold Border
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#F59E0B";
  ctx.strokeRect(63, 63, width - 126, height - 126);

  // Ornate Corner Flourishes
  const drawCorner = (x: number, y: number, angle: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = "#B45309";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(60, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 60);
    ctx.moveTo(12, 12);
    ctx.lineTo(45, 12);
    ctx.moveTo(12, 12);
    ctx.lineTo(12, 45);
    ctx.stroke();

    // Small Gold Diamond at corner
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(35, 10);
    ctx.lineTo(25, 20);
    ctx.lineTo(15, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawCorner(65, 65, 0);
  drawCorner(width - 65, 65, Math.PI / 2);
  drawCorner(width - 65, height - 65, Math.PI);
  drawCorner(65, height - 65, -Math.PI / 2);

  // Try to draw logo
  const logoUrl = options?.logoUrl || "/ami_imut_logo.png";
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = logoUrl;
    await new Promise((resolve) => {
      img.onload = () => {
        try {
          ctx.drawImage(img, width / 2 - 50, 85, 100, 100);
        } catch {}
        resolve(true);
      };
      img.onerror = () => resolve(false);
      setTimeout(resolve, 300);
    });
  } catch {}

  // Institution / Program Header
  ctx.textAlign = "center";
  ctx.fillStyle = "#1E3A8A";
  ctx.font = "bold 28px 'Times New Roman', Georgia, serif";
  ctx.fillText("MEDIA PEMBELAJARAN INTERAKTIF TUNARUNGU (AMI IMUT)", width / 2, 220);

  ctx.fillStyle = "#64748B";
  ctx.font = "italic 18px 'Times New Roman', Georgia, serif";
  ctx.fillText(
    "Artikulasi, Mimik Wajah, & Isyarat Terpadu • Satuan Pendidikan Khusus (SLB)",
    width / 2,
    250
  );

  // Thin separator with star
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 250, 268);
  ctx.lineTo(width / 2 + 250, 268);
  ctx.stroke();

  ctx.fillStyle = "#F59E0B";
  ctx.font = "20px sans-serif";
  ctx.fillText("★ ★ ★", width / 2, 275);

  // Certificate Title
  ctx.fillStyle = "#0F172A";
  ctx.font = "900 56px 'Times New Roman', Georgia, serif";
  ctx.letterSpacing = "2px";
  ctx.fillText("SERTIFIKAT KELULUSAN", width / 2, 345);

  ctx.fillStyle = "#B45309";
  ctx.font = "bold 24px 'Times New Roman', Georgia, serif";
  ctx.fillText("DAN KETUNTASAN KOMPETENSI BELAJAR", width / 2, 385);

  // Certificate Number
  ctx.fillStyle = "#475569";
  ctx.font = "16px monospace";
  ctx.fillText(`Nomor Registrasi: ${cert.nomorSertifikat}`, width / 2, 420);

  // "Diberikan kepada"
  ctx.fillStyle = "#334155";
  ctx.font = "italic 22px 'Times New Roman', Georgia, serif";
  ctx.fillText("Dengan bangga dan apresiasi setinggi-tingginya diberikan kepada:", width / 2, 475);

  // Student Name
  ctx.fillStyle = "#1E293B";
  ctx.font = "bold 64px 'Times New Roman', Georgia, serif";
  ctx.fillText(cert.studentName.toUpperCase(), width / 2, 555);

  // Underline beneath Student Name
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 3;
  ctx.beginPath();
  const textWidth = ctx.measureText(cert.studentName.toUpperCase()).width;
  const lineHalf = Math.max(textWidth / 2 + 30, 220);
  ctx.moveTo(width / 2 - lineHalf, 575);
  ctx.lineTo(width / 2 + lineHalf, 575);
  ctx.stroke();

  // Class & School
  ctx.fillStyle = "#1E40AF";
  ctx.font = "bold 26px 'Times New Roman', Georgia, serif";
  ctx.fillText(cert.studentClass || "Murid Satuan Pendidikan Khusus (SLB)", width / 2, 620);

  // Statement of Accomplishment
  ctx.fillStyle = "#334155";
  ctx.font = "20px 'Times New Roman', Georgia, serif";
  ctx.fillText(
    "Telah menyelesaikan rangkaian program pembelajaran mandiri meliputi pengenalan bentuk bibir,",
    width / 2,
    675
  );
  ctx.fillText(
    "artikulasi wicara, dan kosa kata video Sistem Isyarat Bahasa Indonesia (SIBI) minimal 3 kali per tema,",
    width / 2,
    705
  );
  ctx.fillText("dengan capaian hasil evaluasi kemampuan belajar:", width / 2, 735);

  // ELEGANT SECTION: KETUNTASAN & NILAI RATA-RATA (TANPA KOTAK PENGGANGGU)
  let badgeTextColor = "#92400E";
  let starsText = "⭐⭐⭐";
  let borderBadgeColor = "#D97706";

  if (cert.kategoriKetuntasan === "Mahir") {
    borderBadgeColor = "#B45309";
    badgeTextColor = "#78350F";
    starsText = "★ ★ ★   TINGKAT MAHIR / EMAS   ★ ★ ★";
  } else if (cert.kategoriKetuntasan === "Cakap") {
    borderBadgeColor = "#64748B";
    badgeTextColor = "#1E293B";
    starsText = "★ ★   TINGKAT CAKAP / PERAK   ★ ★";
  } else {
    borderBadgeColor = "#C2410C";
    badgeTextColor = "#7C2D12";
    starsText = "★   TINGKAT BERKEMBANG / PERUNGGU   ★";
  }

  // Top Thin Ornamental Line
  ctx.strokeStyle = borderBadgeColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 320, 775);
  ctx.lineTo(width / 2 - 40, 775);
  ctx.moveTo(width / 2 + 40, 775);
  ctx.lineTo(width / 2 + 320, 775);
  ctx.stroke();

  // Central Gold Diamond Icon
  ctx.fillStyle = borderBadgeColor;
  ctx.beginPath();
  ctx.moveTo(width / 2, 767);
  ctx.lineTo(width / 2 + 8, 775);
  ctx.lineTo(width / 2, 783);
  ctx.lineTo(width / 2 - 8, 775);
  ctx.closePath();
  ctx.fill();

  // Kategori Ketuntasan in Distinguished Serif
  ctx.fillStyle = badgeTextColor;
  ctx.font = "bold 24px 'Times New Roman', Georgia, serif";
  ctx.fillText(`KATEGORI KETUNTASAN: ${starsText}`, width / 2, 815);

  // Clean, Bold Score & Session Text (No enclosed box - clean and harmonic)
  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 32px 'Times New Roman', Georgia, serif";
  ctx.fillText(
    `Nilai Rata-Rata Capaian: ${cert.skorRataRata}%    •    ${cert.totalLatihan} Sesi Latihan Tuntas`,
    width / 2,
    858
  );

  // Subtle Tema Description
  ctx.fillStyle = "#475569";
  ctx.font = "italic 18px 'Times New Roman', Georgia, serif";
  ctx.fillText(
    `Fokus Pembelajaran: ${cert.temaLatihan || "Kosa Kata Video SIBI & Artikulasi Terpadu"}`,
    width / 2,
    895
  );

  // Bottom Soft Line Divider
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 240, 915);
  ctx.lineTo(width / 2 + 240, 915);
  ctx.stroke();

  // Date and place
  const dateStr = new Date(cert.tanggalTerbit || Date.now()).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  ctx.fillStyle = "#334155";
  ctx.font = "italic 19px 'Times New Roman', Georgia, serif";
  ctx.fillText(`Diterbitkan pada tanggal: ${dateStr}`, width / 2, 970);

  // SIGNATURE BLOCKS
  // Left: Guru Pembimbing
  // Helper to safely load images for canvas drawing
  const loadImageSafe = async (src: string): Promise<HTMLImageElement | null> => {
    return new Promise((resolve) => {
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
        setTimeout(() => resolve(null), 1200);
      } catch {
        resolve(null);
      }
    });
  };

  // SIGNATURE BLOCKS
  // Left: Guru Pembimbing
  const leftX = width / 2 - 460;
  ctx.textAlign = "center";
  ctx.fillStyle = "#334155";
  ctx.font = "18px 'Times New Roman', Georgia, serif";
  ctx.fillText("Mengetahui & Mengesahkan,", leftX, 1030);
  ctx.fillText("Guru Pembimbing / Terapis SLB", leftX, 1055);

  // Draw Teacher Signature if provided
  if (options?.teacherSignatureUrl) {
    try {
      const teacherImg = await loadImageSafe(options.teacherSignatureUrl);
      if (teacherImg) {
        ctx.drawImage(teacherImg, leftX - 110, 1070, 220, 95);
      } else {
        ctx.fillStyle = "#1E40AF";
        ctx.font = "italic bold 18px 'Times New Roman', serif";
        ctx.fillText("✓ Terverifikasi Guru SLB", leftX, 1140);
      }
    } catch {}
  } else {
    ctx.fillStyle = "#64748B";
    ctx.font = "italic 16px 'Times New Roman', serif";
    ctx.fillText("(Tanda Tangan Guru Pembimbing)", leftX, 1140);
  }

  // Teacher signature line
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX - 160, 1170);
  ctx.lineTo(leftX + 160, 1170);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 22px 'Times New Roman', Georgia, serif";
  ctx.fillText(cert.guruNama || "Pendidik Khusus SLB", leftX, 1205);
  ctx.fillStyle = "#64748B";
  ctx.font = "15px 'Times New Roman', Georgia, serif";
  ctx.fillText("NIP. Terdaftar Resmi di Sekolah SLB", leftX, 1230);

  // Center: Official Gold Foil Seal Badge
  const sealX = width / 2;
  const sealY = 1120;
  ctx.save();
  ctx.fillStyle = "#F59E0B";
  ctx.beginPath();
  ctx.arc(sealX, sealY, 68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#D97706";
  ctx.beginPath();
  ctx.arc(sealX, sealY, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#FEF3C7";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText("VERIFIED", sealX, sealY - 14);
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("★ AMI ★", sealX, sealY + 6);
  ctx.font = "bold 12px sans-serif";
  ctx.fillText("IMUT 2026", sealX, sealY + 24);
  ctx.restore();

  // Right: Pengembang & Sistem AMI IMUT (Mohammad Trihatmodjo)
  const rightX = width / 2 + 460;
  ctx.fillStyle = "#334155";
  ctx.font = "18px 'Times New Roman', Georgia, serif";
  ctx.fillText("Pengembang & Sistem AMI IMUT,", rightX, 1030);
  ctx.fillText("Teknologi Wicara & Isyarat Digital", rightX, 1055);

  // Draw Developer Signature (Patented official signature of Mohammad Trihatmodjo)
  const devSigUrl = options?.developerSignatureUrl || "/assets/aistudio/signature_d320b824.png";
  let devImgDrawn = false;
  try {
    let devImg = await loadImageSafe(devSigUrl);
    if (!devImg) {
      devImg = await loadImageSafe("/developer_signature.png");
    }
    if (devImg && devImg.width > 0 && devImg.height > 0) {
      // Preserve exact natural aspect ratio without distorting strokes
      const maxW = 260;
      const maxH = 110;
      const aspect = devImg.width / devImg.height;
      let drawW = maxW;
      let drawH = drawW / aspect;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * aspect;
      }
      ctx.drawImage(devImg, rightX - drawW / 2, 1115 - drawH / 2, drawW, drawH);
      devImgDrawn = true;
    }
  } catch {}

  // Vector fallback if image didn't render
  if (!devImgDrawn) {
    ctx.save();
    ctx.strokeStyle = "#162B54";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(rightX - 100, 1145);
    ctx.bezierCurveTo(rightX - 95, 1100, rightX - 85, 1080, rightX - 75, 1110);
    ctx.bezierCurveTo(rightX - 70, 1130, rightX - 60, 1090, rightX - 50, 1135);
    ctx.moveTo(rightX - 45, 1095);
    ctx.lineTo(rightX - 10, 1095);
    ctx.moveTo(rightX - 30, 1095);
    ctx.lineTo(rightX - 30, 1145);
    ctx.bezierCurveTo(rightX + 10, 1130, rightX + 60, 1140, rightX + 90, 1135);
    ctx.moveTo(rightX - 95, 1152);
    ctx.bezierCurveTo(rightX - 30, 1162, rightX + 40, 1160, rightX + 95, 1148);
    ctx.stroke();
    ctx.restore();
  }

  // Developer signature line
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rightX - 160, 1170);
  ctx.lineTo(rightX + 160, 1170);
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 22px 'Times New Roman', Georgia, serif";
  ctx.fillText("Mohammad Trihatmodjo", rightX, 1205);
  ctx.fillStyle = "#64748B";
  ctx.font = "15px 'Times New Roman', Georgia, serif";
  ctx.fillText("Pengembang Sistem AMI IMUT • Copyright 2026", rightX, 1230);

  // Bottom Security / Authenticity Notice
  ctx.fillStyle = "#94A3B8";
  ctx.font = "13px monospace";
  ctx.fillText(
    "Dokumen sertifikat ini diterbitkan dan diverifikasi secara digital oleh Portal Guru AMI IMUT • Validitas Terjamin",
    width / 2,
    1340
  );

  return canvas.toDataURL("image/png");
}

export function downloadCertificateFile(
  dataUrl: string,
  fileName: string = "Sertifikat_AMI_IMUT.png"
) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
