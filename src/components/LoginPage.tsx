import React, { useState } from "react";
import {
  GraduationCap,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Smile,
  HelpCircle,
  X,
  BookOpen,
  CheckCircle2,
} from "lucide-react";
import { UserRole, UserSession } from "../types";
import { loginUser } from "../utils/auth";
import { playPopSound, triggerHaptic } from "../utils/audioUtils";
import loginBg from "../assets/images/login_page_bg_1792376653988.jpg";

interface LoginPageProps {
  onLoginSuccess: (user: UserSession) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [role, setRole] = useState<UserRole>("murid");
  // Kolom nama dikosongkan agar murid/guru menuliskan sendiri namanya
  const [name, setName] = useState<string>("");

  // Tingkat SLB: "SDLB" | "SMPLB" | "SMALB"
  const [tingkat, setTingkat] = useState<"SDLB" | "SMPLB" | "SMALB">("SDLB");
  const [kelasNumber, setKelasNumber] = useState<string>("3");
  const [schoolName, setSchoolName] = useState<string>("");

  // Kategori Guru / Terapis Spesifik per Jenjang & Kelas
  const [teacherTingkat, setTeacherTingkat] = useState<"SDLB" | "SMPLB" | "SMALB" | "TERAPIS">("SDLB");
  const [teacherKelas, setTeacherKelas] = useState<string>("1");
  const [teacherInstitution, setTeacherInstitution] = useState<string>("");

