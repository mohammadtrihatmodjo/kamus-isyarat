import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  Award,
  BookOpen,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Star,
  Search,
  Filter,
  RefreshCw,
  Printer,
  Send,
  MessageSquare,
  Shield,
  GraduationCap,
  Smile,
  Layers,
  Activity,
  Calendar,
  Download,
  Medal,
  FileCheck,
  Check,
  PenTool,
  Trash2,
  School,
  Cloud,
  Lock,
  Smartphone,
  Laptop,
  Tablet,
  Monitor,
  Globe,
  Radio,
} from "lucide-react";
import {
  StudentProgressRecord,
  StudentSessionRecord,
  StudentTeacherNote,
  UserSession,
  StudentCertificate,
  StudentEligibilitySummary,
} from "../types";
import {
  fetchStudentProgressData,
  addTeacherNote,
  resetStudentProgressData,
  fetchStudentCertificates,
  issueStudentCertificate,
  seedDemoStudentPractices,
  fetchCertificateSignatures,
  saveCertificateSignatures,
  deleteSingleSession,
  OFFICIAL_DEVELOPER_SIGNATURE,
} from "../utils/studentProgress";
import {
  evaluateStudentEligibility,
  getMasteryLevel,
  generateCertificateNumber,
} from "../utils/certificateUtils";
import { StudentCertificateModal } from "./StudentCertificateModal";
import { SignaturePadModal } from "./SignaturePadModal";
import { ClearLogsModal } from "./ClearLogsModal";
import { CloudStorageConfigModal } from "./CloudStorageConfigModal";
import { playPopSound, playSuccessSound, triggerHaptic } from "../utils/audioUtils";

interface TeacherDashboardPageProps {
  currentUser: UserSession;
}

