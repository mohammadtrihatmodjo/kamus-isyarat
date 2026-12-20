import { StudentProgressRecord, StudentSessionRecord, StudentTeacherNote } from "../types";
import { getCurrentUserSession } from "./auth";

const LOCAL_PROGRESS_KEY = "ami_imut_v2_student_progress";
const LOCAL_NOTES_KEY = "ami_imut_v2_teacher_notes";

export async function fetchStudentProgressData(): Promise<{
  sessions: StudentSessionRecord[];
  progressRecords: StudentProgressRecord[];
  teacherNotes: StudentTeacherNote[];
}> {
  try {
    const res = await fetch("/api/student-progress");
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (e) {
    console.warn("Could not fetch progress from server, using local fallback:", e);
  }

  // Fallback to local storage (strictly real data)
  const storedProgress = localStorage.getItem(LOCAL_PROGRESS_KEY);
  const storedNotes = localStorage.getItem(LOCAL_NOTES_KEY);

  return {
    sessions: [],
    progressRecords: storedProgress ? JSON.parse(storedProgress) : [],
    teacherNotes: storedNotes ? JSON.parse(storedNotes) : [],
  };
}

export async function recordStudentActivity(data: {
  targetWord: string;
  activityType:
    | "artikulasi_suku_kata"
    | "artikulasi_kata"
    | "teleprompter_artikulasi"
    | "kuis_sibi"
    | "kosa_kata"
    | "video_spok"
    | "kosa_kata_video";
  kategori?: string;
  skor?: number;
  status?: "Sangat Bagus" | "Bagus" | "Perlu Bimbingan";
  bintang?: number;
  catatanDetail?: string;
  audioDurationSeconds?: number;
}): Promise<void> {
  const currentUser = getCurrentUserSession();

  // STRICT REQUIREMENT: Only record when user is using a MURID account!
  // Data guru jangan dimasukan ke progress latihan.
  if (!currentUser || currentUser.role !== "murid") {
    return;
  }

  const studentName = currentUser.nama || "Murid";
  const studentClass = currentUser.kelas || "Kelas 3 SDLB";

  const payload = {
    studentName,
    studentClass,
    studentRole: "murid",
    activityType: data.activityType,
    targetWord: data.targetWord,
    kategori: data.kategori || "Latihan Artikulasi & Suku Kata",
    skor: data.skor || 85,
    status: data.status || "Bagus",
    bintang: data.bintang || 3,
    catatanDetail: data.catatanDetail || "Latihan artikulasi diselesaikan.",
    audioDurationSeconds: data.audioDurationSeconds || 3,
  };

  try {
    await fetch("/api/student-progress/record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn("Could not post progress to server, storing locally:", err);
  }

  // Backup in local storage
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    const list: any[] = raw ? JSON.parse(raw) : [];
    list.unshift({
      id: "rec-" + Date.now(),
      ...payload,
      timestamp: Date.now(),
    });
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(list.slice(0, 100)));
  } catch (e) {
    console.warn("Error caching progress locally:", e);
  }
}

