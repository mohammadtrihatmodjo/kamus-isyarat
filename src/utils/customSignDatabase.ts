const CUSTOM_SIGNS_KEY = "deaf_learning_custom_sibi_signs_v1";

// In-memory cache
let cachedSigns: Record<string, string> | null = null;
let isInitialSyncDone = false;

// Initial fetch from server/Cloudinary CDN
export const fetchOnlineTeacherSigns = async (): Promise<Record<string, string>> => {
  try {
    const res = await fetch("/api/custom-signs", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.signs) {
        const local = getCustomSignDatabase();
        const merged = { ...local, ...data.signs };
        cachedSigns = merged;
        localStorage.setItem(CUSTOM_SIGNS_KEY, JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: "ALL" } }));
        return merged;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch online teacher signs:", err);
  }
  return getCustomSignDatabase();
};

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

// Automatically fetch from online server on startup once
if (typeof window !== "undefined" && !isInitialSyncDone) {
  isInitialSyncDone = true;
  fetchOnlineTeacherSigns().catch(() => {});
}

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

    // Asynchronously sync to online Cloudinary storage so all devices receive it
    if (imageDataUrl) {
      fetch("/api/custom-signs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: upper, imageBase64: imageDataUrl }),
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.success && res.imageUrl && res.imageUrl !== imageDataUrl) {
            // Update local record to use the CDN URL
            const currentDb = getCustomSignDatabase();
            currentDb[upper] = res.imageUrl;
            localStorage.setItem(CUSTOM_SIGNS_KEY, JSON.stringify(currentDb));
            cachedSigns = currentDb;
            window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: upper } }));
          }
        })
        .catch((e) => console.warn("Background sign cloud sync warning:", e));
    }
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

    // Sync deletion to server/cloud
    fetch(`/api/custom-signs/${encodeURIComponent(upper)}`, { method: "DELETE" }).catch(() => {});
  } catch (err) {
    console.error("Failed to remove custom SIBI sign:", err);
  }
};

export const resetAllCustomSigns = (): void => {
  try {
    const db = getCustomSignDatabase();
    Object.keys(db).forEach((letter) => {
      fetch(`/api/custom-signs/${encodeURIComponent(letter)}`, { method: "DELETE" }).catch(() => {});
    });
    localStorage.removeItem(CUSTOM_SIGNS_KEY);
    cachedSigns = {};
    window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: "ALL" } }));
  } catch (err) {
    console.error("Failed to reset custom SIBI signs:", err);
  }
};

/**
 * Upload all base64 local teacher sign photos to Cloudinary CDN
 */
export const syncLocalSignsToCloud = async (): Promise<{ count: number; signs: Record<string, string> }> => {
  const db = getCustomSignDatabase();
  const base64Entries = Object.entries(db).filter(([_, url]) => url && url.startsWith("data:"));
  if (base64Entries.length === 0) {
    return { count: 0, signs: db };
  }

  const payload: Record<string, string> = {};
  base64Entries.forEach(([letter, dataUrl]) => {
    payload[letter] = dataUrl;
  });

  try {
    const res = await fetch("/api/sync-local-assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signs: payload }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.updatedSigns) {
        const merged = { ...getCustomSignDatabase(), ...json.updatedSigns };
        localStorage.setItem(CUSTOM_SIGNS_KEY, JSON.stringify(merged));
        cachedSigns = merged;
        window.dispatchEvent(new CustomEvent("sibi_sign_updated", { detail: { letter: "ALL" } }));
        return { count: json.syncedSigns || base64Entries.length, signs: merged };
      }
    }
  } catch (e) {
    console.warn("Error syncing local signs to cloud:", e);
  }
  return { count: 0, signs: db };
};
