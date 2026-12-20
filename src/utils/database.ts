import { IdentifiedObject, ScannedWordItem } from "../types";
import { SAMPLE_OBJECTS } from "../data/alphabetData";

const STORAGE_KEY = "deaf_learning_scanned_database_v2";
const CLEARED_FLAG_KEY = "deaf_learning_scanned_cleared_v2";

let activeCloudProviderCache: string = "cloudinary";
let initialCloudFetchTriggered = false;

export const getActiveScannedCloudProvider = (): string => activeCloudProviderCache;

// Initialize default seed data if storage and cloud are both empty (and user hasn't explicitly cleared all)
const getInitialSeed = (): ScannedWordItem[] => {
  const now = Date.now();
  return SAMPLE_OBJECTS.slice(0, 4).map((sample, idx) => ({
    id: `seed_${sample.nama.toLowerCase()}`,
    nama: sample.nama,
    suku_kata: sample.suku_kata,
    ejaan: sample.ejaan,
    kategori: sample.kategori,
    deskripsi_singkat: sample.deskripsi_singkat,
    panduan_bibir_ringkas: sample.panduan_bibir_ringkas,
    foto_url: sample.image_url,
    waktu: new Date(now - (3 - idx) * 3600000).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    timestamp: now - (3 - idx) * 3600000,
    practice_count: 1,
    is_favorite: idx === 0,
    is_cloud_synced: true,
  }));
};

const persistLocalCache = (items: ScannedWordItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    // If localStorage hits quota due to a temporary base64 image, strip base64 from oldest non-recent items
    try {
      const compact = items.map((it, idx) =>
        idx > 5 && it.foto_url?.startsWith("data:")
          ? { ...it, foto_url: undefined }
          : it
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch (e2) {
      console.warn("Local cache quota warning:", e2);
    }
  }
};

const emitWordsUpdated = (items: ScannedWordItem[]) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("scanned_words_updated", {
        detail: { items, provider: activeCloudProviderCache },
      })
    );
  }
};

export const getScannedWordsDatabase = (): ScannedWordItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const wasCleared = localStorage.getItem(CLEARED_FLAG_KEY) === "1";
    if (!raw) {
      if (wasCleared) return [];
      const seed = getInitialSeed();
      persistLocalCache(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seed = getInitialSeed();
      persistLocalCache(seed);
      return seed;
    }
    if (parsed.length === 0 && !wasCleared) {
      const seed = getInitialSeed();
      persistLocalCache(seed);
      return seed;
    }
    return parsed;
  } catch (err) {
    console.warn("Error reading scanned database:", err);
    return getInitialSeed();
  }
};

/**
 * Upload any unsynced local custom scanned words (e.g. base64 photos or offline scans)
 * to Cloud Storage & Database so all devices have the exact same vocabulary.
 */
export const syncLocalScannedWordsToCloud = async (): Promise<{
  count: number;
  items: ScannedWordItem[];
}> => {
  try {
    const localList = getScannedWordsDatabase();
    const unsynced = localList.filter(
      (it) =>
        !String(it.id || "").startsWith("seed_") &&
        (!it.is_cloud_synced || (it.foto_url && it.foto_url.startsWith("data:")))
    );

    if (unsynced.length === 0) {
      return { count: 0, items: localList };
    }

    const res = await fetch("/api/sync-local-assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scannedWords: unsynced }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.updatedScannedWords)) {
        const current = getScannedWordsDatabase();
        const byName = new Map<string, ScannedWordItem>();
        current.forEach((it) => byName.set(it.nama.trim().toUpperCase(), it));
        json.updatedScannedWords.forEach((cloudItem: ScannedWordItem) => {
          byName.set(cloudItem.nama.trim().toUpperCase(), {
            ...cloudItem,
            is_cloud_synced: true,
          });
        });

        const merged = Array.from(byName.values()).sort(
          (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
        );
        persistLocalCache(merged);
        emitWordsUpdated(merged);
        return { count: json.syncedWords || unsynced.length, items: merged };
      }
    }
  } catch (err) {
    console.warn("Could not sync local scanned words to cloud:", err);
  }
  return { count: 0, items: getScannedWordsDatabase() };
};

/**
 * Fetch authoritative scanned object vocabulary from Cloud Database (Cloudinary CDN / Supabase / Server)
 * and merge cleanly with local items + auto-migrate any unsynced local items.
 */
export const fetchOnlineScannedWords = async (): Promise<{
  items: ScannedWordItem[];
  activeProvider: string;
}> => {
  try {
    // 1. First push any unsynced local Foto Benda items up to Cloud
    await syncLocalScannedWordsToCloud();

    // 2. Pull latest cross-device items from Cloud
    const res = await fetch("/api/scanned-words", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.activeProvider) {
        activeCloudProviderCache = json.activeProvider;
      }

      if (json.success && Array.isArray(json.data)) {
        const cloudItems: ScannedWordItem[] = json.data;
        const localItems = getScannedWordsDatabase();
        const wasCleared = localStorage.getItem(CLEARED_FLAG_KEY) === "1";

        if (cloudItems.length > 0) {
          localStorage.removeItem(CLEARED_FLAG_KEY);
        }

        const byName = new Map<string, ScannedWordItem>();

        // Keep seed items at bottom unless user cleared database
        if (!wasCleared) {
          localItems
            .filter((it) => String(it.id || "").startsWith("seed_"))
            .forEach((seedIt) => byName.set(seedIt.nama.trim().toUpperCase(), seedIt));
        }

        // Keep any local custom items not yet on cloud
        localItems
          .filter((it) => !String(it.id || "").startsWith("seed_") && !it.is_cloud_synced)
          .forEach((locIt) => byName.set(locIt.nama.trim().toUpperCase(), locIt));

        // Authoritative Cloud items overwrite by word name
        cloudItems.forEach((cIt) => {
          byName.set(cIt.nama.trim().toUpperCase(), {
            ...cIt,
            is_cloud_synced: true,
          });
        });

        const merged = Array.from(byName.values()).sort(
          (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
        );
        persistLocalCache(merged);
        emitWordsUpdated(merged);
        return { items: merged, activeProvider: activeCloudProviderCache };
      }
    }
  } catch (err) {
    console.warn("Offline fallback for scanned words database:", err);
  }

  return {
    items: getScannedWordsDatabase(),
    activeProvider: activeCloudProviderCache,
  };
};

