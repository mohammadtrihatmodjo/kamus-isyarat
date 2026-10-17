const CUSTOM_SIGNS_KEY = "deaf_learning_custom_sibi_signs_v1";

// In-memory cache
let cachedSigns: Record<string, string> | null = null;

export const getCustomSignDatabase = (): Record<string, string> => {
  if (cachedSigns !== null) return cachedSigns;
  try {
    const raw = localStorage.getItem(CUSTOM_SIGNS_KEY);
    if (raw) {
      cachedSigns = JSON.parse(raw);
      return cachedSigns || {};
    }
  } catch (err) {
    console.warn("Failed to load custom SIBI signs:", err);
  }
  cachedSigns = {};
  return cachedSigns;
};

export const getCustomSignForLetter = (letter: string): string | null => {
  const db = getCustomSignDatabase();
  const upper = (letter || "").trim().toUpperCase();
  return db[upper] || null;
};

export const setCustomSignForLetter = (letter: string, imageDataUrl: string): void => {
  try {
    const upper = (letter || "").trim().toUpperCase();
    if (!upper) return;
    const db = { ...getCustomSignDatabase(), [upper]: imageDataUrl };
    localStorage.setItem(CUSTOM_SIGNS_KEY, JSON.stringify(db));
    cachedSigns = db;
    // Dispatch global event for reactive UI updates
    window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: upper } }));
  } catch (err) {
    console.error("Failed to save custom SIBI sign:", err);
  }
};

export const removeCustomSignForLetter = (letter: string): void => {
  try {
    const upper = (letter || "").trim().toUpperCase();
    if (!upper) return;
    const db = { ...getCustomSignDatabase() };
    delete db[upper];
    localStorage.setItem(CUSTOM_SIGNS_KEY, JSON.stringify(db));
    cachedSigns = db;
    window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: upper } }));
  } catch (err) {
    console.error("Failed to remove custom SIBI sign:", err);
  }
};

export const resetAllCustomSigns = (): void => {
  try {
    localStorage.removeItem(CUSTOM_SIGNS_KEY);
    cachedSigns = {};
    window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: "ALL" } }));
  } catch (err) {
    console.error("Failed to reset custom SIBI signs:", err);
  }
};
