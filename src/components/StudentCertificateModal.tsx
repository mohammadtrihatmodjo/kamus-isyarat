import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Download,
  Printer,
  Award,
  Sparkles,
  CheckCircle2,
  TrendingUp,
  Star,
  ShieldCheck,
  Calendar,
  User,
  School,
  FileText,
  PenTool,
} from "lucide-react";
import { StudentCertificate, KetuntasanLevel } from "../types";
import {
  renderCertificateCanvas,
  downloadCertificateFile,
} from "../utils/certificateUtils";
import { triggerHaptic, playPopSound, playSuccessSound } from "../utils/audioUtils";
import {
  fetchCertificateSignatures,
  saveCertificateSignatures,
  OFFICIAL_DEVELOPER_SIGNATURE,
} from "../utils/studentProgress";
import { SignaturePadModal } from "./SignaturePadModal";

interface StudentCertificateModalProps {
  certificate: StudentCertificate;
  isOpen: boolean;
  onClose: () => void;
  onUpdateCertificate?: (updated: StudentCertificate) => void;
}

export const StudentCertificateModal: React.FC<StudentCertificateModalProps> = ({
  certificate,
  isOpen,
  onClose,
  onUpdateCertificate,
}) => {
  const [isGeneratingPng, setIsGeneratingPng] = useState<boolean>(false);
  const [teacherNameInput, setTeacherNameInput] = useState<string>(
    certificate.guruNama || "Trihatmodjo, S.Pd"
  );
  const [catatanInput, setCatatanInput] = useState<string>(
    certificate.catatanGuru || ""
  );
  const [isEditingSignature, setIsEditingSignature] = useState<boolean>(false);

  // Digital Signatures state (Teacher customizable, Developer patented)
  const [teacherSignature, setTeacherSignature] = useState<string | null>(null);
  const [showTeacherSignModal, setShowTeacherSignModal] = useState<boolean>(false);

  // Load existing signatures on modal open
  useEffect(() => {
    if (isOpen) {
      fetchCertificateSignatures().then((sigs) => {
        if (sigs.teacherSignature) setTeacherSignature(sigs.teacherSignature);
        if (sigs.teacherName && (!certificate.guruNama || certificate.guruNama === "Pendidik Khusus SLB")) {
          setTeacherNameInput(sigs.teacherName);
        }
      });
    }
  }, [isOpen]);

  const handleSaveTeacherSignature = async (sigUrl: string | null) => {
    setTeacherSignature(sigUrl);
    await saveCertificateSignatures({
      teacherSignature: sigUrl,
      teacherName: teacherNameInput,
    });
  };

  const printAreaRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const dateStr = new Date(certificate.tanggalTerbit || Date.now()).toLocaleDateString(
    "id-ID",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  const levelColors: Record<
    KetuntasanLevel,
    {
      border: string;
      bg: string;
      text: string;
      badgeText: string;
      stars: string;
      ribbonBg: string;
    }
  > = {
    Mahir: {
      border: "border-amber-400",
      bg: "bg-gradient-to-r from-amber-50 via-yellow-100 to-amber-50",
      text: "text-amber-950",
      badgeText: "TINGKAT MAHIR / EMAS",
      stars: "⭐⭐⭐",
      ribbonBg: "bg-amber-500",
    },
    Cakap: {
      border: "border-slate-400",
      bg: "bg-gradient-to-r from-slate-50 via-slate-100 to-slate-50",
      text: "text-slate-900",
      badgeText: "TINGKAT CAKAP / PERAK",
      stars: "⭐⭐",
      ribbonBg: "bg-slate-400",
    },
    Berkembang: {
      border: "border-orange-400",
      bg: "bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50",
      text: "text-orange-950",
      badgeText: "TINGKAT BERKEMBANG / PERUNGGU",
      stars: "⭐",
      ribbonBg: "bg-orange-500",
    },
  };

  const currentTheme =
    levelColors[certificate.kategoriKetuntasan] || levelColors.Mahir;

  // Handler for PNG export
  const handleDownloadPng = async () => {
    try {
      setIsGeneratingPng(true);
      triggerHaptic(30);
      playPopSound();

      const certToRender: StudentCertificate = {
        ...certificate,
        guruNama: teacherNameInput.trim() || certificate.guruNama,
        catatanGuru: catatanInput.trim(),
      };

      const dataUrl = await renderCertificateCanvas(certToRender, {
        logoUrl: "/ami_imut_logo.png",
        teacherSignatureUrl: teacherSignature,
        developerSignatureUrl: OFFICIAL_DEVELOPER_SIGNATURE,
      });

      const fileName = `Sertifikat_${certificate.studentName.replace(
        /\s+/g,
        "_"
      )}_${certificate.kategoriKetuntasan}.png`;
      downloadCertificateFile(dataUrl, fileName);

      playSuccessSound();
      if (onUpdateCertificate) {
        onUpdateCertificate(certToRender);
      }
    } catch (e) {
      console.error("Error generating certificate PNG:", e);
      alert("Gagal mengunduh gambar sertifikat: " + (e as any)?.message);
    } finally {
      setIsGeneratingPng(false);
    }
  };

  // Handler for PDF Print
  const handlePrintCertificate = () => {
    triggerHaptic(20);
    playPopSound();
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      {/* PRINT-ONLY CSS RULES: Isolates solely the certificate in landscape A4 without headers or buttons */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #ami-certificate-printable,
          #ami-certificate-printable * {
            visibility: visible !important;
          }
          #ami-certificate-printable {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            padding: 20px !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: A4 landscape;
            margin: 0.8cm;
          }
        }
      `}</style>

      <div className="bg-slate-900 border-2 border-slate-700 rounded-3xl max-w-5xl w-full max-h-[96vh] overflow-y-auto shadow-2xl flex flex-col text-slate-100 my-auto">
        {/* MODAL HEADER: Actions for Teacher */}
        <div className="sticky top-0 z-20 px-4 sm:px-6 py-3.5 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md font-black">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <span>Sertifikat Kelulusan &amp; Kompetensi</span>
                <span className="px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full uppercase">
                  Level: {certificate.kategoriKetuntasan}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Dokumen resmi untuk dicetak / diunduh khusus oleh Guru SLB.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPng}
              disabled={isGeneratingPng}
              className="px-3 sm:px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isGeneratingPng ? "Menyiapkan..." : "Download PNG (HD)"}</span>
            </button>

            <button
              onClick={handlePrintCertificate}
              className="px-3 sm:px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer"
              title="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* NOTIFICATION: Dynamic Level Upgrade Alert */}
        {certificate.statusKenaikan === "Level Naik" && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 bg-gradient-to-r from-emerald-900/80 to-teal-900/80 border border-emerald-500 rounded-2xl flex items-center gap-3 text-xs text-emerald-200">
            <TrendingUp className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="font-black text-emerald-100">
                ✨ Kenaikan Tingkat Kemampuan Terdeteksi!
              </p>
              <p className="text-[11px] text-emerald-300">
                Murid ini terus berlatih dan menunjukkan peningkatan skor hingga mencapai
                kategori <strong>{certificate.kategoriKetuntasan}</strong>. Sertifikat telah diperbarui ke level yang lebih tinggi!
              </p>
            </div>
          </div>
        )}

        {/* TEACHER CUSTOMIZATION BAR */}
        <div className="mx-4 sm:mx-6 mt-3 p-3 bg-slate-800/80 border border-slate-700 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-blue-400" />
            <span className="text-slate-300 font-bold">Guru Penandatangan:</span>
            {isEditingSignature ? (
              <input
                type="text"
                value={teacherNameInput}
                onChange={(e) => setTeacherNameInput(e.target.value)}
                className="px-2 py-1 bg-slate-900 border border-slate-600 rounded-lg text-white font-bold text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            ) : (
              <span className="font-extrabold text-white">{teacherNameInput}</span>
            )}
            <button
              onClick={() => setIsEditingSignature(!isEditingSignature)}
              className="text-[10px] text-blue-400 hover:underline cursor-pointer ml-1"
            >
              {isEditingSignature ? "Selesai" : "Ubah Nama"}
            </button>
          </div>

          {/* SIGNATURE MANAGEMENT SHORTCUTS (KHUSUS GURU PENGAMPU) */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowTeacherSignModal(true)}
              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Unggah foto/scan atau gambar tanda tangan guru pengampu"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>{teacherSignature ? "Ganti TTD Guru" : "+ Upload TTD Guru"}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-slate-400 text-[11px]">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>Tanggal: {dateStr}</span>
            <span>•</span>
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>No: {certificate.nomorSertifikat}</span>
          </div>
        </div>

        {/* THE CERTIFICATE CANVAS / HTML PREVIEW (PRINT TARGET) */}
        <div className="p-3 sm:p-6 flex justify-center overflow-x-auto">
          <div
            id="ami-certificate-printable"
            ref={printAreaRef}
            className="w-full max-w-[860px] aspect-[1.414/1] bg-[#FFFDF9] text-slate-900 rounded-2xl border-8 border-slate-900 p-6 sm:p-8 relative shadow-2xl flex flex-col justify-between overflow-hidden select-none"
            style={{
              fontFamily: "'Times New Roman', Georgia, serif",
              backgroundImage:
                "radial-gradient(#F5EFE0 1px, transparent 1px), radial-gradient(#F5EFE0 1px, #FFFDF9 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            {/* INNER GOLD DOUBLE BORDER */}
            <div className="absolute inset-2 border-2 border-amber-600 pointer-events-none rounded-xl"></div>
            <div className="absolute inset-3 border border-amber-500/70 pointer-events-none rounded-lg"></div>

            {/* CORNER ORNAMENTS */}
            <div className="absolute top-4 left-4 w-10 h-10 border-t-4 border-l-4 border-amber-700 pointer-events-none"></div>
            <div className="absolute top-4 right-4 w-10 h-10 border-t-4 border-r-4 border-amber-700 pointer-events-none"></div>
            <div className="absolute bottom-4 left-4 w-10 h-10 border-b-4 border-l-4 border-amber-700 pointer-events-none"></div>
            <div className="absolute bottom-4 right-4 w-10 h-10 border-b-4 border-r-4 border-amber-700 pointer-events-none"></div>

            {/* WATERMARK BACKGROUND LOGO */}
            <div className="absolute inset-0 flex items-center justify-center opacity-4 pointer-events-none">
              <img
                src="/ami_imut_logo.png"
                alt="Watermark"
                className="w-96 h-96 object-contain"
              />
            </div>

            {/* 1. TOP HEADER & LOGO */}
            <div className="relative text-center space-y-1 z-10">
              <div className="flex items-center justify-center gap-3">
                <img
                  src="/ami_imut_logo.png"
                  alt="Logo AMI IMUT"
                  className="w-12 h-12 object-contain rounded-xl shadow-xs"
                />
                <div className="text-left">
                  <h3 className="text-xs sm:text-sm font-black text-blue-950 uppercase tracking-wider">
                    MEDIA PEMBELAJARAN INTERAKTIF TUNARUNGU (AMI IMUT)
                  </h3>
                  <p className="text-[10px] text-slate-600 italic">
                    Artikulasi, Mimik Wajah, &amp; Isyarat Terpadu • Satuan Pendidikan Khusus (SLB)
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 pt-1">
                <div className="h-[1px] w-24 bg-gradient-to-r from-transparent to-amber-500"></div>
                <span className="text-amber-500 text-xs font-bold">★ ★ ★</span>
                <div className="h-[1px] w-24 bg-gradient-to-l from-transparent to-amber-500"></div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 uppercase pt-0.5">
                SERTIFIKAT KELULUSAN
              </h1>
              <p className="text-xs font-bold text-amber-800 uppercase tracking-widest">
                DAN KETUNTASAN KOMPETENSI BELAJAR
              </p>
              <p className="text-[10px] font-mono text-slate-500">
                Nomor Registrasi: {certificate.nomorSertifikat}
              </p>
            </div>

            {/* 2. RECIPIENT BODY */}
            <div className="relative text-center space-y-2 z-10 my-auto py-2">
              <p className="text-xs text-slate-600 italic">
                Dengan bangga dan apresiasi setinggi-tingginya diberikan kepada:
              </p>

              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-wide uppercase">
                  {certificate.studentName}
                </h2>
                <div className="w-48 h-0.5 bg-amber-600 mx-auto mt-1"></div>
              </div>

              <p className="text-xs font-bold text-blue-900">
                {certificate.studentClass || "Murid Satuan Pendidikan Khusus (SLB)"}
              </p>

              <p className="text-[11px] sm:text-xs text-slate-700 max-w-xl mx-auto leading-relaxed">
                Telah berhasil menyelesaikan rangkaian program pembelajaran mandiri meliputi
                pengenalan bentuk bibir, artikulasi wicara, dan kosa kata video Sistem Isyarat Bahasa Indonesia (SIBI) minimal 3 kali per tema, dengan hasil capaian evaluasi:
              </p>

              {/* 3. MASTERY LEVEL & AVERAGE SCORE (NO ENCLOSING BOX - CLEAN & HARMONIOUS) */}
              <div className="py-1 sm:py-2 space-y-1 max-w-xl mx-auto">
                {/* Thin Ornamental Gold Divider */}
                <div className="flex items-center justify-center gap-2">
                  <div className="h-[1px] w-20 bg-gradient-to-r from-transparent to-amber-600"></div>
                  <span className="text-amber-600 text-xs tracking-widest">★ ★ ★</span>
                  <div className="h-[1px] w-20 bg-gradient-to-l from-transparent to-amber-600"></div>
                </div>

                <div className="text-center space-y-0.5">
                  <p className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-900">
                    KATEGORI KETUNTASAN: {currentTheme.badgeText}
                  </p>
                  <p className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Nilai Rata-Rata Capaian: <span className="text-emerald-700">{certificate.skorRataRata}%</span>
                    <span className="mx-2 text-slate-300">•</span>
                    <span className="text-blue-900">{certificate.totalLatihan} Sesi Latihan Tuntas</span>
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-slate-600 italic">
                    Fokus Pembelajaran: {certificate.temaLatihan || "Kosa Kata Video SIBI & Artikulasi Terpadu"}
                  </p>
                </div>

                <div className="w-32 h-[1px] bg-slate-300/60 mx-auto mt-1"></div>
              </div>

              <p className="text-[10px] text-slate-500 italic">
                Diterbitkan pada tanggal: {dateStr}
              </p>
            </div>

            {/* 4. SIGNATURES & OFFICIAL SEAL */}
            <div className="relative grid grid-cols-3 items-end pt-3 z-10 border-t border-slate-200">
              {/* Left Signature: Guru Pembimbing */}
              <div className="text-center space-y-0.5">
                <p className="text-[10px] text-slate-600 italic">Mengetahui &amp; Mengesahkan,</p>
                <p className="text-[10px] font-bold text-slate-800">
                  Guru Pembimbing / Terapis SLB
                </p>

                {/* Real Signature Render / Uploader Trigger */}
                <div className="h-14 flex items-center justify-center relative group">
                  {teacherSignature ? (
                    <div className="relative flex items-center justify-center h-full">
                      <img
                        src={teacherSignature}
                        alt="Tanda Tangan Guru"
                        className="max-h-12 max-w-[140px] object-contain drop-shadow-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowTeacherSignModal(true)}
                        className="absolute -top-1 -right-3 p-1 bg-white/90 hover:bg-white text-slate-600 hover:text-blue-600 rounded-full shadow-xs opacity-0 group-hover:opacity-100 transition-opacity print:hidden cursor-pointer"
                        title="Ganti Tanda Tangan Guru"
                      >
                        <PenTool className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowTeacherSignModal(true)}
                      className="px-2.5 py-1 text-[10px] font-bold text-blue-700 bg-blue-50/70 hover:bg-blue-100/80 border border-dashed border-blue-400 rounded-lg flex items-center gap-1 transition-all cursor-pointer print:border-none print:bg-transparent"
                    >
                      <PenTool className="w-3 h-3" />
                      <span>+ Unggah TTD Guru</span>
                    </button>
                  )}
                </div>

                <div className="w-32 h-[1px] bg-slate-900 mx-auto"></div>
                <p className="text-xs font-black text-slate-900 uppercase">
                  {teacherNameInput}
                </p>
                <p className="text-[9px] text-slate-500">Pendidik Resmi SLB</p>
              </div>

              {/* Center Seal Badge */}
              <div className="flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 text-white p-1 shadow-md flex items-center justify-center text-center border-2 border-white">
                  <div className="w-full h-full rounded-full border border-dashed border-amber-200 flex flex-col items-center justify-center text-[8px] font-black leading-tight">
                    <span>VERIFIED</span>
                    <span className="text-[10px]">★ AMI ★</span>
                    <span>IMUT 2026</span>
                  </div>
                </div>
                <span className="text-[8px] font-mono text-slate-400 mt-1">
                  OFFICIAL ACCREDITATION
                </span>
              </div>

              {/* Right Signature: System & Developer (Mohammad Trihatmodjo) */}
              <div className="text-center space-y-0.5">
                <p className="text-[10px] text-slate-600 italic">Pengembang &amp; Sistem,</p>
                <p className="text-[10px] font-bold text-slate-800">
                  AMI IMUT Wicara &amp; Isyarat
                </p>

                {/* Developer Digital Signature (Patented & Unmodified) */}
                <div className="h-14 flex items-center justify-center">
                  <img
                    src={OFFICIAL_DEVELOPER_SIGNATURE}
                    alt="Tanda Tangan Mohammad Trihatmodjo"
                    className="max-h-14 max-w-[160px] object-contain"
                  />
                </div>

                <div className="w-32 h-[1px] bg-slate-900 mx-auto"></div>
                <p className="text-xs font-black text-slate-900 uppercase">
                  Mohammad Trihatmodjo
                </p>
                <p className="text-[9px] text-slate-500">
                  Pengembang Sistem AMI IMUT • Copyright 2026
                </p>
              </div>
            </div>

            {/* Bottom Security / Authenticity Watermark Line */}
            <div className="text-center text-[8px] text-slate-400 font-mono pt-1">
              Dokumen ini resmi diterbitkan oleh Portal Guru AMI IMUT • Validitas &amp; Tingkat Kompetensi Terjamin
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 bg-slate-900/95 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            💡 <strong>Petunjuk untuk Guru:</strong> Klik tombol <em>Download PNG (HD)</em> untuk menyimpan sertifikat bergambar kualitas tinggi, atau <em>Cetak / PDF</em> untuk mencetak ke kertas A4.
          </p>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold cursor-pointer transition-all"
          >
            Tutup Pratinjau
          </button>
        </div>
      </div>

      {/* MODAL UNGGAH TANDA TANGAN GURU */}
      <SignaturePadModal
        isOpen={showTeacherSignModal}
        onClose={() => setShowTeacherSignModal(false)}
        target="guru"
        title="Tanda Tangan Digital Guru Pengampu"
        currentSignatureUrl={teacherSignature}
        onSaveSignature={handleSaveTeacherSignature}
      />
    </div>
  );
};