  // Kata Sandi (tersembunyi, validasi 2233)
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Modal Informasi / Petunjuk Penggunaan
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false);

  // Hitung label kelas lengkap
  const computeClassLabel = () => {
    if (role === "guru") {
      let label = "";
      if (teacherTingkat === "TERAPIS") {
        label = "Terapis Wicara SLB";
      } else {
        if (teacherKelas === "semua") {
          label = `Guru ${teacherTingkat}`;
        } else {
          label = `Guru Kelas ${teacherKelas} ${teacherTingkat}`;
        }
      }
      return teacherInstitution.trim()
        ? `${label} (${teacherInstitution.trim()})`
        : label;
    }
    const base = `Kelas ${kelasNumber} ${tingkat}`;
    return schoolName.trim() ? `${base} - ${schoolName.trim()}` : base;
  };

  // Pilih role (nama tetap kosong agar diisi sendiri)
  const handleSelectRole = (newRole: UserRole) => {
    triggerHaptic(20);
    playPopSound();
    setRole(newRole);
    setErrorMessage("");
    setPassword("");
  };

  const handleTingkatChange = (newTingkat: "SDLB" | "SMPLB" | "SMALB") => {
    triggerHaptic(15);
    setTingkat(newTingkat);
    if (newTingkat === "SDLB") setKelasNumber("3");
    if (newTingkat === "SMPLB") setKelasNumber("7");
    if (newTingkat === "SMALB") setKelasNumber("10");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!name.trim()) {
      triggerHaptic(30);
      setErrorMessage("Silakan tuliskan nama Anda terlebih dahulu sebelum masuk.");
      return;
    }

    if (!password) {
      triggerHaptic(30);
      setErrorMessage("Silakan masukkan kata sandi akses terlebih dahulu.");
      return;
    }

    if (password.trim() !== "2233") {
      triggerHaptic(50);
      setErrorMessage("Kata sandi yang Anda masukkan salah. Silakan periksa Petunjuk Penggunaan.");
      return;
    }

    setIsSubmitting(true);
    triggerHaptic(35);
    playPopSound();

    const finalClassLabel = computeClassLabel();

    try {
      const res = await loginUser(role, name.trim(), finalClassLabel, password);
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setErrorMessage(res.message || "Gagal masuk. Silakan coba lagi.");
      }
    } catch {
      setErrorMessage("Terjadi kendala jaringan saat autentikasi. Silakan ulangi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between text-slate-900 font-['Fredoka','Quicksand','Nunito',sans-serif] selection:bg-yellow-300 relative bg-cover bg-bottom sm:bg-center bg-no-repeat bg-fixed"
      style={{
        backgroundImage: `url(${loginBg})`,
      }}
    >
      {/* SOFT ELEGANT BACKDROP OVERLAY FOR HIGH READABILITY & PREMIUM FEEL */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-white/10 to-emerald-950/30 backdrop-blur-[1px] pointer-events-none"></div>

      {/* HEADER ATAS DENGAN JUDUL RESMI APLIKASI */}
      <header className="w-full bg-white/90 backdrop-blur-md border-b border-white/60 shadow-xs px-3 sm:px-6 py-2 sm:py-3 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2.5 sm:gap-3 text-left">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img
              src="/ami_imut_logo.png"
              alt="Logo AMI IMUT"
              className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl object-cover shadow-xs border border-amber-300 flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm md:text-base font-extrabold text-blue-950 tracking-tight leading-snug drop-shadow-2xs truncate sm:whitespace-normal">
                <span className="sm:hidden">AMI IMUT V2.0 · Inklusif SLB</span>
                <span className="hidden sm:inline">
                  AMI IMUT &quot; APLIKASI MULTIMEDIA INKLUSIF MURID&nbsp;&nbsp;TUNARUNGU Version 2.0
                </span>
              </h1>
              <p className="text-[10px] sm:text-[11px] font-bold text-blue-700 mt-0.5 truncate">
                Pendidikan Khusus SLB: SDLB • SMPLB • SMALB
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* KARTU LOGIN UTAMA - PREMIUM FROSTED GLASS & SANGAT RAPI */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-4 py-4 sm:py-10 relative z-10">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl shadow-blue-950/20 border-2 border-white/90 ring-1 ring-slate-900/10 overflow-hidden transition-all">
          
          {/* HEADER KARTU: STRICTLY "AMI IMUT" DENGAN LOGO */}
          <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-4 sm:p-6 text-center relative">
            <div className="flex flex-col items-center justify-center">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl p-1 bg-white/20 backdrop-blur-md shadow-md border-2 border-yellow-300/80 mb-2 sm:mb-3">
                <img
                  src="/ami_imut_logo.png"
                  alt="Logo Resmi AMI IMUT"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>

              <h2 className="text-xl sm:text-3xl font-black tracking-tight text-white drop-shadow-xs">
                AMI IMUT
              </h2>
              <p className="text-[11px] sm:text-xs text-blue-100 font-semibold mt-0.5 sm:mt-1">
                Aplikasi Media Inklusif Murid Tunarungu
              </p>
            </div>

            {/* TAB PILIHAN ROLE: MURID ATAU GURU */}
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-3.5 sm:mt-5 p-1 sm:p-1.5 bg-blue-950/60 rounded-2xl border border-white/20">
              <button
                type="button"
                onClick={() => handleSelectRole("murid")}
                className={`py-2 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  role === "murid"
                    ? "bg-yellow-400 text-slate-950 shadow-sm font-black"
                    : "text-blue-100 hover:text-white hover:bg-white/10"
                }`}
              >
                <Smile className="w-4 h-4" />
                <span>Akun Murid</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole("guru")}
                className={`py-2 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  role === "guru"
                    ? "bg-white text-blue-950 shadow-sm font-black"
                    : "text-blue-100 hover:text-white hover:bg-white/10"
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Akun Guru</span>
              </button>
            </div>
          </div>

          {/* FORM LOGIN */}
          <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
            
            {/* ALERT ERROR JIKA ADA */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs sm:text-sm font-bold animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* KOLOM NAMA (KOSONG AGAR DITULIS SENDIRI) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {role === "guru" ? "Nama Guru / Terapis" : "Nama Murid"}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder={
                      role === "guru"
                        ? "Tuliskan nama Anda..."
                        : "Tuliskan nama Anda..."
                    }
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50/90 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* TINGKAT DAN KELAS UNTUK MURID */}
              {role === "murid" ? (
                <div className="space-y-2 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Tingkat &amp; Kelas
                  </label>

                  {/* Tombol Pilihan Tingkat: SDLB, SMPLB, SMALB */}
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/80 rounded-lg text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => handleTingkatChange("SDLB")}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        tingkat === "SDLB"
                          ? "bg-white text-blue-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      SDLB
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTingkatChange("SMPLB")}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        tingkat === "SMPLB"
                          ? "bg-white text-blue-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      SMPLB
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTingkatChange("SMALB")}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        tingkat === "SMALB"
                          ? "bg-white text-blue-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      SMALB
                    </button>
                  </div>

                  {/* Dropdown Kelas & Input Nama Sekolah */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <select
                        value={kelasNumber}
                        onChange={(e) => setKelasNumber(e.target.value)}
                        className="w-full py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {tingkat === "SDLB" && (
                          <>
                            <option value="1">Kelas 1 (SDLB)</option>
                            <option value="2">Kelas 2 (SDLB)</option>
                            <option value="3">Kelas 3 (SDLB)</option>
                            <option value="4">Kelas 4 (SDLB)</option>
                            <option value="5">Kelas 5 (SDLB)</option>
                            <option value="6">Kelas 6 (SDLB)</option>
                          </>
                        )}
                        {tingkat === "SMPLB" && (
                          <>
                            <option value="7">Kelas 7 (SMPLB)</option>
                            <option value="8">Kelas 8 (SMPLB)</option>
                            <option value="9">Kelas 9 (SMPLB)</option>
                          </>
                        )}
                        {tingkat === "SMALB" && (
                          <>
                            <option value="10">Kelas 10 (SMALB)</option>
                            <option value="11">Kelas 11 (SMALB)</option>
                            <option value="12">Kelas 12 (SMALB)</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="Nama Sekolah (Opsional)"
                        className="w-full py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* TINGKAT DAN KELAS YANG DIAMPU OLEH GURU */
                <div className="space-y-2.5 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Jenjang &amp; Kelas yang Diampu
                    </label>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-full">
                      Database Terpisah Mandiri
                    </span>
                  </div>

                  {/* Tombol Pilihan Jenjang Guru */}
                  <div className="grid grid-cols-4 gap-1 p-1 bg-slate-200/80 rounded-lg text-xs font-bold text-center">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(15);
                        setTeacherTingkat("SDLB");
                        setTeacherKelas("1");
                      }}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        teacherTingkat === "SDLB"
                          ? "bg-amber-500 text-slate-950 font-black shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      SDLB
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(15);
                        setTeacherTingkat("SMPLB");
                        setTeacherKelas("7");
                      }}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        teacherTingkat === "SMPLB"
                          ? "bg-blue-600 text-white font-black shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      SMPLB
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(15);
                        setTeacherTingkat("SMALB");
                        setTeacherKelas("10");
                      }}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        teacherTingkat === "SMALB"
                          ? "bg-indigo-600 text-white font-black shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      SMALB
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(15);
                        setTeacherTingkat("TERAPIS");
                        setTeacherKelas("semua");
                      }}
                      className={`py-1.5 rounded-md transition-all cursor-pointer ${
                        teacherTingkat === "TERAPIS"
                          ? "bg-emerald-600 text-white font-black shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Terapis
                    </button>
                  </div>

                  {/* Dropdown Kelas Guru & Input Lembaga */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div>
                      {teacherTingkat === "TERAPIS" ? (
                        <div className="py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800">
                          Ruang Terapi Wicara &amp; Sensori
                        </div>
                      ) : (
                        <select
                          value={teacherKelas}
                          onChange={(e) => setTeacherKelas(e.target.value)}
                          className="w-full py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          {teacherTingkat === "SDLB" && (
                            <>
                              <option value="1">Guru Kelas 1 (SDLB)</option>
                              <option value="2">Guru Kelas 2 (SDLB)</option>
                              <option value="3">Guru Kelas 3 (SDLB)</option>
                              <option value="4">Guru Kelas 4 (SDLB)</option>
                              <option value="5">Guru Kelas 5 (SDLB)</option>
                              <option value="6">Guru Kelas 6 (SDLB)</option>
                              <option value="semua">Semua Kelas SDLB (Wali/Guru Bidang)</option>
                            </>
                          )}
                          {teacherTingkat === "SMPLB" && (
                            <>
                              <option value="7">Guru Kelas 7 (SMPLB)</option>
                              <option value="8">Guru Kelas 8 (SMPLB)</option>
                              <option value="9">Guru Kelas 9 (SMPLB)</option>
                              <option value="semua">Semua Kelas SMPLB</option>
                            </>
                          )}
                          {teacherTingkat === "SMALB" && (
                            <>
                              <option value="10">Guru Kelas 10 (SMALB)</option>
                              <option value="11">Guru Kelas 11 (SMALB)</option>
                              <option value="12">Guru Kelas 12 (SMALB)</option>
                              <option value="semua">Semua Kelas SMALB</option>
                            </>
                          )}
                        </select>
                      )}
                    </div>

                    <div>
                      <input
                        type="text"
                        value={teacherInstitution}
                        onChange={(e) => setTeacherInstitution(e.target.value)}
                        placeholder="Tuliskan Nama Sekolah / SLB"
                        className="w-full py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 leading-tight">
                    *Guru Kelas 1 SDLB hanya akan melihat dan mengelola data murid Kelas 1 SDLB, terpisah dari SMPLB/SMALB agar tidak tercampur.
                  </p>
                </div>
              )}

              {/* KOLOM KATA SANDI (TERSEMBUNYI, DILENGKAPI TOGGLE MATA) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Kata Sandi Akses
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Masukkan kata sandi akses..."
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50/90 border border-slate-300 rounded-xl text-sm font-semibold tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* TOMBOL MASUK */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3.5 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer ${
                  role === "guru"
                    ? "bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white shadow-blue-700/25 active:scale-98"
                    : "bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-yellow-500 text-slate-950 shadow-amber-400/25 active:scale-98"
                } ${isSubmitting ? "opacity-75 cursor-wait" : ""}`}
              >
                <span>
                  {role === "guru" ? "Masuk ke Ruang Guru" : "Masuk ke Ruang Belajar"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* TOMBOL PETUNJUK PENGGUNAAN DI BAWAH TOMBOL MASUK */}
            <div className="pt-2 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  playPopSound();
                  setIsHelpModalOpen(true);
                }}
                className="w-full py-2.5 px-4 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
                title="Baca Petunjuk Cara Penggunaan"
              >
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Petunjuk Penggunaan</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER CREDIT - STRICTLY AS REQUESTED */}
      <footer className="w-full bg-slate-950/90 backdrop-blur-md text-slate-300 py-3.5 px-4 text-center border-t border-slate-800 text-xs font-bold tracking-wide relative z-10">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <span>
            Created and Modified by Mohammad Trihatmodjo, copyright 2026.
          </span>
          <span className="text-[11px] text-blue-300 bg-blue-950 px-2.5 py-0.5 rounded-full border border-blue-800">
            AMI IMUT &quot; Versi 2.0 • SDLB • SMPLB • SMALB
          </span>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* MODAL PETUNJUK CARA PENGGUNAAN APLIKASI                                 */}
      {/* ========================================================================= */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
            {/* Header Modal */}
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-4 sm:p-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-yellow-300" />
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  Petunjuk Cara Menggunakan AMI IMUT
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  setIsHelpModalOpen(false);
                }}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Isi Modal */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
              
              {/* Petunjuk 1: Pengisian Nama dan Kelas */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
                <h4 className="font-bold text-blue-950 text-xs sm:text-sm">
                  1. Cara Mengisi Nama &amp; Tingkat Kelas
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
                  <li>Tuliskan nama Anda pada kolom nama.</li>
                  <li>Pilih tingkat pendidikan (SDLB, SMPLB, atau SMALB) dan kelas yang sesuai.</li>
                  <li>Untuk Bapak/Ibu Guru, pilih tab <em>Akun Guru</em> lalu isi nama dan satuan pendidikan.</li>
                </ul>
              </div>

              {/* Petunjuk 2: Kata Sandi */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <h4 className="font-bold text-amber-950 text-xs sm:text-sm">
                  2. Kata Sandi Akses
                </h4>
                <p className="text-slate-700 text-xs">
                  Kata sandi resmi untuk akun Murid maupun Guru adalah: <strong className="text-amber-900 font-bold bg-amber-200/80 px-1.5 py-0.5 rounded">2233</strong>.
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Ketik 2233 pada kolom kata sandi. Anda dapat menekan ikon mata untuk melihat angka yang dimasukkan.
                </p>
              </div>

              {/* Petunjuk 3: Fitur Utama */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <h4 className="font-bold text-slate-950 text-xs sm:text-sm">
                  3. Penggunaan Fitur Belajar
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="font-bold text-blue-950">Foto &amp; Deteksi Benda</p>
                    <p className="text-[11px] text-slate-600">Arahkan kamera ke benda sekitar untuk mendeteksi nama dan ejaannya.</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="font-bold text-blue-950">Kosa Kata Tematik</p>
                    <p className="text-[11px] text-slate-600">Belajar kosa kata sehari-hari dengan suku kata berwarna.</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="font-bold text-blue-950">Latihan Artikulasi</p>
                    <p className="text-[11px] text-slate-600">Latihan pengucapan suku kata dengan evaluasi otomatis dari AI.</p>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <p className="font-bold text-blue-950">Kamus Isyarat SIBI</p>
                    <p className="text-[11px] text-slate-600">Kamus abjad dan kosa kata bahasa isyarat SIBI.</p>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer Modal */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  playPopSound();
                  setIsHelpModalOpen(false);
                }}
                className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Saya Mengerti</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