export async function addTeacherNote(
  studentName: string,
  teacherName: string,
  catatan: string,
  bintangApresiasi: number = 3
): Promise<boolean> {
  try {
    const res = await fetch("/api/student-progress/note", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentName,
        teacherName,
        catatan,
        bintangApresiasi,
      }),
    });
    if (res.ok) {
      return true;
    }
  } catch (err) {
    console.warn("Failed to post note to server, saving locally:", err);
  }

  try {
    const raw = localStorage.getItem(LOCAL_NOTES_KEY);
    const list: any[] = raw ? JSON.parse(raw) : [];
    list.unshift({
      id: "note-" + Date.now(),
      studentName,
      teacherName,
      catatan,
      bintangApresiasi,
      timestamp: Date.now(),
    });
    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export async function resetStudentProgressData(): Promise<boolean> {
  try {
    await fetch("/api/student-progress/reset", { method: "POST" });
  } catch (e) {
    console.warn("Failed to call reset api:", e);
  }
  localStorage.removeItem(LOCAL_PROGRESS_KEY);
  localStorage.removeItem(LOCAL_NOTES_KEY);
  return true;
}

const LOCAL_CERTIFICATES_KEY = "ami_imut_v2_certificates";

export async function fetchStudentCertificates(): Promise<any[]> {
  try {
    const res = await fetch("/api/student-certificates");
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (e) {
    console.warn("Could not fetch certificates from server, fallback to local:", e);
  }

  try {
    const stored = localStorage.getItem(LOCAL_CERTIFICATES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export async function issueStudentCertificate(payload: {
  studentName: string;
  studentClass: string;
  temaLatihan: string;
  guruNama: string;
  catatanGuru?: string;
  skorRataRata: number;
  totalLatihan: number;
  kategoriKetuntasan: string;
  levelBadge: string;
}): Promise<any> {
  try {
    const res = await fetch("/api/student-certificates/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn("Error calling issue certificate api:", err);
  }

  // Local storage fallback
  try {
    const raw = localStorage.getItem(LOCAL_CERTIFICATES_KEY);
    const list: any[] = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    const cert = {
      id: "cert-" + now,
      nomorSertifikat: `AMI-IMUT/SDLB/${new Date().getFullYear()}/${String(list.length + 1).padStart(3, "0")}`,
      ...payload,
      tanggalTerbit: now,
      statusKenaikan: "Baru",
      riwayatKenaikan: [{ level: payload.kategoriKetuntasan, skor: payload.skorRataRata, waktu: now }],
    };
    list.unshift(cert);
    localStorage.setItem(LOCAL_CERTIFICATES_KEY, JSON.stringify(list));
    return cert;
  } catch {
    return null;
  }
}

export async function seedDemoStudentPractices(
  studentName: string,
  studentClass: string,
  targetScore: number = 88
): Promise<boolean> {
  try {
    const res = await fetch("/api/student-certificates/seed-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentName, studentClass, targetScore }),
    });
    return res.ok;
  } catch (err) {
    console.warn("Error calling seed-demo:", err);
    return false;
  }
}

export async function clearSystemLogs(options: {
  target: "murid" | "guru" | "presensi_semua" | "latihan" | "semua";
  scopeTingkat?: string;
  scopeKelas?: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch("/api/student-progress/clear-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
    });
    if (res.ok) {
      const json = await res.json();
      return { success: true, message: json.message || "Log berhasil dibersihkan." };
    }
  } catch (err: any) {
    console.warn("Could not call clear-logs api:", err);
  }

  // LocalStorage fallback cleaning
  try {
    if (
      options.target === "murid" ||
      options.target === "guru" ||
      options.target === "presensi_semua" ||
      options.target === "semua"
    ) {
      localStorage.removeItem("ami_imut_v2_sessions");
    }
    if (options.target === "latihan" || options.target === "semua") {
      localStorage.removeItem("ami_imut_v2_progress");
      localStorage.removeItem("ami_imut_v2_notes");
      localStorage.removeItem("ami_imut_v2_certificates");
    }
    return { success: true, message: "Log lokal berhasil dibersihkan." };
  } catch {
    return { success: false, message: "Gagal membersihkan log." };
  }
}

export async function deleteSingleSession(id: string): Promise<boolean> {
  try {
    const res = await fetch("/api/student-sessions/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    return res.ok;
  } catch (e) {
    console.warn("Could not delete session on server:", e);
    return false;
  }
}

export const OFFICIAL_DEVELOPER_SIGNATURE = "/assets/aistudio/signature_d320b824.png";
export const OFFICIAL_DEVELOPER_NAME = "Mohammad Trihatmodjo";

export interface CertificateSignatures {
  teacherSignature: string | null;
  teacherName: string;
  developerSignature: string;
  developerName: string;
}

const LOCAL_SIGNATURES_KEY = "ami_imut_v2_signatures";

export async function fetchCertificateSignatures(): Promise<CertificateSignatures> {
  const defaultSignatures: CertificateSignatures = {
    teacherSignature: null,
    teacherName: "Trihatmodjo, S.Pd",
    developerSignature: OFFICIAL_DEVELOPER_SIGNATURE,
    developerName: OFFICIAL_DEVELOPER_NAME,
  };

  try {
    const res = await fetch("/api/certificate-signatures");
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          ...json.data,
          // Always lock developer signature to official patented signature
          developerSignature: OFFICIAL_DEVELOPER_SIGNATURE,
          developerName: OFFICIAL_DEVELOPER_NAME,
        };
      }
    }
  } catch (err) {
    console.warn("Could not fetch signatures from server:", err);
  }

  try {
    const raw = localStorage.getItem(LOCAL_SIGNATURES_KEY);
    if (raw) {
      return {
        ...defaultSignatures,
        ...JSON.parse(raw),
        developerSignature: OFFICIAL_DEVELOPER_SIGNATURE,
        developerName: OFFICIAL_DEVELOPER_NAME,
      };
    }
  } catch {}

  return defaultSignatures;
}

export async function saveCertificateSignatures(
  data: Partial<CertificateSignatures>
): Promise<CertificateSignatures> {
  // Developer signature is locked/patented and cannot be altered
  const safeData = {
    ...data,
    developerSignature: OFFICIAL_DEVELOPER_SIGNATURE,
    developerName: OFFICIAL_DEVELOPER_NAME,
  };

  try {
    const res = await fetch("/api/certificate-signatures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(safeData),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const finalData = {
          ...json.data,
          developerSignature: OFFICIAL_DEVELOPER_SIGNATURE,
          developerName: OFFICIAL_DEVELOPER_NAME,
        };
        localStorage.setItem(LOCAL_SIGNATURES_KEY, JSON.stringify(finalData));
        return finalData;
      }
    }
  } catch (err) {
    console.warn("Error posting signatures:", err);
  }

  // Fallback to localStorage
  const current = await fetchCertificateSignatures();
  const updated = {
    ...current,
    ...safeData,
    developerSignature: OFFICIAL_DEVELOPER_SIGNATURE,
    developerName: OFFICIAL_DEVELOPER_NAME,
  };
  localStorage.setItem(LOCAL_SIGNATURES_KEY, JSON.stringify(updated));
  return updated;
}

