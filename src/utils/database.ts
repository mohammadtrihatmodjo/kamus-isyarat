import { IdentifiedObject, ScannedWordItem } from "../types";
import { SAMPLE_OBJECTS } from "../data/alphabetData";

const STORAGE_KEY = "deaf_learning_scanned_database_v2";

// Initialize default seed data if storage is completely empty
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
  }));
};

export const getScannedWordsDatabase = (): ScannedWordItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = getInitialSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seed = getInitialSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch (err) {
    console.warn("Error reading scanned database:", err);
    return getInitialSeed();
  }
};

export const saveWordToDatabase = (obj: IdentifiedObject): ScannedWordItem[] => {
  try {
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

    let updatedList: ScannedWordItem[];

    if (existingIdx >= 0) {
      // Update existing item with new timestamp, increased practice count, and preserve favorite
      const existing = list[existingIdx];
      const updatedItem: ScannedWordItem = {
        ...existing,
        ...obj,
        id: existing.id,
        nama: cleanName,
        waktu: timeStr,
        timestamp: now,
        practice_count: (existing.practice_count || 1) + 1,
        is_favorite: existing.is_favorite || false,
        foto_url: obj.foto_url || existing.foto_url,
      };
      // Move to top of database
      updatedList = [
        updatedItem,
        ...list.filter((_, idx) => idx !== existingIdx),
      ];
    } else {
      // Add new record
      const newItem: ScannedWordItem = {
        id: `word_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
      };
      updatedList = [newItem, ...list];
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    return updatedList;
  } catch (err) {
    console.warn("Error saving to scanned database:", err);
    return getScannedWordsDatabase();
  }
};

export const toggleFavoriteWord = (id: string): ScannedWordItem[] => {
  try {
    const list = getScannedWordsDatabase();
    const updated = list.map((item) =>
      item.id === id ? { ...item, is_favorite: !item.is_favorite } : item
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn("Error deleting word:", err);
    return getScannedWordsDatabase();
  }
};

export const clearScannedDatabase = (): ScannedWordItem[] => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  } catch (err) {
    console.warn("Error clearing database:", err);
    return [];
  }
};
