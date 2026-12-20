import { DeviceInfo } from "../types";

export function getClientDeviceInfo(): DeviceInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      perangkat: "Perangkat Web",
      tipePerangkat: "laptop",
      os: "Web",
      browser: "Browser",
      resolusiLayar: "1024x768",
    };
  }

  const ua = navigator.userAgent || "";
  let tipePerangkat: "hp" | "tablet" | "laptop" | "desktop" = "laptop";
  let os = "Lainnya";
  let perangkat = "Komputer / Laptop";
  let browser = "Web Browser";

  // OS detection
  if (/android/i.test(ua)) {
    os = "Android";
    if (/tablet|ipad|playbook|silk/i.test(ua) || (window.innerWidth >= 768 && window.innerWidth <= 1024)) {
      tipePerangkat = "tablet";
      perangkat = "Tablet Android";
    } else {
      tipePerangkat = "hp";
      perangkat = "HP / Ponsel Android";
    }
  } else if (/iphone/i.test(ua)) {
    os = "iOS";
    tipePerangkat = "hp";
    perangkat = "iPhone (Apple iOS)";
  } else if (/ipad/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    os = "iPadOS";
    tipePerangkat = "tablet";
    perangkat = "iPad / Tablet iOS";
  } else if (/windows/i.test(ua)) {
    os = "Windows";
    tipePerangkat = "laptop";
    perangkat = "Laptop / PC Windows";
  } else if (/macintosh|mac os x/i.test(ua)) {
    os = "macOS";
    tipePerangkat = "laptop";
    perangkat = "MacBook / Apple Mac";
  } else if (/linux/i.test(ua)) {
    os = "Linux";
    tipePerangkat = "laptop";
    perangkat = "Komputer Linux";
  } else if (/cros/i.test(ua)) {
    os = "ChromeOS";
    tipePerangkat = "laptop";
    perangkat = "Chromebook";
  }

  // Refine mobile width check
  if (window.innerWidth < 640 && tipePerangkat === "laptop") {
    tipePerangkat = "hp";
    perangkat = `Ponsel (${os})`;
  } else if (window.innerWidth >= 640 && window.innerWidth <= 1024 && tipePerangkat === "laptop" && navigator.maxTouchPoints > 0) {
    tipePerangkat = "tablet";
    perangkat = `Tablet (${os})`;
  }

  // Browser detection
  if (/edg/i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/chrome|crios/i.test(ua) && !/opr|opera/i.test(ua)) {
    browser = tipePerangkat === "hp" ? "Chrome Mobile" : "Google Chrome";
  } else if (/safari/i.test(ua) && !/chrome|crios|android/i.test(ua)) {
    browser = "Safari";
  } else if (/firefox|fxios/i.test(ua)) {
    browser = "Mozilla Firefox";
  } else if (/opr|opera/i.test(ua)) {
    browser = "Opera";
  } else if (/samsungbrowser/i.test(ua)) {
    browser = "Samsung Internet";
  }

  const screenW = window.screen?.width || window.innerWidth || 0;
  const screenH = window.screen?.height || window.innerHeight || 0;
  const resolusiLayar = screenW && screenH ? `${screenW}x${screenH}` : undefined;

  return {
    perangkat,
    tipePerangkat,
    os,
    browser,
    resolusiLayar,
    userAgent: ua.slice(0, 220),
  };
}