export const TeacherDashboardPage: React.FC<TeacherDashboardPageProps> = ({
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<
    "presensi" | "nilai_latihan" | "kosa_kata" | "perkembangan" | "sertifikat"
  >("presensi");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessions, setSessions] = useState<StudentSessionRecord[]>([]);
  const [progressRecords, setProgressRecords] = useState<StudentProgressRecord[]>([]);
  const [teacherNotes, setTeacherNotes] = useState<StudentTeacherNote[]>([]);
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [selectedCertForModal, setSelectedCertForModal] = useState<StudentCertificate | null>(null);
  const [isIssuingCert, setIsIssuingCert] = useState<boolean>(false);
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string>("");

  // Filter & Scope states (Separasi Database per Jenjang & Kelas)
  const getInitialTingkat = (): "semua" | "SDLB" | "SMPLB" | "SMALB" => {
    const k = (currentUser.kelas || "").toUpperCase();
    if (k.includes("SMPLB")) return "SMPLB";
    if (k.includes("SMALB")) return "SMALB";
    if (k.includes("SDLB")) return "SDLB";
    return "SDLB"; // default to SDLB so data is segmented immediately
  };

  const getInitialKelas = (): string => {
    const k = (currentUser.kelas || "").toUpperCase();
    const match = k.match(/KELAS\s*(\d+)/i);
    if (match && match[1]) {
      return match[1];
    }
    return "semua";
  };

  const [activeTingkat, setActiveTingkat] = useState<"semua" | "SDLB" | "SMPLB" | "SMALB">(getInitialTingkat());
  const [activeKelasNumber, setActiveKelasNumber] = useState<string>(getInitialKelas()); // "semua" | "1".."12"
  const [searchStudent, setSearchStudent] = useState<string>("");
  const [filterRole, setFilterRole] = useState<string>("semua"); // "semua" | "murid" | "guru"
  const [filterDevice, setFilterDevice] = useState<string>("semua"); // "semua" | "hp" | "laptop" | "tablet"
  const [isRefreshingRealtime, setIsRefreshingRealtime] = useState<boolean>(false);
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState<string>("");

  // Modals state
  const [isClearLogsModalOpen, setIsClearLogsModalOpen] = useState<boolean>(false);
  const [isCloudConfigModalOpen, setIsCloudConfigModalOpen] = useState<boolean>(false);
  const [teacherSignature, setTeacherSignature] = useState<string | null>(null);
  const [showTeacherSignModal, setShowTeacherSignModal] = useState<boolean>(false);

  // Teacher feedback form state
  const [newNoteText, setNewNoteText] = useState<string>("");
  const [newNoteStar, setNewNoteStar] = useState<number>(3);
  const [isSendingNote, setIsSendingNote] = useState<boolean>(false);
  const [noteSuccessNotice, setNoteSuccessNotice] = useState<string>("");

  // Helper matching student or record to active jenjang and class
  const isMatchScope = (classStr: string) => {
    const str = (classStr || "").toUpperCase();
    if (activeTingkat !== "semua" && !str.includes(activeTingkat)) {
      return false;
    }
    if (activeKelasNumber !== "semua") {
      const pattern = new RegExp(`KELAS\\s*${activeKelasNumber}(\\s|$|-|\\b)`, "i");
      if (!pattern.test(str)) return false;
    }
    return true;
  };

  // Load real-time data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [data, certList] = await Promise.all([
        fetchStudentProgressData(),
        fetchStudentCertificates(),
      ]);
      setSessions(data.sessions || []);
      setProgressRecords(data.progressRecords || []);
      setTeacherNotes(data.teacherNotes || []);
      setCertificates(certList || []);

      fetchCertificateSignatures().then((sigs) => {
        if (sigs.teacherSignature) setTeacherSignature(sigs.teacherSignature);
      });

      const studentOnly = (data.sessions || [])
        .filter((s) => s.role === "murid")
        .filter((s) => isMatchScope(s.kelas));

      if (studentOnly.length > 0) {
        if (!selectedStudentForDetail || !studentOnly.some((s) => s.nama === selectedStudentForDetail)) {
          setSelectedStudentForDetail(studentOnly[0].nama);
        }
      } else {
        setSelectedStudentForDetail("");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualRealtimeRefresh = async () => {
    setIsRefreshingRealtime(true);
    triggerHaptic(30);
    playPopSound();
    try {
      const [data, certList] = await Promise.all([
        fetchStudentProgressData(),
        fetchStudentCertificates(),
      ]);
      setSessions(data.sessions || []);
      setProgressRecords(data.progressRecords || []);
      setTeacherNotes(data.teacherNotes || []);
      setCertificates(certList || []);
    } finally {
      setTimeout(() => setIsRefreshingRealtime(false), 500);
    }
  };

  useEffect(() => {
    loadData();
    // Fast real-time monitoring polling every 4 seconds for live classroom logins
    const interval = setInterval(() => {
      Promise.all([fetchStudentProgressData(), fetchStudentCertificates()]).then(
        ([data, certList]) => {
          setSessions(data.sessions || []);
          setProgressRecords(data.progressRecords || []);
          setTeacherNotes(data.teacherNotes || []);
          setCertificates(certList || []);
        }
      );
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Update selected student when activeTingkat or activeKelasNumber changes
  useEffect(() => {
    const matchingStudents = sessions
      .filter((s) => s.role === "murid")
      .filter((s) => isMatchScope(s.kelas));
    if (matchingStudents.length > 0) {
      if (!matchingStudents.some((s) => s.nama === selectedStudentForDetail)) {
        setSelectedStudentForDetail(matchingStudents[0].nama);
      }
    } else {
      setSelectedStudentForDetail("");
    }
  }, [activeTingkat, activeKelasNumber, sessions]);

  // Murid-only sessions segmented strictly by active jenjang & class
  const studentSessions = useMemo(() => {
    return sessions
      .filter((s) => s.role === "murid")
      .filter((s) => isMatchScope(s.kelas));
  }, [sessions, activeTingkat, activeKelasNumber]);

  // Filtered progress records for active level & class
  const filteredProgressRecords = useMemo(() => {
    return progressRecords.filter((r) => isMatchScope(r.studentClass));
  }, [progressRecords, activeTingkat, activeKelasNumber]);

  // Real-time Summary Statistics (Calculated strictly for active level/class)
  const stats = useMemo(() => {
    const totalStudents = studentSessions.length;
    const onlineStudents = studentSessions.filter((s) => s.isOnline).length;
    const totalExercises = filteredProgressRecords.length;
    const avgScore =
      totalExercises > 0
        ? Math.round(
            filteredProgressRecords.reduce((acc, curr) => acc + (curr.skor || 0), 0) /
              totalExercises
          )
        : 0;
    const highScoresCount = filteredProgressRecords.filter((r) => r.skor >= 85).length;
    const needGuidanceCount = filteredProgressRecords.filter((r) => r.skor < 75).length;

    return {
      totalStudents,
      onlineStudents,
      totalExercises,
      avgScore,
      highScoresCount,
      needGuidanceCount,
    };
  }, [studentSessions, filteredProgressRecords]);

  // Real-Time Device Statistics Breakdown
  const deviceStats = useMemo(() => {
    let onlineCount = 0;
    let hpCount = 0;
    let laptopCount = 0;
    let tabletCount = 0;

    sessions.forEach((s) => {
      if (s.isOnline) onlineCount++;
      const tip =
        s.tipePerangkat ||
        (/android|iphone/i.test(s.perangkat || "")
          ? "hp"
          : /ipad|tablet/i.test(s.perangkat || "")
          ? "tablet"
          : "laptop");
      if (tip === "hp") hpCount++;
      else if (tip === "tablet") tabletCount++;
      else laptopCount++;
    });

    return {
      onlineCount,
      hpCount,
      laptopCount,
      tabletCount,
      total: sessions.length,
    };
  }, [sessions]);

  // Filtered Sessions for Tab 1 (Presensi)
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchSearch =
        !searchStudent ||
        s.nama.toLowerCase().includes(searchStudent.toLowerCase()) ||
        (s.kelas && s.kelas.toLowerCase().includes(searchStudent.toLowerCase())) ||
        (s.perangkat && s.perangkat.toLowerCase().includes(searchStudent.toLowerCase())) ||
        (s.browser && s.browser.toLowerCase().includes(searchStudent.toLowerCase())) ||
        (s.os && s.os.toLowerCase().includes(searchStudent.toLowerCase()));

      const matchRole =
        filterRole === "semua" ? true : s.role === filterRole;

      const deviceType =
        s.tipePerangkat ||
        (/android|iphone/i.test(s.perangkat || "")
          ? "hp"
          : /ipad|tablet/i.test(s.perangkat || "")
          ? "tablet"
          : "laptop");
      const matchDevice =
        filterDevice === "semua" ? true : deviceType === filterDevice;

      const matchScope = s.role === "guru" ? true : isMatchScope(s.kelas);

      return matchSearch && matchRole && matchDevice && matchScope;
    });
  }, [sessions, searchStudent, filterRole, filterDevice, activeTingkat, activeKelasNumber]);

  // Filtered progress records for Tab 2 (Nilai Latihan)
  const filteredRecords = useMemo(() => {
    return filteredProgressRecords.filter((r) => {
      return (
        !searchStudent ||
        r.studentName.toLowerCase().includes(searchStudent.toLowerCase()) ||
        r.targetWord.toLowerCase().includes(searchStudent.toLowerCase())
      );
    });
  }, [filteredProgressRecords, searchStudent]);

  // Selected student detail for Tab 4 (Perkembangan)
  const selectedStudentDetail = useMemo(() => {
    if (!selectedStudentForDetail) return null;

    const session = studentSessions.find(
      (s) => s.nama.toLowerCase() === selectedStudentForDetail.toLowerCase()
    );
    const records = filteredProgressRecords.filter(
      (r) => r.studentName.toLowerCase() === selectedStudentForDetail.toLowerCase()
    );
    const notes = teacherNotes.filter(
      (n) => n.studentName.toLowerCase() === selectedStudentForDetail.toLowerCase()
    );

    const wordsStudied = Array.from(new Set(records.map((r) => r.targetWord)));
    const avgScore =
      records.length > 0
        ? Math.round(records.reduce((acc, c) => acc + c.skor, 0) / records.length)
        : 0;

    return {
      session,
      records,
      notes,
      wordsStudied,
      avgScore,
    };
  }, [selectedStudentForDetail, studentSessions, filteredProgressRecords, teacherNotes]);

  // Syllable mastery calculation from segmented progress records
  const syllableMastery = useMemo(() => {
    const map = new Map<string, { count: number; totalScore: number }>();
    for (const r of filteredProgressRecords) {
      const word = r.targetWord.toUpperCase();
      const existing = map.get(word) || { count: 0, totalScore: 0 };
      existing.count += 1;
      existing.totalScore += r.skor || 0;
      map.set(word, existing);
    }

    return Array.from(map.entries()).map(([word, data]) => ({
      word,
      count: data.count,
      avgScore: Math.round(data.totalScore / data.count),
    }));
  }, [filteredProgressRecords]);

  // Certificate Eligibility for registered Murid in active scope
  const studentEligibilityList = useMemo(() => {
    return studentSessions.map((student) => {
      return evaluateStudentEligibility(
        student.nama,
        student.kelas,
        filteredProgressRecords,
        certificates
      );
    });
  }, [studentSessions, filteredProgressRecords, certificates]);

  const handleSaveTeacherSignature = async (sigUrl: string | null) => {
    setTeacherSignature(sigUrl);
    await saveCertificateSignatures({ teacherSignature: sigUrl });
    setActionSuccessNotice("✓ Tanda tangan Guru Pembimbing berhasil disimpan.");
    setTimeout(() => setActionSuccessNotice(""), 3500);
  };

  const handleLogsCleared = (msg: string) => {
    setActionSuccessNotice("✓ " + msg);
    setTimeout(() => setActionSuccessNotice(""), 4500);
    loadData();
  };

  const handleDeleteSingleSession = async (id: string, name: string) => {
    if (confirm(`Hapus log masuk untuk "${name}"? Baris ini akan dibersihkan dari tabel presensi.`)) {
      triggerHaptic(30);
      playPopSound();
      const ok = await deleteSingleSession(id);
      if (ok) {
        playSuccessSound();
        setActionSuccessNotice(`✓ Log masuk untuk "${name}" berhasil dihapus.`);
        setTimeout(() => setActionSuccessNotice(""), 3500);
        loadData();
      } else {
        alert("Gagal menghapus log sesi.");
      }
    }
  };

  const eligibleCount = useMemo(() => {
    return studentEligibilityList.filter((s) => s.isEligible).length;
  }, [studentEligibilityList]);

  // Handle Open or Issue Certificate for a student
  const handleOpenCertificateFor = async (student: StudentEligibilitySummary) => {
    triggerHaptic(30);
    playPopSound();

    let cert = student.existingCertificate;
    if (!cert || student.canUpgrade) {
      setIsIssuingCert(true);
      const issued = await issueStudentCertificate({
        studentName: student.studentName,
        studentClass: student.studentClass,
        temaLatihan: "Kosa Kata Video SIBI & Artikulasi Terpadu",
        guruNama: currentUser.nama || "Pendidik Khusus SLB",
        catatanGuru: "Telah menyelesaikan minimal 3 latihan per tema hingga kosa kata video secara tuntas.",
        skorRataRata: student.overallAvgScore,
        totalLatihan: student.totalPracticeCount,
        kategoriKetuntasan: student.currentMasteryLevel,
        levelBadge: getMasteryLevel(student.overallAvgScore).badge,
      });
      setIsIssuingCert(false);
      if (issued) {
        cert = issued;
        await loadData();
      }
    }

    if (cert) {
      setSelectedCertForModal(cert);
    }
  };

  // Helper for teacher to seed demo practice data for testing certificates
  const handleSeedDemoPractice = async (studentName: string, studentClass: string) => {
    triggerHaptic(30);
    playPopSound();
    const ok = await seedDemoStudentPractices(studentName, studentClass, 89);
    if (ok) {
      setActionSuccessNotice(
        `✓ Berhasil menambahkan 4 latihan video untuk ${studentName}! Murid ini sekarang memenuhi syarat sertifikat.`
      );
      setTimeout(() => setActionSuccessNotice(""), 4500);
      playSuccessSound();
      await loadData();
    }
  };

  // Handle Save Note
  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim() || !selectedStudentForDetail) return;

    setIsSendingNote(true);
    triggerHaptic(30);
    playPopSound();

    const ok = await addTeacherNote(
      selectedStudentForDetail,
      currentUser.nama,
      newNoteText.trim(),
      newNoteStar
    );

    if (ok) {
      setNewNoteText("");
      setNoteSuccessNotice("Catatan guru & apresiasi bintang berhasil tersimpan ke profil murid!");
      setTimeout(() => setNoteSuccessNotice(""), 3500);
      loadData();
    }
    setIsSendingNote(false);
  };

  const handleResetData = async () => {
    if (confirm("Kosongkan seluruh riwayat sesi dan latihan murid? Data yang dihapus tidak dapat dikembalikan.")) {
      triggerHaptic(40);
      await resetStudentProgressData();
      loadData();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5">
      {/* TOP BANNER DASHBOARD GURU */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-lg border border-blue-800/60 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-400 text-slate-950 font-black text-xs rounded-full shadow-xs">
              <GraduationCap className="w-4 h-4" />
              <span>Portal Khusus Guru SLB &amp; Terapis Wicara</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              Monitoring Real-Time Murid Tunarungu
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 leading-relaxed max-w-2xl">
              Memantau kehadiran murid (SDLB, SMPLB, SMALB), evaluasi artikulasi bicara AI, serta pencatatan kosa kata secara langsung.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={loadData}
              disabled={isLoading}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Perbarui Data</span>
            </button>

            <button
              onClick={() => setIsClearLogsModalOpen(true)}
              className="px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Hapus log presensi murid atau guru yang sudah masuk agar halaman bersih kembali"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-300" />
              <span>Hapus Log Masuk</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rekap</span>
            </button>
          </div>
        </div>

        {/* 4 SUMMARY STAT CARDS (REAL-TIME DATA ONLY) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-5">
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-blue-200 text-xs font-bold mb-1">
              <span>Murid Masuk Aplikasi</span>
              <Users className="w-4 h-4 text-yellow-300" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-white">
                {stats.totalStudents}
              </span>
              <span className="text-[11px] font-bold text-emerald-300">
                ({stats.onlineStudents} Online)
              </span>
            </div>
            <p className="text-[10px] text-blue-200/80 mt-0.5">
              {activeTingkat === "semua" ? "Semua Jenjang" : `${activeTingkat}${activeKelasNumber !== "semua" ? ` • Kelas ${activeKelasNumber}` : ""}`}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-blue-200 text-xs font-bold mb-1">
              <span>Rata-Rata Skor AI</span>
              <TrendingUp className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-white">
                {stats.avgScore > 0 ? `${stats.avgScore}%` : "—"}
              </span>
              <span className="text-[11px] font-bold text-yellow-300">
                {stats.avgScore >= 85 ? "Sangat Baik" : stats.avgScore >= 70 ? "Baik" : "Real-time"}
              </span>
            </div>
            <p className="text-[10px] text-blue-200/80 mt-0.5">Dari Latihan Murid</p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-blue-200 text-xs font-bold mb-1">
              <span>Total Latihan Murid</span>
              <BookOpen className="w-4 h-4 text-sky-300" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-white">
                {stats.totalExercises}
              </span>
              <span className="text-[11px] font-bold text-blue-200">
                Sesi Suara
              </span>
            </div>
            <p className="text-[10px] text-blue-200/80 mt-0.5">Terekam &amp; Dinilai</p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-blue-200 text-xs font-bold mb-1">
              <span>Tuntas / Perlu Bimbingan</span>
              <Award className="w-4 h-4 text-amber-300" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-emerald-300">
                {stats.highScoresCount}
              </span>
              <span className="text-[11px] font-bold text-rose-300">
                / {stats.needGuidanceCount} Butuh
              </span>
            </div>
            <p className="text-[10px] text-blue-200/80 mt-0.5">Target Ketuntasan</p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SEPARASI DATA DATABASE PER GURU & JENJANG (SDLB, SMPLB, SMALB)             */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border-2 border-blue-200 p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-900 flex items-center justify-center font-black shrink-0">
              <School className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black text-slate-900">
                  Separasi Database Murid per Jenjang &amp; Kelas
                </h3>
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-900 text-[10px] font-black rounded-full uppercase border border-blue-200">
                  Aktif: {activeTingkat === "semua" ? "Semua Jenjang" : activeTingkat} {activeKelasNumber !== "semua" ? `(Kelas ${activeKelasNumber})` : ""}
                </span>
                {(activeTingkat !== getInitialTingkat() || activeKelasNumber !== getInitialKelas()) && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      setActiveTingkat(getInitialTingkat());
                      setActiveKelasNumber(getInitialKelas());
                    }}
                    className="px-2 py-0.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-md text-[10px] shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                    title="Kembalikan tampilan ke kelas yang diampu"
                  >
                    <span>↺ Kembali ke Kelas Saya ({currentUser.kelas})</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Guru Kelas 1 SDLB, SMPLB, dan SMALB terpisah mandiri agar database tidak bercampur dan tidak membingungkan pengguna.
              </p>
              <div className="flex items-center gap-1.5 mt-1 text-[11px] font-bold text-blue-900">
                <GraduationCap className="w-3.5 h-3.5 text-blue-700" />
                <span>Akun Anda: {currentUser.nama} ({currentUser.kelas || "Pendidik SLB"})</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => {
                triggerHaptic(20);
                setIsCloudConfigModalOpen(true);
              }}
              className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs hover:scale-[1.02]"
              title="Periksa dan konfigurasi Cloud Storage (Cloudinary/Supabase) agar video tersimpan online di semua gawai"
            >
              <Cloud className="w-3.5 h-3.5 text-blue-600" />
              <span>Cloud &amp; DB (.env)</span>
            </button>

            <button
              onClick={() => setIsClearLogsModalOpen(true)}
              className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs hover:scale-[1.02]"
              title="Buka menu untuk membersihkan data murid atau guru yang sudah masuk"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Menu Hapus Log</span>
            </button>
          </div>
        </div>

        {/* 4 PILIHAN JENJANG BUTTONS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setActiveTingkat("SDLB");
              setActiveKelasNumber("semua");
            }}
            className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              activeTingkat === "SDLB"
                ? "border-amber-500 bg-amber-50/80 shadow-xs ring-2 ring-amber-400/30"
                : "border-slate-200 hover:border-amber-300 bg-slate-50/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900">🎒 SDLB</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-200 text-amber-900 rounded-md">
                Kelas 1 - 6
              </span>
            </div>
            <p className="text-[10px] text-slate-600 mt-1">SD Luar Biasa (Dasar)</p>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setActiveTingkat("SMPLB");
              setActiveKelasNumber("semua");
            }}
            className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              activeTingkat === "SMPLB"
                ? "border-blue-500 bg-blue-50/80 shadow-xs ring-2 ring-blue-400/30"
                : "border-slate-200 hover:border-blue-300 bg-slate-50/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900">📘 SMPLB</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-blue-200 text-blue-900 rounded-md">
                Kelas 7 - 9
              </span>
            </div>
            <p className="text-[10px] text-slate-600 mt-1">SMP Luar Biasa</p>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setActiveTingkat("SMALB");
              setActiveKelasNumber("semua");
            }}
            className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              activeTingkat === "SMALB"
                ? "border-indigo-500 bg-indigo-50/80 shadow-xs ring-2 ring-indigo-400/30"
                : "border-slate-200 hover:border-indigo-300 bg-slate-50/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900">🎓 SMALB</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-indigo-200 text-indigo-900 rounded-md">
                Kelas 10 - 12
              </span>
            </div>
            <p className="text-[10px] text-slate-600 mt-1">SMA Luar Biasa</p>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setActiveTingkat("semua");
              setActiveKelasNumber("semua");
            }}
            className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              activeTingkat === "semua"
                ? "border-slate-800 bg-slate-100 shadow-xs ring-2 ring-slate-400/30"
                : "border-slate-200 hover:border-slate-400 bg-slate-50/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900">🏫 Semua Jenjang</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-200 text-slate-800 rounded-md">
                Gabungan
              </span>
            </div>
            <p className="text-[10px] text-slate-600 mt-1">Lihat Seluruh Murid</p>
          </button>
        </div>

        {/* SUB-FILTER KELAS SPESIFIK (JIKA SDLB, SMPLB, ATAU SMALB AKTIF) */}
        {activeTingkat !== "semua" && (
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100 text-xs">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Filter Kelas Spesifik:</span>
            <button
              onClick={() => setActiveKelasNumber("semua")}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeKelasNumber === "semua"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua Kelas {activeTingkat}
            </button>
            {activeTingkat === "SDLB" &&
              ["1", "2", "3", "4", "5", "6"].map((num) => (
                <button
                  key={num}
                  onClick={() => setActiveKelasNumber(num)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeKelasNumber === num
                      ? "bg-amber-500 text-slate-950 font-black shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Kelas {num}
                </button>
              ))}
            {activeTingkat === "SMPLB" &&
              ["7", "8", "9"].map((num) => (
                <button
                  key={num}
                  onClick={() => setActiveKelasNumber(num)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeKelasNumber === num
                      ? "bg-blue-600 text-white font-black shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Kelas {num}
                </button>
              ))}
            {activeTingkat === "SMALB" &&
              ["10", "11", "12"].map((num) => (
                <button
                  key={num}
                  onClick={() => setActiveKelasNumber(num)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeKelasNumber === num
                      ? "bg-indigo-600 text-white font-black shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Kelas {num}
                </button>
              ))}
          </div>
        )}
      </div>

      {/* 4 MENU TABS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => {
            triggerHaptic(20);
            setActiveTab("presensi");
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "presensi"
              ? "bg-blue-700 text-white shadow-sm"
              : "text-slate-700 hover:text-blue-900 hover:bg-slate-100"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>1. Siapa yang Sudah Akses</span>
          <span className="ml-1 px-1.5 py-0.2 bg-white/20 text-white rounded-full text-[10px]">
            {sessions.length}
          </span>
        </button>

        <button
          onClick={() => {
            triggerHaptic(20);
            setActiveTab("nilai_latihan");
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "nilai_latihan"
              ? "bg-blue-700 text-white shadow-sm"
              : "text-slate-700 hover:text-blue-900 hover:bg-slate-100"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>2. Nilai Latihan Murid</span>
          <span className="ml-1 px-1.5 py-0.2 bg-white/20 text-white rounded-full text-[10px]">
            {progressRecords.length}
          </span>
        </button>

        <button
          onClick={() => {
            triggerHaptic(20);
            setActiveTab("kosa_kata");
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "kosa_kata"
              ? "bg-blue-700 text-white shadow-sm"
              : "text-slate-700 hover:text-blue-900 hover:bg-slate-100"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>3. Suku Kata &amp; Kosa Kata</span>
        </button>

        <button
          onClick={() => {
            triggerHaptic(20);
            setActiveTab("perkembangan");
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "perkembangan"
              ? "bg-blue-700 text-white shadow-sm"
              : "text-slate-700 hover:text-blue-900 hover:bg-slate-100"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>4. Perkembangan &amp; Catatan Guru</span>
        </button>

        <button
          onClick={() => {
            triggerHaptic(20);
            setActiveTab("sertifikat");
          }}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === "sertifikat"
              ? "bg-gradient-to-r from-amber-600 to-yellow-600 text-white shadow-md"
              : "text-amber-950 hover:text-amber-900 hover:bg-amber-50"
          }`}
        >
          <Award className="w-4 h-4 text-amber-500" />
          <span>5. Sertifikat Kompetensi &amp; Unduhan</span>
          <span className="ml-1 px-1.5 py-0.2 bg-amber-400 text-slate-950 font-black rounded-full text-[10px]">
            {eligibleCount} Siap
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: SIAPA YANG SUDAH AKSES APLIKASI (PRESENSI & SESI REAL-TIME)       */}
      {/* ========================================================================= */}
      {activeTab === "presensi" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                Riwayat Akses Masuk Aplikasi (Presensi Real-Time)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Mencatat nama murid dan pendidik yang membuka aplikasi, waktu akses, serta tingkat SDLB, SMPLB, dan SMALB.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200 flex items-center gap-1.5 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                {deviceStats.onlineCount} Online Realtime
              </span>
              <button
                onClick={handleManualRealtimeRefresh}
                disabled={isRefreshingRealtime}
                className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                title="Perbarui data presensi dan status gawai sekarang"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isRefreshingRealtime ? "animate-spin" : ""}`} />
                <span>{isRefreshingRealtime ? "Menyinkronkan..." : "Segarkan Realtime"}</span>
              </button>
              <button
                onClick={() => setIsClearLogsModalOpen(true)}
                className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-full text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                title="Bersihkan log presensi murid atau guru"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Hapus Log Masuk</span>
              </button>
            </div>
          </div>

          {/* STATISTIK REALTIME PERANGKAT & GAWAI */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-800 truncate">Sedang Online</p>
                <p className="text-base sm:text-lg font-black text-emerald-950 leading-tight">
                  {deviceStats.onlineCount} <span className="text-[11px] font-medium text-emerald-700">Aktif</span>
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-blue-800 truncate">HP / Smartphone</p>
                <p className="text-base sm:text-lg font-black text-blue-950 leading-tight">
                  {deviceStats.hpCount} <span className="text-[11px] font-medium text-blue-700">Gawai</span>
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Laptop className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-indigo-800 truncate">Laptop / Komputer</p>
                <p className="text-base sm:text-lg font-black text-indigo-950 leading-tight">
                  {deviceStats.laptopCount} <span className="text-[11px] font-medium text-indigo-700">Perangkat</span>
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Tablet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-amber-800 truncate">Tablet / iPad</p>
                <p className="text-base sm:text-lg font-black text-amber-950 leading-tight">
                  {deviceStats.tabletCount} <span className="text-[11px] font-medium text-amber-700">Perangkat</span>
                </p>
              </div>
            </div>
          </div>

          {/* FILTER BAR: PERAN, TINGKAT, & PERANGKAT */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Cari nama, kelas, gawai..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="semua">Semua Peran (Murid &amp; Guru)</option>
                <option value="murid">Hanya Akun Murid</option>
                <option value="guru">Hanya Akun Guru</option>
              </select>
            </div>
            <div>
              <select
                value={activeTingkat}
                onChange={(e) => {
                  const val = e.target.value as "semua" | "SDLB" | "SMPLB" | "SMALB";
                  setActiveTingkat(val);
                  if (val === "semua") setActiveKelasNumber("semua");
                }}
                className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="semua">Semua Tingkat SLB</option>
                <option value="SDLB">Tingkat SDLB</option>
                <option value="SMPLB">Tingkat SMPLB</option>
                <option value="SMALB">Tingkat SMALB</option>
              </select>
            </div>
            <div>
              <select
                value={filterDevice}
                onChange={(e) => setFilterDevice(e.target.value)}
                className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="semua">Semua Perangkat</option>
                <option value="hp">Hanya HP / Smartphone</option>
                <option value="laptop">Hanya Laptop / Komputer</option>
                <option value="tablet">Hanya Tablet / iPad</option>
              </select>
            </div>
          </div>

          {/* SESSIONS TABLE */}
          {filteredSessions.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                Belum ada pengguna yang masuk ke aplikasi.
              </p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                Setiap pengguna yang login menggunakan akun Murid atau Guru akan otomatis tercatat secara real-time di sini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase font-black tracking-wider text-[11px]">
                    <th className="py-3 px-4">Nama Pengguna</th>
                    <th className="py-3 px-4">Peran</th>
                    <th className="py-3 px-4">Tingkat / Kelas</th>
                    <th className="py-3 px-4">Perangkat &amp; Gawai</th>
                    <th className="py-3 px-4">Waktu Akses</th>
                    <th className="py-3 px-4 text-center">Status Sesi</th>
                    <th className="py-3 px-4 text-center">Total Latihan Murid</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {filteredSessions.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-full text-white flex items-center justify-center font-black text-xs shadow-xs ${
                            item.role === "guru"
                              ? "bg-gradient-to-br from-amber-500 to-orange-600"
                              : "bg-gradient-to-br from-blue-500 to-indigo-600"
                          }`}
                        >
                          {item.nama.charAt(0)}
                        </div>
                        <div>
                          <p className="font-extrabold text-sm">{item.nama}</p>
                          <p className="text-[10px] text-slate-500">ID: {item.id.slice(-6)}</p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {item.role === "guru" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                            <GraduationCap className="w-3 h-3 text-amber-700" />
                            Guru / Pendidik
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-300">
                            <Smile className="w-3 h-3 text-blue-700" />
                            Murid Tunarungu
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-blue-950">
                        {item.kelas || (item.role === "guru" ? "Pendidik SLB" : "Kelas SDLB")}
                      </td>

                      {/* PERANGKAT & GAWAI */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                              item.tipePerangkat === "laptop"
                                ? "bg-indigo-100 text-indigo-700 border border-indigo-200"
                                : item.tipePerangkat === "tablet"
                                ? "bg-purple-100 text-purple-700 border border-purple-200"
                                : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                            }`}
                            title={`Akses melalui ${item.perangkat || "HP / Komputer"}`}
                          >
                            {item.tipePerangkat === "laptop" ? (
                              <Laptop className="w-4 h-4" />
                            ) : item.tipePerangkat === "tablet" ? (
                              <Tablet className="w-4 h-4" />
                            ) : (
                              <Smartphone className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-xs text-slate-900 leading-tight">
                              {item.perangkat || (item.tipePerangkat === "laptop" ? "Laptop / Komputer" : "HP Android / iPhone")}
                            </p>
                            <p className="text-[10px] text-slate-500 font-semibold truncate mt-0.5">
                              {item.browser || "Browser"} • {item.resolusiLayar || item.os || "Layar"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* WAKTU AKSES */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="font-bold text-xs text-slate-800">
                          {new Date(item.loginAt).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })} WIB
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium">
                          {new Date(item.loginAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      </td>

                      {/* STATUS SESI */}
                      <td className="py-3.5 px-4 text-center">
                        {item.isOnline ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            Online Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                            Offline
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {item.role === "murid" ? (
                          <span className="px-2.5 py-0.5 bg-blue-50 text-blue-800 font-extrabold text-xs rounded-lg border border-blue-200">
                            {item.totalExercises || 0} Latihan
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            (Akun Guru)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.role === "murid" && (
                            <button
                              onClick={() => {
                                setSelectedStudentForDetail(item.nama);
                                setActiveTab("perkembangan");
                              }}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-lg font-bold text-xs transition-colors cursor-pointer"
                              title="Lihat Rapor Perkembangan Murid"
                            >
                              Rapor
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteSingleSession(item.id, item.nama)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus baris log masuk ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: NILAI HASIL LATIHAN MURID (HANYA DARI AKUN MURID)                 */}
      {/* ========================================================================= */}
      {activeTab === "nilai_latihan" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              Nilai &amp; Hasil Evaluasi Artikulasi Murid
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Hanya mencatat hasil latihan dari murid tunarungu saat berlatih pengucapan suku kata dan kosa kata.
            </p>
          </div>

          {/* EMPTY REAL-TIME STATUS */}
          {filteredRecords.length === 0 ? (
            <div className="text-center py-12 px-4 bg-gradient-to-b from-blue-50/60 to-slate-50 rounded-2xl border-2 border-dashed border-blue-200 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto shadow-inner">
                <Activity className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-sm font-black text-slate-900">
                Sistem Pemantauan Nilai Real-Time Aktif
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Belum ada murid yang menyelesaikan latihan bicara. Saat murid menyelesaikan pengucapan suku kata (seperti <strong>PA, PI, PU, BA</strong>) atau kosa kata pada modul artikulasi, rekaman suara, skor kecerdasan buatan, dan detail bibir akan langsung masuk di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRecords.map((rec) => {
                const isHigh = rec.skor >= 90;
                const isMid = rec.skor >= 75 && rec.skor < 90;

                return (
                  <div
                    key={rec.id}
                    className="p-4 rounded-2xl border transition-all hover:shadow-xs bg-white border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-slate-900">
                          {rec.studentName}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-900 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                          {rec.studentClass}
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1 ml-auto md:ml-0">
                          <Clock className="w-3 h-3" />
                          {new Date(rec.timestamp).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })} WIB
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 bg-yellow-100 text-yellow-950 font-black text-xs rounded-lg border border-yellow-300">
                          Target: {rec.targetWord}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          • {rec.kategori}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed">
                        <strong className="text-slate-800">Evaluasi AI: </strong>
                        {rec.catatanDetail}
                      </p>
                    </div>

                    {/* SCORE BADGE */}
                    <div className="flex md:flex-col items-center justify-between md:items-end gap-2 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                      <div
                        className={`px-3 py-1.5 rounded-xl font-black text-sm flex items-center gap-1.5 ${
                          isHigh
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                            : isMid
                            ? "bg-blue-100 text-blue-800 border border-blue-300"
                            : "bg-amber-100 text-amber-800 border border-amber-300"
                        }`}
                      >
                        <Award className="w-4 h-4" />
                        <span>Skor {rec.skor}%</span>
                      </div>

                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: rec.bintang || 3 }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>

                      <span className="text-[11px] font-bold text-slate-600">
                        {rec.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: KOSA KATA & SUKU KATA YANG DIPELAJARI (DATA NYATA)                 */}
      {/* ========================================================================= */}
      {activeTab === "kosa_kata" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              Suku Kata &amp; Kosa Kata yang Dipelajari Murid
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Rekapitulasi riil kata yang telah dipraktikkan oleh murid-murid di kelas.
            </p>
          </div>

          {syllableMastery.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                Belum ada data kosa kata yang dipelajari murid.
              </p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Saat murid membuka modul latihan suku kata atau mendeteksi benda sekitar, riwayat kosa kata akan terakumulasi di sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {syllableMastery.map((item) => (
                <div
                  key={item.word}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col justify-between hover:border-blue-400 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xl font-black text-blue-950">{item.word}</span>
                    <span className="text-xs font-black px-2 py-0.5 bg-blue-100 text-blue-900 rounded-md">
                      {item.avgScore}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    <p>Total Latihan: <strong className="text-slate-900">{item.count}x</strong></p>
                    <p className="text-[11px] text-emerald-700 font-bold mt-1">
                      {item.avgScore >= 85 ? "✓ Dikuasai dengan Baik" : "Dalam Pemantauan"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: PERKEMBANGAN MURID & CATATAN GURU                                 */}
      {/* ========================================================================= */}
      {activeTab === "perkembangan" && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                Perkembangan Individu Murid &amp; Evaluasi Guru
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Pilih profil murid untuk meninjau riwayat latihan serta memberikan apresiasi dan saran bimbingan terapi wicara.
              </p>
            </div>

            {/* STUDENT PICKER */}
            {studentSessions.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-700">Murid:</label>
                <select
                  value={selectedStudentForDetail}
                  onChange={(e) => setSelectedStudentForDetail(e.target.value)}
                  className="py-1.5 px-3 bg-blue-50 border-2 border-blue-300 rounded-xl text-xs font-black text-blue-950 focus:outline-none"
                >
                  {studentSessions.map((s) => (
                    <option key={s.id} value={s.nama}>
                      {s.nama} ({s.kelas})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {studentSessions.length === 0 ? (
            <div className="text-center py-12 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">
                Belum ada murid yang login ke sistem.
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Silakan arahkan murid untuk masuk menggunakan akun murid di halaman awal.
              </p>
            </div>
          ) : selectedStudentDetail ? (
            <div className="space-y-4">
              {/* STUDENT PROFILE CARD */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black text-lg flex items-center justify-center shadow-xs">
                    {selectedStudentForDetail.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-black text-base text-slate-900">{selectedStudentForDetail}</h3>
                    <p className="text-xs text-blue-800 font-bold">
                      {selectedStudentDetail.session?.kelas || "Murid SLB"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-white px-3.5 py-2 rounded-xl border border-blue-200 text-xs">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Rata-Rata Latihan</p>
                    <p className="text-base font-black text-emerald-600">
                      {selectedStudentDetail.avgScore > 0 ? `${selectedStudentDetail.avgScore}%` : "—"}
                    </p>
                  </div>
                  <div className="border-l border-slate-200 pl-3">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Total Latihan</p>
                    <p className="text-base font-black text-blue-900">
                      {selectedStudentDetail.records.length} Sesi
                    </p>
                  </div>
                </div>
              </div>

              {/* WORDS PRACTICED */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Kosa Kata yang Telah Dilatih oleh {selectedStudentForDetail}:
                </h4>
                {selectedStudentDetail.wordsStudied.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">
                    Murid ini belum menyelesaikan latihan artikulasi.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {selectedStudentDetail.wordsStudied.map((w) => (
                      <span
                        key={w}
                        className="px-2.5 py-1 bg-white border border-slate-200 text-blue-950 font-black text-xs rounded-xl shadow-2xs flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {w}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* TEACHER NOTE & STAR FORM */}
              <div className="p-4 bg-amber-50/70 border-2 border-amber-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs sm:text-sm font-black text-amber-950 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-600" />
                    Beri Catatan Bimbingan &amp; Apresiasi untuk {selectedStudentForDetail}
                  </h4>
                </div>

                {noteSuccessNotice && (
                  <div className="p-2.5 bg-emerald-100 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{noteSuccessNotice}</span>
                  </div>
                )}

                <form onSubmit={handleSaveNote} className="space-y-3">
                  <textarea
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    required
                    rows={2}
                    placeholder={`Tuliskan saran perbaikan bentuk bibir atau kalimat penyemangat untuk ${selectedStudentForDetail}...`}
                    className="w-full p-3 bg-white border border-amber-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-900">Bintang Apresiasi:</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setNewNoteStar(star)}
                            className="p-1 rounded-md hover:bg-amber-100 cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= newNoteStar
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-slate-300"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSendingNote}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Simpan Catatan Guru</span>
                    </button>
                  </div>
                </form>

                {/* NOTES HISTORY */}
                {selectedStudentDetail.notes.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-2">
                    <p className="text-[11px] font-bold text-amber-900 uppercase">
                      Catatan Evaluasi Guru Tersimpan:
                    </p>
                    {selectedStudentDetail.notes.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 bg-white border border-amber-200 rounded-xl text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-blue-950">{n.teacherName}</span>
                          <div className="flex items-center gap-1 text-amber-400">
                            {Array.from({ length: n.bintangApresiasi || 3 }).map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-amber-400" />
                            ))}
                          </div>
                        </div>
                        <p className="text-slate-700 leading-relaxed font-medium">{n.catatan}</p>
                        <p className="text-[10px] text-slate-400 text-right">
                          {new Date(n.timestamp).toLocaleDateString("id-ID")} •{" "}
                          {new Date(n.timestamp).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })} WIB
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* DANGER ACTION: CLEAR DATA */}
          <div className="flex justify-end pt-3">
            <button
              onClick={handleResetData}
              className="text-xs font-bold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
            >
              Kosongkan Data Riwayat Latihan
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: SERTIFIKAT KELULUSAN & KOMPETENSI (DOWNLOAD OLEH GURU)             */}
      {/* ========================================================================= */}
      {activeTab === "sertifikat" && (
        <div className="space-y-5">
          {/* BANNER PENERBITAN SERTIFIKAT */}
          <div className="bg-gradient-to-r from-amber-900 via-yellow-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-lg border border-amber-500/40 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-48 h-48 bg-yellow-500/10 rounded-full blur-2xl pointer-events-none"></div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-400 text-slate-950 font-black text-xs rounded-full shadow-xs">
                  <Award className="w-4 h-4" />
                  <span>Sertifikasi Resmi SLB • Khusus Diunduh oleh Guru</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  Penerbitan &amp; Unduhan Sertifikat Kompetensi Belajar
                </h2>
                <p className="text-xs sm:text-sm text-amber-200/90 leading-relaxed max-w-3xl">
                  Murid yang telah menyelesaikan latihan hingga <strong>Kosa Kata Video</strong> minimal <strong>3 kali per tema latihan</strong> berhak menerima sertifikat resmi. Kategori ketuntasan disesuaikan secara dinamis dengan capaian anak ketika berlatih. Jika anak terus berlatih dan nilainya meningkat, sertifikat otomatis <strong>naik level kemampuan</strong>!
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3.5 py-2 bg-amber-500/20 border border-amber-400/40 rounded-2xl text-xs font-black text-amber-300 flex items-center gap-2 shadow-xs">
                  <Medal className="w-4 h-4 text-yellow-300" />
                  <span>{eligibleCount} Murid Siap Cetak</span>
                </span>
              </div>
            </div>

            {/* 4 SUMMARY STAT CARDS KETUNTASAN */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-amber-200">Total Murid Terdaftar</p>
                <p className="text-2xl font-black text-white">{studentSessions.length}</p>
                <p className="text-[10px] text-amber-300/80 mt-0.5">Akun Murid Aktif</p>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-emerald-200">Level Mahir (Gold 🥇)</p>
                <p className="text-2xl font-black text-emerald-300">
                  {studentEligibilityList.filter((s) => s.currentMasteryLevel === "Mahir").length}
                </p>
                <p className="text-[10px] text-emerald-200/80 mt-0.5">Nilai Rata-rata ≥ 85%</p>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-slate-200">Level Cakap (Silver 🥈)</p>
                <p className="text-2xl font-black text-slate-200">
                  {studentEligibilityList.filter((s) => s.currentMasteryLevel === "Cakap").length}
                </p>
                <p className="text-[10px] text-slate-300/80 mt-0.5">Nilai Rata-rata 75% - 84%</p>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3">
                <p className="text-[11px] font-bold text-amber-200">Level Berkembang (Bronze 🥉)</p>
                <p className="text-2xl font-black text-amber-300">
                  {studentEligibilityList.filter((s) => s.currentMasteryLevel === "Berkembang").length}
                </p>
                <p className="text-[10px] text-amber-200/80 mt-0.5">Sedang Berproses</p>
              </div>
            </div>
          </div>

          {/* ACTION SUCCESS NOTICE */}
          {actionSuccessNotice && (
            <div className="p-3.5 bg-emerald-50 border-2 border-emerald-300 rounded-2xl text-xs font-black text-emerald-900 flex items-center gap-2 animate-bounce">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{actionSuccessNotice}</span>
            </div>
          )}

          {/* PENGATURAN TANDA TANGAN DIGITAL PENGESAHAN SERTIFIKAT */}
          <div className="bg-white rounded-3xl border-2 border-amber-300/80 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center font-black shrink-0">
                  <PenTool className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Pengaturan Tanda Tangan Digital Pengesahan Sertifikat
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Unggah tanda tangan Guru Pengampu untuk dicantumkan pada sertifikat. Tanda tangan Pengembang Sistem AMI IMUT telah dipatenkan secara resmi.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowTeacherSignModal(true)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>{teacherSignature ? "Ganti TTD Guru Pengampu" : "+ Upload / Gambar TTD Guru Pengampu"}</span>
                </button>
              </div>
            </div>

            {/* STATUS PREVIEW KEDUA TANDA TANGAN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-amber-100 text-xs">
              <div className="p-3 bg-amber-50/50 rounded-2xl border border-amber-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Tanda Tangan Guru Pengampu</p>
                  <p className="font-black text-slate-900 text-xs mt-0.5">{currentUser.nama || "Trihatmodjo, S.Pd"}</p>
                  <p className="text-[10px] text-slate-500">Pendidik Resmi SLB • Sebelah Kiri</p>
                </div>
                <div className="h-12 w-28 bg-white rounded-xl border border-amber-200 flex items-center justify-center p-1 overflow-hidden">
                  {teacherSignature ? (
                    <img src={teacherSignature} alt="TTD Guru" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-[10px] text-blue-600 font-bold italic">Belum Diunggah</span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] text-slate-500 font-bold uppercase">Tanda Tangan Pengembang Sistem</p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      · <Lock className="w-2.5 h-2.5" /> Dipatenkan
                    </span>
                  </div>
                  <p className="font-black text-slate-900 text-xs mt-0.5">Mohammad Trihatmodjo</p>
                  <p className="text-[10px] text-slate-500">Pengembang Sistem AMI IMUT • Sebelah Kanan</p>
                </div>
                <div className="h-12 w-28 bg-white rounded-xl border border-slate-200 flex items-center justify-center p-1 overflow-hidden">
                  <img src={OFFICIAL_DEVELOPER_SIGNATURE} alt="TTD Pengembang Resmi" className="max-h-full max-w-full object-contain" />
                </div>
              </div>
            </div>
          </div>

          {/* SEARCH BAR */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari murid untuk cetak sertifikat..."
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>Format output: Cetak PDF (A4 Landscape) &amp; Download Gambar PNG HD</span>
            </div>
          </div>

          {/* STUDENT CERTIFICATE CARDS LIST */}
          <div className="space-y-4">
            {studentSessions.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
                <Users className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-base font-black text-slate-800">
                  Belum Ada Murid yang Masuk Aplikasi
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Arahkan murid untuk login di halaman awal menggunakan akun murid agar tercatat di sistem pemantauan dan sertifikasi ini.
                </p>
              </div>
            ) : (
              studentEligibilityList
                .filter((s) => {
                  if (!searchStudent) return true;
                  return (
                    s.studentName.toLowerCase().includes(searchStudent.toLowerCase()) ||
                    s.studentClass.toLowerCase().includes(searchStudent.toLowerCase())
                  );
                })
                .map((student) => {
                  const hasExistingCert = !!student.existingCertificate;
                  const cert = student.existingCertificate;

                  return (
                    <div
                      key={student.studentName}
                      className={`bg-white rounded-3xl border-2 transition-all p-5 shadow-xs space-y-4 ${
                        student.isEligible
                          ? "border-amber-300/80 hover:border-amber-400"
                          : "border-slate-200 opacity-95"
                      }`}
                    >
                      {/* CARD TOP ROW */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-xs ${
                              student.isEligible
                                ? "bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {student.studentName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-black text-slate-900">
                                {student.studentName}
                              </h3>
                              {student.isEligible ? (
                                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-black rounded-full border border-emerald-300 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Syarat Terpenuhi</span>
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 text-[11px] font-bold rounded-full border border-amber-300">
                                  Sedang Berproses (Minimal 3x Tema)
                                </span>
                              )}

                              {student.canUpgrade && (
                                <span className="px-2.5 py-0.5 bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 text-[10px] font-black rounded-full shadow-xs animate-pulse flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 text-slate-950" />
                                  <span>Level Baru Siap Terbit!</span>
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-blue-900 font-bold mt-0.5">
                              {student.studentClass} • Total Latihan: {student.totalPracticeCount} Kali
                            </p>
                          </div>
                        </div>

                        {/* RIGHT ACTION BUTTONS */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {student.isEligible ? (
                            <button
                              onClick={() => handleOpenCertificateFor(student)}
                              disabled={isIssuingCert}
                              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer hover:scale-[1.02]"
                            >
                              <Award className="w-4 h-4" />
                              <span>
                                {hasExistingCert
                                  ? student.canUpgrade
                                    ? "Perbarui & Unduh Sertifikat (Level Naik)"
                                    : "Lihat & Download Sertifikat"
                                  : "Terbitkan & Unduh Sertifikat"}
                              </span>
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                handleSeedDemoPractice(student.studentName, student.studentClass)
                              }
                              className="px-3.5 py-2 bg-slate-100 hover:bg-amber-100 border border-slate-300 text-slate-700 hover:text-amber-900 font-black text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                              title="Tambahkan 4 latihan video contoh agar murid ini langsung memenuhi syarat sertifikat untuk diuji coba"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                              <span>Simulasi Latihan Video (Demo Test)</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* LEVEL KETUNTASAN & SCORE BAR */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs">
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">
                            Kategori Ketuntasan Saat Ini
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-black text-xs border ${
                                student.currentMasteryLevel === "Mahir"
                                  ? "bg-amber-100 text-amber-900 border-amber-300"
                                  : student.currentMasteryLevel === "Cakap"
                                  ? "bg-slate-200 text-slate-900 border-slate-400"
                                  : "bg-orange-100 text-orange-900 border-orange-300"
                              }`}
                            >
                              {student.currentMasteryLevel === "Mahir" && "🥇 Mahir (Sangat Kompeten)"}
                              {student.currentMasteryLevel === "Cakap" && "🥈 Cakap (Kompeten)"}
                              {student.currentMasteryLevel === "Berkembang" && "🥉 Berkembang"}
                            </span>
                            <span className="font-extrabold text-slate-700">
                              (Rata-rata: {student.overallAvgScore}%)
                            </span>
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">
                            Status Latihan Kosa Kata Video
                          </p>
                          <p className="font-black mt-0.5 flex items-center gap-1.5 text-slate-800">
                            {student.hasVideoVocabularyPractice ? (
                              <span className="text-emerald-700 flex items-center gap-1">
                                <Check className="w-4 h-4 text-emerald-600" />
                                <span>Sudah Melakukan Latihan Video SIBI</span>
                              </span>
                            ) : (
                              <span className="text-rose-700">
                                ✕ Belum Latihan Video (Wajib per Syarat)
                              </span>
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">
                            Status Terbit di Akun Guru
                          </p>
                          <p className="font-bold text-slate-800 mt-0.5">
                            {cert ? (
                              <span className="text-blue-900 font-black">
                                Nomor: {cert.nomorSertifikat} (Terbit:{" "}
                                {new Date(cert.tanggalTerbit).toLocaleDateString("id-ID")})
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">
                                Belum diterbitkan guru
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* UPGRADE NOTIFICATION MESSAGE */}
                      {student.upgradeMessage && (
                        <div className="p-3 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-300 rounded-2xl text-xs font-bold text-amber-900 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>{student.upgradeMessage}</span>
                        </div>
                      )}

                      {/* CHECKLIST TEMA LATIHAN (MINIMAL 3x PER TEMA) */}
                      <div className="space-y-2">
                        <p className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center justify-between">
                          <span>Capaian Latihan Per Tema (Target: Minimal 3 Kali):</span>
                          <span className="text-[11px] font-bold text-slate-500 lowercase">
                            {student.themes.filter((t) => t.isCompleted).length} dari{" "}
                            {student.themes.length} tema tuntas
                          </span>
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {student.themes.map((theme) => {
                            const isDone = theme.practiceCount >= 3;
                            return (
                              <div
                                key={theme.themeId}
                                className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                                  isDone
                                    ? "bg-emerald-50/70 border-emerald-300 text-emerald-950 font-bold"
                                    : "bg-slate-50 border-slate-200 text-slate-600"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-base">{theme.icon}</span>
                                  <div>
                                    <p className="font-black leading-tight">{theme.themeName}</p>
                                    <p className="text-[10px] text-slate-500">
                                      {theme.practiceCount} / 3 Latihan Selesai
                                      {theme.practiceCount > 0 && ` • Nilai: ${theme.avgScore}%`}
                                    </p>
                                  </div>
                                </div>

                                <div>
                                  {isDone ? (
                                    <span className="px-2 py-0.5 bg-emerald-600 text-white font-black text-[10px] rounded-lg shadow-2xs">
                                      TUNTAS ✓
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-slate-400">
                                      {theme.practiceCount}/3
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* MODAL: OFFICIAL CERTIFICATE VIEWER & DOWNLOADER */}
      {selectedCertForModal && (
        <StudentCertificateModal
          certificate={selectedCertForModal}
          isOpen={true}
          onClose={() => setSelectedCertForModal(null)}
          onUpdateCertificate={(updated) => {
            setCertificates((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            );
            setSelectedCertForModal(updated);
          }}
        />
      )}

      {/* MODAL: PEMBERSIHAN & HAPUS LOG SISTEM */}
      <ClearLogsModal
        isOpen={isClearLogsModalOpen}
        onClose={() => setIsClearLogsModalOpen(false)}
        currentTingkatScope={activeTingkat}
        currentKelasScope={activeKelasNumber}
        onLogsCleared={handleLogsCleared}
      />

      {/* MODAL: TANDA TANGAN GURU PEMBIMBING */}
      <SignaturePadModal
        isOpen={showTeacherSignModal}
        onClose={() => setShowTeacherSignModal(false)}
        target="guru"
        title="Tanda Tangan Digital Guru Pengampu"
        currentSignatureUrl={teacherSignature}
        onSaveSignature={handleSaveTeacherSignature}
      />

      {/* MODAL: PENGATURAN CLOUD STORAGE & DATABASE ONLINE */}
      <CloudStorageConfigModal
        isOpen={isCloudConfigModalOpen}
        onClose={() => setIsCloudConfigModalOpen(false)}
      />
    </div>
  );
};