// Trigger initial cross-device cloud sync automatically in browser
if (typeof window !== "undefined" && !initialCloudFetchTriggered) {
  initialCloudFetchTriggered = true;
  setTimeout(() => {
    fetchOnlineScannedWords().catch(() => {});
  }, 600);
}

export const saveWordToDatabase = (obj: IdentifiedObject): ScannedWordItem[] => {
  try {
    localStorage.removeItem(CLEARED_FLAG_KEY);
    const list = getScannedWordsDatabase();
    const cleanName = obj.nama.trim().toUpperCase();
    const now = Date.now();
    const timeStr = new Date(now).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const existingIdx = list.findIndex(
      (item) => item.nama.trim().toUpperCase() === cleanName
    );

    let targetRecord: ScannedWordItem;
    let updatedList: ScannedWordItem[];

    if (existingIdx >= 0) {
      const existing = list[existingIdx];
      const realId = String(existing.id || "").startsWith("seed_")
        ? `word_${now}_${Math.random().toString(36).slice(2, 6)}`
        : existing.id;

      targetRecord = {
        ...existing,
        ...obj,
        id: realId,
        nama: cleanName,
        waktu: timeStr,
        timestamp: now,
        practice_count: (existing.practice_count || 1) + 1,
        is_favorite: existing.is_favorite || false,
        foto_url: obj.foto_url || existing.foto_url,
        is_cloud_synced: false,
      };
      updatedList = [
        targetRecord,
        ...list.filter((_, idx) => idx !== existingIdx),
      ];
    } else {
      targetRecord = {
        id: `word_${now}_${Math.random().toString(36).slice(2, 6)}`,
        nama: cleanName,
        suku_kata: obj.suku_kata || cleanName,
        ejaan: obj.ejaan || cleanName.split("").join(" - "),
        kategori: obj.kategori || "Benda Sekitar",
        deskripsi_singkat: obj.deskripsi_singkat || "Benda hasil pemindaian foto.",
        panduan_bibir_ringkas: obj.panduan_bibir_ringkas || "Buka mulut secara wajar.",
        foto_url: obj.foto_url,
        waktu: timeStr,
        timestamp: now,
        practice_count: 1,
        is_favorite: false,
        is_cloud_synced: false,
      };
      updatedList = [targetRecord, ...list];
    }

    persistLocalCache(updatedList);
    emitWordsUpdated(updatedList);

    // Immediately sync & upload photo to Cloud Database in background
    fetch("/api/scanned-words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(targetRecord),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res && res.success && res.data) {
          if (res.provider) activeCloudProviderCache = res.provider;
          const latest = getScannedWordsDatabase().map((it) =>
            it.nama.trim().toUpperCase() === cleanName
              ? { ...it, ...res.data, is_cloud_synced: true }
              : it
          );
          persistLocalCache(latest);
          emitWordsUpdated(latest);
        }
      })
      .catch((err) => {
        console.warn("Background cloud save for Foto Benda will retry on next sync:", err);
      });

    return updatedList;
  } catch (err) {
    console.warn("Error saving to scanned database:", err);
    return getScannedWordsDatabase();
  }
};

export const toggleFavoriteWord = (id: string): ScannedWordItem[] => {
  try {
    const list = getScannedWordsDatabase();
    let toggledItem: ScannedWordItem | null = null;
    const updated = list.map((item) => {
      if (item.id === id) {
        toggledItem = { ...item, is_favorite: !item.is_favorite };
        return toggledItem;
      }
      return item;
    });
    persistLocalCache(updated);
    emitWordsUpdated(updated);

    if (toggledItem && !String(id).startsWith("seed_")) {
      fetch(`/api/scanned-words/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_favorite: (toggledItem as ScannedWordItem).is_favorite }),
      }).catch(() => {});
    }

    return updated;
  } catch (err) {
    console.warn("Error toggling favorite:", err);
    return getScannedWordsDatabase();
  }
};

export const deleteWordFromDatabase = (id: string): ScannedWordItem[] => {
  try {
    const list = getScannedWordsDatabase();
    const updated = list.filter((item) => item.id !== id);
    if (updated.length === 0) {
      localStorage.setItem(CLEARED_FLAG_KEY, "1");
    }
    persistLocalCache(updated);
    emitWordsUpdated(updated);

    if (!String(id).startsWith("seed_")) {
      fetch(`/api/scanned-words/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
    }

    return updated;
  } catch (err) {
    console.warn("Error deleting word:", err);
    return getScannedWordsDatabase();
  }
};

export const clearScannedDatabase = (): ScannedWordItem[] => {
  try {
    localStorage.setItem(CLEARED_FLAG_KEY, "1");
    localStorage.removeItem(STORAGE_KEY);
    emitWordsUpdated([]);

    fetch("/api/scanned-words", { method: "DELETE" }).catch(() => {});
    return [];
  } catch (err) {
    console.warn("Error clearing database:", err);
    return [];
  }
};
