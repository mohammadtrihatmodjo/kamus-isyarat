import { UserSession, UserRole } from "../types";

const SESSION_STORAGE_KEY = "ami_imut_v2_user_session";

// Default demo users
export const DEFAULT_GURU_USER: UserSession = {
  id: "guru-maya",
  nama: "Ibu Guru Maya, S.Pd",
  role: "guru",
  kelas: "Guru & Terapis Wicara SLB",
  loginAt: Date.now(),
  avatarColor: "from-amber-500 to-orange-500",
};

export const DEFAULT_MURID_USER: UserSession = {
  id: "murid-user",
  nama: "Murid Belajar",
  role: "murid",
  kelas: "Kelas 3 SDLB",
  loginAt: Date.now(),
  avatarColor: "from-blue-500 to-indigo-600",
};

export function getCurrentUserSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveUserSession(session: UserSession): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (e) {
    console.warn("Failed to store user session locally:", e);
  }
}

export function clearUserSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (e) {
    console.warn("Failed to remove user session:", e);
  }
}

import { getClientDeviceInfo } from "./deviceUtils";

export async function loginUser(
  role: UserRole,
  name: string,
  kelas: string,
  password: string
): Promise<{ success: boolean; user?: UserSession; message?: string }> {
  // Required password check
  if (password !== "2233") {
    return {
      success: false,
      message: "Kata sandi yang Anda masukkan tidak sesuai. Silakan periksa kembali.",
    };
  }

  const cleanName =
    name.trim() || (role === "guru" ? "Pendidik SLB" : "Murid Belajar");
  const cleanClass =
    kelas.trim() || (role === "guru" ? "Guru / Terapis SLB" : "Kelas 3 SDLB");
  const deviceInfo = getClientDeviceInfo();

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role,
        name: cleanName,
        kelas: cleanClass,
        password,
        deviceInfo,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.user) {
        saveUserSession(data.user);
        return { success: true, user: data.user };
      }
    }
  } catch (err) {
    console.warn("Offline fallback for login:", err);
  }

  // Offline / instant fallback session
  const fallbackUser: UserSession = {
    id: "user-" + Date.now(),
    nama: cleanName,
    role,
    kelas: cleanClass,
    loginAt: Date.now(),
    deviceInfo,
  };
  saveUserSession(fallbackUser);
  return { success: true, user: fallbackUser };
}

// Send periodic heartbeat to keep the session alive and report active status
export async function sendSessionHeartbeat(sessionId?: string): Promise<boolean> {
  const currentSession = getCurrentUserSession();
  const targetId = sessionId || currentSession?.id;
  if (!targetId) return false;

  try {
    const deviceInfo = getClientDeviceInfo();
    const res = await fetch("/api/auth/heartbeat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: targetId,
        nama: currentSession?.nama,
        role: currentSession?.role,
        kelas: currentSession?.kelas,
        deviceInfo,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
