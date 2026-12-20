import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Mic,
  Camera,
  VideoOff,
  Play,
  Square,
  RotateCcw,
  Volume2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Star,
  ChevronRight,
  ChevronLeft,
  Smile,
  Award,
  FlipHorizontal,
  Search,
  Check,
  X,
  Sun,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  IdentifiedObject,
  TeleprompterLevel,
  TeleprompterPromptItem,
  TeleprompterEvaluation,
  TeleprompterWordAssessment,
} from "../types";
import {
  TELEPROMPTER_LEVEL_INFO,
  getTeleprompterItemsByLevel,
} from "../data/teleprompterData";
import {
  SYLLABLE_FAMILIES,
  SyllableItem,
  findSyllableItem,
} from "../data/syllablePracticeData";
import { ALPHABET_GUIDES } from "../data/alphabetData";
import { MouthShapeSvg } from "./MouthShapeSvg";
import { SignHandSvg } from "./SignHandSvg";
import {
  splitIndonesianSyllables,
  searchVocabularySuggestions,
  VocabularyItem,
} from "../data/vocabularyBank";
import {
  blobToBase64,
  playCelebrationSound,
  playPopSound,
  triggerHaptic,
  speakWordIndonesian,
} from "../utils/audioUtils";
import { recordStudentActivity } from "../utils/studentProgress";

export interface TeleprompterArticulationPageProps {
  isTabActive: boolean;
  currentWord?: IdentifiedObject;
  savedWords?: IdentifiedObject[];
  onSelectWord?: (word: IdentifiedObject) => void;
}

type UnifiedPracticeStage = "SukuKata" | "Dasar" | "Mudah" | "Sulit";
type SpeedPreset = "lambat" | "sedang" | "cepat";
type CameraBrightnessPreset = "normal" | "cerah" | "ekstra";

const SPEED_MULTIPLIER: Record<SpeedPreset, number> = {
  lambat: 1.35,
  sedang: 1.0,
  cepat: 0.72,
};

function objectToPromptItem(
  obj: IdentifiedObject,
  idPrefix = "obj"
): TeleprompterPromptItem {
  const cleanName = (obj.nama || "BUKU").trim().toUpperCase();
  const words = cleanName.split(/\s+/).filter(Boolean);
  const syllables =
    obj.suku_kata ||
    words.map((w) => splitIndonesianSyllables(w)).join(" · ");
  return {
    id: `${idPrefix}-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
    level: "Dasar",
    teks: cleanName,
    suku_kata: syllables,
    fokus_artikulasi:
      obj.deskripsi_singkat ||
      `Latihan pengucapan kosa kata "${cleanName}" dari koleksi benda.`,
    panduan_bibir:
      obj.panduan_bibir_ringkas ||
      `Perhatikan bukaan bibir di cermin untuk setiap suku kata (${syllables}) dan rasakan getaran suara di leher.`,
    durasi_rekomendasi_detik: Math.max(3, Math.ceil(words.length * 1.5)),
  };
}

function syllableToPromptItem(item: SyllableItem): TeleprompterPromptItem {
  return {
    id: item.id,
    level: "Dasar",
    teks: item.suku_kata,
    suku_kata: item.ejaan,
    fokus_artikulasi: `${item.organ_artikulasi} · Hembusan: ${item.hembusan_udara}`,
    panduan_bibir: `${item.panduan_bibir_ringkas} ${item.tips_sensorik_tuli}`,
    durasi_rekomendasi_detik: 3,
  };
}

export const TeleprompterArticulationPage: React.FC<
  TeleprompterArticulationPageProps
> = ({ isTabActive, currentWord, savedWords = [], onSelectWord }) => {
  // Unified 4-Stage Practice Selector: SukuKata | Dasar | Mudah | Sulit
  const [stage, setStage] = useState<UnifiedPracticeStage>("Dasar");

  // Suku Kata State
  const [selectedConsonant, setSelectedConsonant] = useState<string>("P");
  const [selectedSyllableId, setSelectedSyllableId] = useState<string>("suku-pa");
  const [isPlayingFamilyDrill, setIsPlayingFamilyDrill] = useState<boolean>(false);
  const drillTimeoutRef = useRef<number | null>(null);

  // Teleprompter / Word Prompt State
  const [selectedPromptId, setSelectedPromptId] = useState<string>(() => {
    if (currentWord?.nama) {
      return objectToPromptItem(currentWord, "word").id;
    }
    return "dasar-1";
  });

  // Search / Custom Text State (Unified for Words & Sentences)
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [customTextDraft, setCustomTextDraft] = useState<string>("");
  const [activeCustomItem, setActiveCustomItem] =
    useState<TeleprompterPromptItem | null>(null);
  const [activeCustomPhoto, setActiveCustomPhoto] = useState<string | undefined>(
    undefined
  );

  // Display & Pacing Controls
  const [speedPreset, setSpeedPreset] = useState<SpeedPreset>("sedang");
  const [showSyllables, setShowSyllables] = useState<boolean>(true);

  // Camera Mirror State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const evaluationPanelRef = useRef<HTMLDivElement | null>(null);
  const [isCameraEnabled, setIsCameraEnabled] = useState<boolean>(true);
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [cameraBrightness, setCameraBrightness] =
    useState<CameraBrightnessPreset>("cerah");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Recording & Countdown State
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isPreviewingTTS, setIsPreviewingTTS] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [activeWordIndex, setActiveWordIndex] = useState<number>(0);
  const [audioVolume, setAudioVolume] = useState<number>(0);
  const [liveBrowserTranscript, setLiveBrowserTranscript] = useState<string>("");

  // Recorded Audio & Evaluation State
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<TeleprompterEvaluation | null>(
    null
  );
  const [evalError, setEvalError] = useState<string | null>(null);
  const [inspectedWordIndex, setInspectedWordIndex] = useState<number>(0);
  const [completedScores, setCompletedScores] = useState<Record<string, number>>(
    {}
  );

  // Internal Audio & Timer Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<any>(null);
  const latestTranscriptRef = useRef<string>("");
  const mouthSnapshotRef = useRef<string | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const paceTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const lastSyncedExternalWordRef = useRef<string>("");

  // Sync incoming word from Foto Benda / Kosa Kata / Kamus SIBI automatically
  useEffect(() => {
    const incomingName = currentWord?.nama?.trim().toUpperCase();
    if (!incomingName) {
      return;
    }
    const syncKey = `${incomingName}_${currentWord?.timestamp || ""}_${currentWord?.foto_url || ""}`;
    if (syncKey === lastSyncedExternalWordRef.current && stage === "Dasar") {
      return;
    }
    lastSyncedExternalWordRef.current = syncKey;

    const matchedSyllable = findSyllableItem(incomingName);
    if (matchedSyllable && currentWord?.kategori?.includes("Suku Kata")) {
      setStage("SukuKata");
      setSelectedConsonant(matchedSyllable.konsonan);
      setSelectedSyllableId(matchedSyllable.id);
      setActiveCustomItem(null);
      setActiveCustomPhoto(undefined);
    } else {
      setStage("Dasar");
      const promptObj = objectToPromptItem(currentWord!, "word");
      setSelectedPromptId(promptObj.id);
      setActiveCustomItem(null);
      setActiveCustomPhoto(currentWord?.foto_url);
    }
    setActiveWordIndex(0);
    setEvaluation(null);
    setEvalError(null);
    setRecordedAudioUrl(null);
    setLiveBrowserTranscript("");
  }, [currentWord, isTabActive]);

  // Active Syllable Family & Item (for SukuKata stage)
  const activeSyllableFamily = useMemo(() => {
    return (
      SYLLABLE_FAMILIES.find((f) => f.konsonan === selectedConsonant) ||
      SYLLABLE_FAMILIES[0]
    );
  }, [selectedConsonant]);

  const activeSyllableItem = useMemo(() => {
    return (
      activeSyllableFamily.syllables.find((s) => s.id === selectedSyllableId) ||
      activeSyllableFamily.syllables[0]
    );
  }, [activeSyllableFamily, selectedSyllableId]);

  // Combined prompt items for Dasar (Scanned Words + Curated Dasar Phrases), Mudah, Sulit
  const stagePromptItems = useMemo(() => {
    if (stage === "SukuKata") {
      return activeSyllableFamily.syllables.map(syllableToPromptItem);
    }

    const effectiveLevel: TeleprompterLevel = stage;
    const curated = getTeleprompterItemsByLevel(effectiveLevel);

    if (stage !== "Dasar") {
      return curated;
    }

    // In Dasar stage: combine active currentWord + recent saved Foto Benda words + curated Dasar items
    const wordPrompts: TeleprompterPromptItem[] = [];
    const seenTexts = new Set<string>();

    if (currentWord?.nama) {
      const p = objectToPromptItem(currentWord, "word");
      wordPrompts.push(p);
      seenTexts.add(p.teks);
    }

    savedWords.slice(0, 8).forEach((sw) => {
      const clean = (sw.nama || "").trim().toUpperCase();
      if (clean && !seenTexts.has(clean)) {
        seenTexts.add(clean);
        wordPrompts.push(objectToPromptItem(sw, "word"));
      }
    });

    return [...wordPrompts, ...curated.filter((c) => !seenTexts.has(c.teks))];
  }, [stage, activeSyllableFamily, currentWord, savedWords]);

  // Active Prompt Item & Photo
  const activePrompt: TeleprompterPromptItem = useMemo(() => {
    if (activeCustomItem) return activeCustomItem;
    if (stage === "SukuKata") {
      return syllableToPromptItem(activeSyllableItem);
    }
    const found = stagePromptItems.find((it) => it.id === selectedPromptId);
    return found || stagePromptItems[0];
  }, [activeCustomItem, stage, activeSyllableItem, stagePromptItems, selectedPromptId]);

  const activePhotoUrl = useMemo(() => {
    if (activeCustomItem) return activeCustomPhoto;
    if (stage === "SukuKata") return undefined;
    const cleanTarget = activePrompt.teks.trim().toUpperCase();
    if (currentWord?.nama?.trim().toUpperCase() === cleanTarget && currentWord.foto_url) {
      return currentWord.foto_url;
    }
    const fromSaved = savedWords.find(
      (w) => w.nama?.trim().toUpperCase() === cleanTarget && w.foto_url
    );
    return fromSaved?.foto_url;
  }, [activeCustomItem, activeCustomPhoto, stage, activePrompt.teks, currentWord, savedWords]);

  // Vocabulary search suggestions when Search/Custom input is open
  const vocabSuggestions: VocabularyItem[] = useMemo(() => {
    if (!isSearchOpen) return [];
    return searchVocabularySuggestions(customTextDraft, savedWords).slice(0, 8);
  }, [isSearchOpen, customTextDraft, savedWords]);

  const targetWords = useMemo(() => {
    return activePrompt.teks
      .trim()
      .toUpperCase()
      .split(/\s+/)
      .filter(Boolean);
  }, [activePrompt.teks]);

  const wordSyllablesList = useMemo(() => {
    if (stage === "SukuKata") {
      return [activeSyllableItem.ejaan];
    }
    return targetWords.map((w) => splitIndonesianSyllables(w));
  }, [stage, activeSyllableItem, targetWords]);

  const effectiveTeleprompterLevel: TeleprompterLevel =
    stage === "SukuKata" ? "Dasar" : stage;

  const wordPaceMs = useMemo(() => {
    const base =
      TELEPROMPTER_LEVEL_INFO[effectiveTeleprompterLevel].defaultWordPaceMs;
    return Math.round(base * SPEED_MULTIPLIER[speedPreset]);
  }, [effectiveTeleprompterLevel, speedPreset]);

  // Camera Lifecycle
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!isCameraEnabled || !isTabActive) return;
    setCameraError(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 540 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("Mirror camera unavailable:", err);
      setCameraError(
        "Kamera cermin belum aktif. Kamu tetap bisa berlatih membaca dan merekam suara melalui mikrofon."
      );
    }
  }, [isCameraEnabled, isTabActive, stopCamera]);

  useEffect(() => {
    if (isTabActive && isCameraEnabled) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isTabActive, isCameraEnabled, startCamera, stopCamera]);

  // Cleanup Recording & Audio Timers
  const cleanupRecordingResources = useCallback(() => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (paceTimerRef.current) {
      window.clearInterval(paceTimerRef.current);
      paceTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (drillTimeoutRef.current) {
      window.clearTimeout(drillTimeoutRef.current);
      drillTimeoutRef.current = null;
    }
    if (animFrameRef.current) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onend = null;
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    setAudioVolume(0);
    setIsPlayingFamilyDrill(false);
  }, []);

  useEffect(() => {
    return () => {
      cleanupRecordingResources();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [cleanupRecordingResources]);

  const resetPracticeFeedback = () => {
    setActiveWordIndex(0);
    setEvaluation(null);
    setEvalError(null);
    setRecordedAudioUrl(null);
    setLiveBrowserTranscript("");
  };

  // Capture compact Mouth Snapshot from Mirror Video (~13KB JPEG for fast <3s AI scoring)
  const captureMouthSnapshot = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current || video.videoWidth === 0) {
      return null;
    }
    try {
      const targetW = 360;
      const targetH =
        Math.round((video.videoHeight / video.videoWidth) * targetW) || 202;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, targetW, targetH);
      return canvas.toDataURL("image/jpeg", 0.7);
    } catch {
      return null;
    }
  }, []);

  // Stage Switch Handler
  const handleSelectStage = (nextStage: UnifiedPracticeStage) => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(25);
    playPopSound();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsPlayingFamilyDrill(false);
    setStage(nextStage);
    setActiveCustomItem(null);
    setActiveCustomPhoto(undefined);
    setIsSearchOpen(false);

    if (nextStage !== "SukuKata") {
      const items =
        nextStage === "Dasar" && currentWord?.nama
          ? [objectToPromptItem(currentWord, "word")]
          : getTeleprompterItemsByLevel(nextStage);
      if (items.length > 0) {
        setSelectedPromptId(items[0].id);
      }
    }
    resetPracticeFeedback();
  };

  // Select Consonant Family in SukuKata Stage
  const handleSelectConsonant = (konsonan: string) => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(20);
    playPopSound();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsPlayingFamilyDrill(false);
    setSelectedConsonant(konsonan);
    const fam = SYLLABLE_FAMILIES.find((f) => f.konsonan === konsonan);
    if (fam && fam.syllables[0]) {
      setSelectedSyllableId(fam.syllables[0].id);
    }
    setActiveCustomItem(null);
    resetPracticeFeedback();
  };

  // Select Individual Syllable (PA, PI, PU, PE, PO)
  const handleSelectSyllable = (item: SyllableItem) => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(20);
    playPopSound();
    setSelectedSyllableId(item.id);
    setActiveCustomItem(null);
    resetPracticeFeedback();
    speakWordIndonesian(item.suku_kata);
  };

  // Sequential Family Drill (PA -> PI -> PU -> PE -> PO)
  const handlePlaySyllableFamilyDrill = () => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(25);
    if (isPlayingFamilyDrill) {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      if (drillTimeoutRef.current) window.clearTimeout(drillTimeoutRef.current);
      setIsPlayingFamilyDrill(false);
      return;
    }

    setIsPlayingFamilyDrill(true);
    setActiveCustomItem(null);
    resetPracticeFeedback();

    const list = activeSyllableFamily.syllables;
    const playStep = (idx: number) => {
      if (idx >= list.length) {
        setIsPlayingFamilyDrill(false);
        return;
      }
      const syl = list[idx];
      setSelectedSyllableId(syl.id);
      speakWordIndonesian(syl.suku_kata, undefined, () => {
        drillTimeoutRef.current = window.setTimeout(() => {
          playStep(idx + 1);
        }, 420);
      });
    };
    playStep(0);
  };

  // Select Prompt in Dasar / Mudah / Sulit
  const handleSelectPrompt = (item: TeleprompterPromptItem) => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(20);
    playPopSound();
    setActiveCustomItem(null);
    setActiveCustomPhoto(undefined);
    setIsSearchOpen(false);
    setSelectedPromptId(item.id);
    resetPracticeFeedback();

    // Sync selected single word back to App if it matches savedWords
    if (onSelectWord) {
      const matchedSaved = savedWords.find(
        (w) => w.nama.trim().toUpperCase() === item.teks.trim().toUpperCase()
      );
      if (matchedSaved) {
        lastSyncedExternalWordRef.current = matchedSaved.nama.trim().toUpperCase();
        onSelectWord(matchedSaved);
      }
    }
  };

  // Select Suggestion from Vocabulary Bank / Cloud Foto Benda
  const handlePickVocabularyItem = (vocab: VocabularyItem) => {
    triggerHaptic(25);
    playPopSound();
    const promptObj = objectToPromptItem(vocab, "vocab");
    setActiveCustomItem(promptObj);
    setActiveCustomPhoto(vocab.foto_url);
    setIsSearchOpen(false);
    setCustomTextDraft("");
    resetPracticeFeedback();
    if (onSelectWord) {
      lastSyncedExternalWordRef.current = vocab.nama.trim().toUpperCase();
      onSelectWord(vocab);
    }
  };

  // Apply Free-Form Custom Word or Sentence
  const handleApplyCustomText = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTextDraft
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
    if (!cleaned) return;
    triggerHaptic(30);
    playPopSound();
    const words = cleaned.split(" ");
    const customItem: TeleprompterPromptItem = {
      id: `custom-${Date.now()}`,
      level: effectiveTeleprompterLevel,
      teks: cleaned,
      suku_kata: words.map((w) => splitIndonesianSyllables(w)).join(" · "),
      fokus_artikulasi: `Latihan mandiri (${words.length} kata).`,
      panduan_bibir:
        "Perhatikan gerakan bibir pada cermin untuk setiap suku kata dan jaga kejelasan suara hingga akhir.",
      durasi_rekomendasi_detik: Math.max(3, Math.ceil(words.length * 1.3)),
    };
    setActiveCustomItem(customItem);
    setActiveCustomPhoto(undefined);
    setIsSearchOpen(false);
    resetPracticeFeedback();
  };

  // Preview TTS with Karaoke Word Highlight
  const handlePreviewExample = () => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(25);
    if (isPreviewingTTS) {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      if (paceTimerRef.current) window.clearInterval(paceTimerRef.current);
      setIsPreviewingTTS(false);
      setActiveWordIndex(0);
      return;
    }

    setIsPreviewingTTS(true);
    setActiveWordIndex(0);

    if (targetWords.length > 1) {
      let idx = 0;
      if (paceTimerRef.current) window.clearInterval(paceTimerRef.current);
      paceTimerRef.current = window.setInterval(() => {
        idx += 1;
        if (idx < targetWords.length) {
          setActiveWordIndex(idx);
        } else if (paceTimerRef.current) {
          window.clearInterval(paceTimerRef.current);
        }
      }, Math.max(520, Math.round(wordPaceMs * 0.8)));
    }

    speakWordIndonesian(activePrompt.teks, undefined, () => {
      if (paceTimerRef.current) window.clearInterval(paceTimerRef.current);
      setIsPreviewingTTS(false);
      setActiveWordIndex(0);
    });
  };

  // Unified AI Speech & Articulation Evaluation
  const evaluateSpeechAudio = async (
    audioBlob: Blob,
    mimeType: string,
    durationSec: number
  ) => {
    setIsEvaluating(true);
    setEvalError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const audioBase64 = await blobToBase64(audioBlob);
      const snapshotBase64 = mouthSnapshotRef.current || captureMouthSnapshot();
      const browserTranscript = latestTranscriptRef.current.trim();

      const res = await fetch("/api/evaluate-teleprompter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          audioMimeType: mimeType,
          snapshotBase64,
          targetText: activePrompt.teks,
          level: effectiveTeleprompterLevel,
          browserTranscript,
        }),
        signal: controller.signal,
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error || "Gagal menilai rekaman suara.");
      }

      const evalData: TeleprompterEvaluation = json.data;
      setEvaluation(evalData);

      const firstIssueIdx = (evalData.perbandingan_kata || []).findIndex(
        (w) => w.status_kata !== "benar"
      );
      setInspectedWordIndex(firstIssueIdx >= 0 ? firstIssueIdx : 0);

      setCompletedScores((prev) => ({
        ...prev,
        [activePrompt.id]: Math.max(
          prev[activePrompt.id] || 0,
          evalData.skor_akhir || 0
        ),
      }));

      if (evalData.skor_akhir >= 80) {
        playCelebrationSound();
        triggerHaptic([60, 40, 90]);
        confetti({
          particleCount: 65,
          spread: 60,
          origin: { y: 0.65 },
        });
      } else {
        playPopSound();
        triggerHaptic(40);
      }

      // Log into Student Progress with exact activityType for Teacher Dashboard & Certificates
      const activityType =
        stage === "SukuKata"
          ? "artikulasi_suku_kata"
          : targetWords.length === 1
          ? "artikulasi_kata"
          : "teleprompter_artikulasi";

      const kategoriLabel =
        stage === "SukuKata"
          ? `Suku Kata (${activeSyllableFamily.nama_keluarga})`
          : targetWords.length === 1
          ? "Artikulasi Kata"
          : `Teleprompter (${stage})`;

      recordStudentActivity({
        activityType,
        targetWord: activePrompt.teks,
        kategori: kategoriLabel,
        skor: evalData.skor_akhir,
        bintang: evalData.bintang,
        catatanDetail: `Target: "${activePrompt.teks}" | Terdengar: "${evalData.transkripsi_ucapan_murid}" — ${evalData.ringkasan_penilaian}`,
        audioDurationSeconds: durationSec,
      });

      // On mobile viewports, smoothly bring evaluation result into view
      if (window.innerWidth < 1024 && evaluationPanelRef.current) {
        window.setTimeout(() => {
          evaluationPanelRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }, 150);
      }
    } catch (err: any) {
      console.error("Unified articulation evaluation error:", err);
      const isTimeout = err?.name === "AbortError";
      setEvalError(
        isTimeout
          ? "Koneksi internet sedang lambat. Silakan tekan Mulai Bicara sekali lagi."
          : err?.message ||
              "Gagal menganalisis rekaman suara. Pastikan mikrofon aktif dan ucapkan teks dengan jelas."
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsEvaluating(false);
    }
  };

  // Stop Recording Handler
  const handleStopRecording = useCallback(() => {
    triggerHaptic(40);
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        if (!mouthSnapshotRef.current) {
          mouthSnapshotRef.current = captureMouthSnapshot();
        }
        mediaRecorderRef.current.stop();
      } catch {
        cleanupRecordingResources();
        setIsRecording(false);
      }
    } else {
      cleanupRecordingResources();
      setIsRecording(false);
    }
  }, [captureMouthSnapshot, cleanupRecordingResources]);

  // Start Audio Recording + Vocal Vibration Meter + Browser Live Transcript
  const beginRecordingSession = async () => {
    setEvalError(null);
    setEvaluation(null);
    setLiveBrowserTranscript("");
    latestTranscriptRef.current = "";
    mouthSnapshotRef.current = null;
    audioChunksRef.current = [];

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPreviewingTTS(false);
    setIsPlayingFamilyDrill(false);

    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      audioStreamRef.current = micStream;

      // Web Audio Analyser for Visual Vocal Vibration Biofeedback
      const AudioContextClass =
        window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const audioCtx = new AudioContextClass();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(micStream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          const normalized = Math.min(100, Math.round((avg / 65) * 100));
          setAudioVolume(normalized);
          animFrameRef.current = window.requestAnimationFrame(updateMeter);
        };
        animFrameRef.current = window.requestAnimationFrame(updateMeter);
      }

      // Live Browser SpeechRecognition (id-ID) for instant live caption feedback
      const SpeechRecognitionClass =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      if (SpeechRecognitionClass) {
        try {
          const recognition = new SpeechRecognitionClass();
          recognition.lang = "id-ID";
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.onresult = (event: any) => {
            let fullText = "";
            for (let i = 0; i < event.results.length; i++) {
              fullText += event.results[i][0].transcript + " ";
            }
            const cleaned = fullText.trim().toUpperCase();
            latestTranscriptRef.current = cleaned;
            setLiveBrowserTranscript(cleaned);
          };
          recognition.onerror = () => {};
          recognition.start();
          speechRecRef.current = recognition;
        } catch {
          // Non-blocking
        }
      }

      const candidateTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      let chosenMime = "";
      for (const t of candidateTypes) {
        if (
          typeof MediaRecorder !== "undefined" &&
          MediaRecorder.isTypeSupported(t)
        ) {
          chosenMime = t;
          break;
        }
      }

      const recorder = chosenMime
        ? new MediaRecorder(micStream, { mimeType: chosenMime })
        : new MediaRecorder(micStream);

      const finalMimeType = recorder.mimeType || chosenMime || "audio/webm";
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const elapsedSec = Math.max(
          1,
          Math.round((Date.now() - recordingStartTimeRef.current) / 1000)
        );
        cleanupRecordingResources();
        setIsRecording(false);

        const audioBlob = new Blob(audioChunksRef.current, {
          type: finalMimeType,
        });
        if (audioBlob.size < 200) {
          setEvalError(
            "Rekaman terlalu singkat. Tekan Mulai dan ucapkan materi dengan jelas."
          );
          return;
        }
        const url = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(url);
        evaluateSpeechAudio(audioBlob, finalMimeType, elapsedSec);
      };

      recordingStartTimeRef.current = Date.now();
      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      setActiveWordIndex(0);
      triggerHaptic(50);

      // Capture mouth snapshot mid-articulation
      window.setTimeout(() => {
        const snap = captureMouthSnapshot();
        if (snap) mouthSnapshotRef.current = snap;
      }, 1100);

      // Auto-stop safety timer (10s for single syllable/word, 22s for sentences)
      const maxSeconds = targetWords.length <= 1 ? 10 : 22;
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= maxSeconds) {
            handleStopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

      // Karaoke word cursor pacing when reading 2+ words
      if (targetWords.length > 1) {
        let wordCursor = 0;
        paceTimerRef.current = window.setInterval(() => {
          wordCursor += 1;
          if (wordCursor < targetWords.length) {
            setActiveWordIndex(wordCursor);
          } else if (paceTimerRef.current) {
            window.clearInterval(paceTimerRef.current);
            paceTimerRef.current = null;
          }
        }, wordPaceMs);
      }
    } catch (err) {
      console.error("Microphone permission error:", err);
      cleanupRecordingResources();
      setIsRecording(false);
      setEvalError(
        "Izin mikrofon belum aktif. Izinkan akses mikrofon pada browser agar ucapanmu dapat dinilai."
      );
    }
  };

  // Start 3-2-1 Countdown
  const handleStartPractice = () => {
    if (isRecording || isEvaluating || countdown !== null) return;
    triggerHaptic(30);
    playPopSound();
    setEvalError(null);
    setEvaluation(null);
    setActiveWordIndex(0);
    setCountdown(3);

    let current = 3;
    countdownTimerRef.current = window.setInterval(() => {
      current -= 1;
      if (current > 0) {
        setCountdown(current);
        triggerHaptic(20);
      } else {
        if (countdownTimerRef.current) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(null);
        beginRecordingSession();
      }
    }, 800);
  };

  // Replay Student's Recorded Audio
  const handlePlayRecordedVoice = () => {
    if (!recordedAudioUrl) return;
    triggerHaptic(20);
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio(recordedAudioUrl);
      audioPlayerRef.current.onended = () => setIsPlayingAudio(false);
    } else if (audioPlayerRef.current.src !== recordedAudioUrl) {
      audioPlayerRef.current.src = recordedAudioUrl;
    }

    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      setIsPlayingAudio(false);
    } else {
      setIsPlayingAudio(true);
      audioPlayerRef.current.play().catch(() => setIsPlayingAudio(false));
    }
  };

  // Next / Previous Material Navigation
  const handleNextItem = () => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(25);
    playPopSound();
    setActiveCustomItem(null);
    setActiveCustomPhoto(undefined);

    if (stage === "SukuKata") {
      const list = activeSyllableFamily.syllables;
      const idx = list.findIndex((s) => s.id === selectedSyllableId);
      const next = list[(idx + 1) % list.length];
      if (next) setSelectedSyllableId(next.id);
    } else {
      const idx = stagePromptItems.findIndex((it) => it.id === activePrompt.id);
      const next = stagePromptItems[(idx + 1) % stagePromptItems.length];
      if (next) setSelectedPromptId(next.id);
    }
    resetPracticeFeedback();
  };

  const handlePrevItem = () => {
    if (isRecording || countdown !== null) return;
    triggerHaptic(25);
    playPopSound();
    setActiveCustomItem(null);
    setActiveCustomPhoto(undefined);

    if (stage === "SukuKata") {
      const list = activeSyllableFamily.syllables;
      const idx = list.findIndex((s) => s.id === selectedSyllableId);
      const prev = list[(idx - 1 + list.length) % list.length];
      if (prev) setSelectedSyllableId(prev.id);
    } else {
      const idx = stagePromptItems.findIndex((it) => it.id === activePrompt.id);
      const prev =
        stagePromptItems[
          (idx - 1 + stagePromptItems.length) % stagePromptItems.length
        ];
      if (prev) setSelectedPromptId(prev.id);
    }
    resetPracticeFeedback();
  };

  // Active Lip & Hand Guide Reference
  const inspectedAssessment: TeleprompterWordAssessment | null = useMemo(() => {
    if (!evaluation?.perbandingan_kata?.length) return null;
    return (
      evaluation.perbandingan_kata[inspectedWordIndex] ||
      evaluation.perbandingan_kata[0] ||
      null
    );
  }, [evaluation, inspectedWordIndex]);

  const activeReferenceChar = useMemo(() => {
    if (stage === "SukuKata" && !activeCustomItem) {
      return activeSyllableItem.konsonan;
    }
    const wordToInspect =
      inspectedAssessment?.kata_target ||
      targetWords[activeWordIndex] ||
      targetWords[0] ||
      "A";
    return (
      wordToInspect.replace(/[^A-Z]/gi, "").charAt(0).toUpperCase() || "A"
    );
  }, [stage, activeCustomItem, activeSyllableItem, inspectedAssessment, targetWords, activeWordIndex]);

  const guideReferenceLetter = useMemo(() => {
    return ALPHABET_GUIDES[activeReferenceChar] || ALPHABET_GUIDES["A"];
  }, [activeReferenceChar]);

  const activeMouthShapeType = useMemo(() => {
    if (stage === "SukuKata" && !activeCustomItem) {
      return activeSyllableItem.bentuk_mulut;
    }
    return guideReferenceLetter.lip_shape_type;
  }, [stage, activeCustomItem, activeSyllableItem, guideReferenceLetter]);

  const stageLabel =
    stage === "SukuKata"
      ? `Suku Kata · ${activeSyllableFamily.nama_keluarga}`
      : `Level ${stage}`;

  return (
    <div className="w-full flex flex-col gap-3.5 sm:gap-5 animate-fadeIn pb-4">
      <canvas ref={canvasRef} className="hidden" />

      {/* ===================================================================== */}
      {/* UNIFIED HEADER + 4-STAGE SELECTOR + COMPACT MATERIAL PICKER           */}
      {/* ===================================================================== */}
      <section className="w-full bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200 shadow-2xs flex flex-col gap-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
              Artikulasi &amp; Teleprompter Bicara
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Latih suku kata, kata benda, hingga kalimat di depan cermin kamera dan lihat penilaian ucapanmu secara langsung.
            </p>
          </div>

          {/* 4-Stage Segmented Control: Suku Kata | Dasar | Mudah | Sulit */}
          <div
            role="tablist"
            aria-label="Pilih Tahap Latihan Artikulasi dan Teleprompter"
            className="grid grid-cols-4 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 w-full sm:w-auto shrink-0"
          >
            {(
              [
                { id: "SukuKata", label: "Suku Kata" },
                { id: "Dasar", label: "Dasar" },
                { id: "Mudah", label: "Mudah" },
                { id: "Sulit", label: "Sulit" },
              ] as { id: UnifiedPracticeStage; label: string }[]
            ).map((tab) => {
              const isSelected = stage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={isRecording || countdown !== null}
                  onClick={() => handleSelectStage(tab.id)}
                  className={`min-h-[38px] px-2 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer disabled:opacity-50 text-center whitespace-nowrap ${
                    isSelected
                      ? "bg-teal-700 text-white shadow-2xs"
                      : "text-slate-700 hover:text-slate-950 hover:bg-white/70"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* STAGE-SPECIFIC MATERIAL STRIP */}
        <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
          {/* Toolbar Row: Stage Info + Search/Custom Word Input Toggle */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
              {stage === "SukuKata" ? (
                <>
                  <strong className="text-slate-900 font-black">
                    {activeSyllableFamily.nama_keluarga}
                  </strong>
                  <span aria-hidden="true">·</span>
                  <span>{activeSyllableFamily.organ_bicara}</span>
                </>
              ) : (
                <>
                  <strong className="text-slate-900 font-black">
                    {TELEPROMPTER_LEVEL_INFO[stage].stepNumber} ({stage})
                  </strong>
                  <span aria-hidden="true">·</span>
                  <span>{TELEPROMPTER_LEVEL_INFO[stage].wordRangeLabel}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {stage === "SukuKata" && (
                <button
                  type="button"
                  disabled={isRecording || countdown !== null}
                  onClick={handlePlaySyllableFamilyDrill}
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                    isPlayingFamilyDrill
                      ? "bg-amber-400 text-slate-950 border-amber-500 font-black"
                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200"
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {isPlayingFamilyDrill
                      ? "Berhenti"
                      : `Dengar ${selectedConsonant}A–${selectedConsonant}O`}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={isRecording || countdown !== null}
                onClick={() => {
                  triggerHaptic(20);
                  setIsSearchOpen((v) => !v);
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isSearchOpen
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white hover:bg-slate-50 text-slate-700 border-slate-300"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isSearchOpen ? "Tutup Pencarian" : "Cari / Ketik Teks"}</span>
              </button>
            </div>
          </div>

          {/* Search Vocabulary Bank & Custom Text Form */}
          {isSearchOpen && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col gap-2.5">
              <form
                onSubmit={handleApplyCustomText}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={customTextDraft}
                  onChange={(e) => setCustomTextDraft(e.target.value)}
                  placeholder="Cari kosa kata benda atau ketik kalimat latihan sendiri..."
                  maxLength={90}
                  className="flex-1 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    className="flex-1 sm:flex-initial px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Gunakan Teks</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-800 rounded-xl cursor-pointer"
                    title="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {vocabSuggestions.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                    Pilih Cepat:
                  </span>
                  {vocabSuggestions.map((voc) => (
                    <button
                      key={voc.nama}
                      type="button"
                      onClick={() => handlePickVocabularyItem(voc)}
                      className="px-2.5 py-1 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-lg text-xs font-bold text-slate-800 whitespace-nowrap cursor-pointer transition-colors shrink-0"
                    >
                      {voc.nama}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MODE A: SUKU KATA PICKER (Consonant Strip + 5 Vowel Syllables) */}
          {stage === "SukuKata" ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {SYLLABLE_FAMILIES.map((fam) => {
                  const isActiveFam = fam.konsonan === selectedConsonant;
                  return (
                    <button
                      key={fam.konsonan}
                      type="button"
                      disabled={isRecording || countdown !== null}
                      onClick={() => handleSelectConsonant(fam.konsonan)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-black whitespace-nowrap border transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                        isActiveFam
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      Huruf {fam.konsonan}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {activeSyllableFamily.syllables.map((syl) => {
                  const isSelected =
                    !activeCustomItem && syl.id === activeSyllableItem.id;
                  const best = completedScores[syl.id];
                  return (
                    <button
                      key={syl.id}
                      type="button"
                      disabled={isRecording || countdown !== null}
                      onClick={() => handleSelectSyllable(syl)}
                      className={`min-h-[42px] py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center disabled:opacity-50 ${
                        isSelected
                          ? "bg-teal-700 text-white border-teal-800 shadow-2xs"
                          : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200"
                      }`}
                    >
                      <span className="text-sm sm:text-base font-black tracking-wide">
                        {syl.suku_kata}
                      </span>
                      {typeof best === "number" && (
                        <span
                          className={`text-[10px] font-mono tabular-nums font-bold ${
                            isSelected ? "text-emerald-200" : "text-emerald-700"
                          }`}
                        >
                          {best}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* MODE B: DASAR / MUDAH / SULIT PROMPT CHIPS */
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {stagePromptItems.map((item, index) => {
                const isSelected =
                  !activeCustomItem && item.id === activePrompt.id;
                const bestScore = completedScores[item.id];
                const isFromScanned = item.id.startsWith("word-");
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isRecording || countdown !== null}
                    onClick={() => handleSelectPrompt(item)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 ${
                      isSelected
                        ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                        : isFromScanned
                        ? "bg-amber-50/70 text-slate-900 border-amber-300 hover:bg-amber-100/70"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <span className="font-mono tabular-nums opacity-65">
                      {index + 1}.
                    </span>
                    <span>{item.teks}</span>
                    {typeof bestScore === "number" && (
                      <span
                        className={`font-mono tabular-nums text-[11px] font-black ${
                          isSelected
                            ? "text-emerald-300"
                            : bestScore >= 80
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {bestScore}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SINGLE UNIFIED WORKSPACE: MIRROR STAGE (LEFT 7) + GUIDE/EVAL (RIGHT 5)*/}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
        {/* LEFT COLUMN (Col 7): CAMERA MIRROR & TELEPROMPTER STAGE */}
        <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200 shadow-2xs flex flex-col gap-3">
          {/* Compact Stage Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  setIsCameraEnabled((v) => !v);
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  isCameraEnabled
                    ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                    : "bg-slate-100 text-slate-700 border-slate-300"
                }`}
              >
                {isCameraEnabled ? (
                  <Camera className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <VideoOff className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{isCameraEnabled ? "Cermin ON" : "Cermin OFF"}</span>
              </button>

              {isCameraEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsMirrored((m) => !m)}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 cursor-pointer"
                    title="Balik cermin horizontal"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Balik</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      setCameraBrightness((prev) =>
                        prev === "cerah"
                          ? "ekstra"
                          : prev === "ekstra"
                          ? "normal"
                          : "cerah"
                      );
                    }}
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer transition-colors ${
                      cameraBrightness === "ekstra"
                        ? "bg-amber-100 text-amber-950 border-amber-300 font-black"
                        : cameraBrightness === "cerah"
                        ? "bg-amber-50 text-amber-900 border-amber-200"
                        : "bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                    title="Atur kecerahan kamera cermin agar gerak bibir/oral terlihat jelas"
                  >
                    <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      {cameraBrightness === "ekstra"
                        ? "Ekstra Cerah"
                        : cameraBrightness === "cerah"
                        ? "Cerah"
                        : "Normal"}
                    </span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowSyllables((s) => !s)}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  showSyllables
                    ? "bg-blue-50 text-blue-900 border-blue-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                Ejaan Suku Kata
              </button>
            </div>

            {targetWords.length > 1 && (
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                {(["lambat", "sedang", "cepat"] as SpeedPreset[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeedPreset(spd)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                      speedPreset === spd
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* BRIGHT MIRROR CAMERA + UPPER TELEPROMPTER STAGE (KEEPING ORAL/MOUTH AREA 100% CLEAR & BRIGHT) */}
          <div
            className={`relative w-full min-h-[265px] sm:min-h-[370px] rounded-2xl overflow-hidden bg-slate-800 border flex flex-col justify-between transition-all ${
              isCameraEnabled && cameraBrightness === "ekstra"
                ? "border-amber-300 ring-6 ring-inset ring-white/90 shadow-[inset_0_0_32px_rgba(255,255,255,0.5)]"
                : "border-slate-300"
            }`}
          >
            {isCameraEnabled ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover opacity-100 transition-all duration-200 ${
                  isMirrored ? "-scale-x-100 " : ""
                }${
                  cameraBrightness === "ekstra"
                    ? "brightness-[1.42] contrast-[1.08] saturate-[1.08]"
                    : cameraBrightness === "cerah"
                    ? "brightness-[1.24] contrast-[1.06] saturate-[1.06]"
                    : "brightness-105 contrast-[1.03]"
                }`}
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-slate-800 to-slate-900" />
            )}

            {/* Subtle top-only gradient so header & upper word cards stay legible while face & lips below stay 100% bright */}
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/65 via-slate-950/20 to-transparent pointer-events-none" />

            {/* Top Stage Status + Docked Upper Teleprompter Words */}
            <div className="relative z-10 flex flex-col gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3">
              <div className="flex items-center justify-between gap-2 text-xs text-white drop-shadow-xs">
                <div className="flex items-center gap-1.5 bg-slate-950/55 px-2.5 py-1 rounded-lg backdrop-blur-xs">
                  <span className="font-bold text-teal-300">{stageLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-100">
                    {stage === "SukuKata"
                      ? "1 Suku Kata"
                      : `${targetWords.length} Kata`}
                  </span>
                </div>

                {isRecording ? (
                  <div className="flex items-center gap-1.5 bg-rose-950/80 border border-rose-400/50 px-2.5 py-1 rounded-lg text-rose-200 font-bold font-mono tabular-nums">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    <span>MEREKAM {recordingSeconds}d</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handlePrevItem}
                      className="min-h-[32px] min-w-[32px] p-1 rounded-lg bg-slate-950/55 hover:bg-slate-950/80 text-white cursor-pointer flex items-center justify-center backdrop-blur-xs"
                      title="Materi sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextItem}
                      className="min-h-[32px] min-w-[32px] p-1 rounded-lg bg-slate-950/55 hover:bg-slate-950/80 text-white cursor-pointer flex items-center justify-center backdrop-blur-xs"
                      title="Materi berikutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* UPPER TELEPROMPTER WORD CARDS (Docked near camera eye-line so mouth/oral area below is unobstructed) */}
              <div className="flex flex-col items-center text-center gap-2">
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-xl">
                  {targetWords.map((word, idx) => {
                    const isCurrentWord =
                      (isRecording || isPreviewingTTS) && idx === activeWordIndex;
                    const isPastWord =
                      (isRecording || isPreviewingTTS) && idx < activeWordIndex;
                    const wordEval =
                      !isRecording && !isPreviewingTTS
                        ? evaluation?.perbandingan_kata?.[idx]
                        : undefined;

                    let wordStyle =
                      "text-white bg-slate-950/70 border-white/35 backdrop-blur-xs shadow-sm";
                    if (isCurrentWord) {
                      wordStyle =
                        "text-slate-950 bg-yellow-300 border-yellow-200 scale-105 shadow-md";
                    } else if (isPastWord) {
                      wordStyle =
                        "text-emerald-100 bg-emerald-950/80 border-emerald-400/60";
                    } else if (wordEval) {
                      if (wordEval.status_kata === "benar") {
                        wordStyle =
                          "text-emerald-100 bg-emerald-900/85 border-emerald-300";
                      } else if (wordEval.status_kata === "mendekati") {
                        wordStyle =
                          "text-amber-100 bg-amber-900/85 border-amber-300";
                      } else {
                        wordStyle =
                          "text-rose-100 bg-rose-900/85 border-rose-300";
                      }
                    }

                    const textScaleClass =
                      targetWords.length === 1
                        ? "text-xl sm:text-3xl"
                        : targetWords.length <= 3
                        ? "text-lg sm:text-2xl"
                        : "text-sm sm:text-xl";

                    return (
                      <button
                        key={`${word}-${idx}`}
                        type="button"
                        onClick={() => {
                          setActiveWordIndex(idx);
                          if (evaluation) setInspectedWordIndex(idx);
                          speakWordIndonesian(word);
                        }}
                        className={`px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-xl border transition-all duration-200 flex flex-col items-center cursor-pointer ${wordStyle}`}
                        title="Klik untuk mendengar cara pengucapan"
                      >
                        <span
                          className={`font-black tracking-wide leading-tight ${textScaleClass}`}
                        >
                          {word}
                        </span>
                        {showSyllables && (
                          <span
                            className={`text-[10px] sm:text-[11px] font-bold mt-0.5 ${
                              isCurrentWord ? "text-slate-800" : "opacity-90"
                            }`}
                          >
                            {wordSyllablesList[idx]}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 3-2-1 Visual Countdown */}
                {countdown !== null && (
                  <div className="px-4 py-1.5 rounded-xl bg-yellow-400 text-slate-950 font-black text-sm sm:text-base shadow-lg animate-bounce">
                    Bersiap Bicara: {countdown}...
                  </div>
                )}
              </div>
            </div>

            {/* CLEAR CENTER/LOWER ORAL MIRROR SPACE + BOTTOM LIVE TRANSCRIPT & VOCAL VIBRATION METER */}
            <div className="relative z-10 flex flex-col gap-1.5 mt-auto">
              {isRecording && (
                <div className="mx-3 px-3 py-1.5 rounded-xl bg-slate-950/75 backdrop-blur-xs border border-white/20 text-left">
                  <span className="block text-[10px] font-bold text-teal-300">
                    Ucapan Sementara yang Terdengar:
                  </span>
                  <p className="text-xs sm:text-sm font-black text-white mt-0.5">
                    {liveBrowserTranscript || "Mendengarkan suaramu..."}
                  </p>
                </div>
              )}

              <div className="px-3.5 py-2 bg-slate-950/80 backdrop-blur-xs border-t border-white/15 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-300 min-w-0">
                <Mic
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isRecording ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span className="font-semibold truncate">
                  {isRecording
                    ? audioVolume > 18
                      ? "Getaran Suara Terbaca Jelas"
                      : "Keluarkan Suara Lebih Lantang"
                    : "Indikator Getaran Suara"}
                </span>
              </div>

              <div
                aria-label="Meter Getaran Suara"
                className="flex items-end gap-1 h-4 shrink-0"
              >
                {Array.from({ length: 12 }).map((_, barIdx) => {
                  const threshold = (barIdx + 1) * 8;
                  const active = isRecording && audioVolume >= threshold;
                  return (
                    <span
                      key={barIdx}
                      className={`w-1.5 rounded-xs transition-all duration-75 ${
                        active
                          ? barIdx > 8
                            ? "bg-amber-400 h-4"
                            : "bg-emerald-400 h-3.5"
                          : "bg-slate-700 h-1.5"
                      }`}
                    />
                  );
                })}
                </div>
              </div>
            </div>
          </div>

          {cameraError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-medium">
              {cameraError}
            </p>
          )}

          {/* PRIMARY ACTION CONTROLS (SIMPLE ON MOBILE, CLEAR ON PC) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isRecording || countdown !== null}
                onClick={handlePreviewExample}
                className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 border cursor-pointer transition-all disabled:opacity-50 ${
                  isPreviewingTTS
                    ? "bg-amber-400 text-slate-950 border-amber-500"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200"
                }`}
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>{isPreviewingTTS ? "Berhenti" : "Dengar Contoh"}</span>
              </button>

              {recordedAudioUrl && !isRecording && (
                <button
                  type="button"
                  onClick={handlePlayRecordedVoice}
                  className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-black bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-blue-800 shrink-0" />
                  <span>{isPlayingAudio ? "Berhenti" : "Suaraku"}</span>
                </button>
              )}
            </div>

            {!isRecording ? (
              <button
                type="button"
                disabled={isEvaluating || countdown !== null}
                onClick={handleStartPractice}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-2xs cursor-pointer active:scale-98 disabled:opacity-50 transition-all"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>
                  {evaluation
                    ? "Ulangi Ucapkan & Rekam"
                    : "Mulai Ucapkan & Rekam"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-2xs cursor-pointer active:scale-98 transition-all"
              >
                <Square className="w-4 h-4 fill-white shrink-0" />
                <span>Selesai &amp; Nilai Ucapan</span>
              </button>
            )}
          </div>
        </div>

        {/* ================================================================= */}
        {/* RIGHT COLUMN (Col 5): UNIFIED LIP GUIDE & AI EVALUATION PANEL     */}
        {/* ================================================================= */}
        <div
          ref={evaluationPanelRef}
          className="lg:col-span-5 flex flex-col gap-3.5"
        >
          {/* STATE 1: EVALUATING */}
          {isEvaluating && (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-6 border border-slate-200 shadow-2xs flex flex-col items-center text-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 animate-spin">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Menilai Artikulasi &amp; Ucapan Murid...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mencocokkan kejernihan bunyi rekaman dan bentuk bibir untuk &ldquo;{activePrompt.teks}&rdquo;.
              </p>
            </div>
          )}

          {/* ERROR NOTICE */}
          {evalError && !isEvaluating && (
            <div className="bg-rose-50 rounded-2xl p-4 border border-rose-200 flex items-start gap-3 text-rose-950">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-black text-sm">Rekaman Belum Dapat Dinilai</p>
                <p className="font-medium leading-relaxed">{evalError}</p>
              </div>
            </div>
          )}

          {/* STATE 2: UNIFIED AI EVALUATION RESULT */}
          {evaluation && !isEvaluating ? (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-2xs flex flex-col gap-4 animate-fadeIn">
              {/* Score & Verdict Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    {evaluation.skor_akhir >= 80 ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : evaluation.skor_akhir >= 55 ? (
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      {evaluation.predikat}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    {stageLabel} ·{" "}
                    {evaluation.is_benar
                      ? "Ucapan Sudah Tepat"
                      : "Perhatikan Panduan Bibir"}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-slate-900">
                    {evaluation.skor_akhir}%
                  </div>
                  <div className="flex items-center justify-end gap-0.5 mt-0.5">
                    {[1, 2, 3].map((st) => (
                      <Star
                        key={st}
                        className={`w-3.5 h-3.5 ${
                          st <= (evaluation.bintang || 1)
                            ? "text-amber-400 fill-amber-400"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Target vs Detected Speech Comparison */}
              <div className="grid grid-cols-1 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="block text-[11px] font-bold text-slate-500">
                    Target Bacaan:
                  </span>
                  <p className="text-sm sm:text-base font-black text-slate-900 mt-0.5 tracking-wide">
                    {evaluation.teks_target}
                  </p>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    evaluation.is_benar
                      ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                      : evaluation.skor_akhir >= 55
                      ? "bg-amber-50/70 border-amber-300 text-amber-950"
                      : "bg-rose-50/70 border-rose-300 text-rose-950"
                  }`}
                >
                  <span className="block text-[11px] font-bold opacity-80">
                    Ucapan Murid yang Terdeteksi:
                  </span>
                  <p className="text-sm sm:text-base font-black mt-0.5 tracking-wide">
                    &ldquo;{evaluation.transkripsi_ucapan_murid}&rdquo;
                  </p>
                </div>
              </div>

              {/* Per-Word Breakdown (shown when practicing 2+ words) */}
              {(evaluation.perbandingan_kata || []).length > 1 && (
                <div className="space-y-2">
                  <span className="block text-xs font-black text-slate-900">
                    Rincian per Kata (Klik kata untuk panduan bibir):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {evaluation.perbandingan_kata.map((item, idx) => {
                      const isSelected = inspectedWordIndex === idx;
                      const isCorrect = item.status_kata === "benar";
                      const isClose = item.status_kata === "mendekati";

                      return (
                        <button
                          key={`${item.kata_target}-${idx}`}
                          type="button"
                          onClick={() => {
                            setInspectedWordIndex(idx);
                            speakWordIndonesian(item.kata_target);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5 ${
                            isSelected ? "ring-2 ring-teal-600 " : ""
                          }${
                            isCorrect
                              ? "bg-emerald-50/60 border-emerald-200 text-emerald-950"
                              : isClose
                              ? "bg-amber-50/70 border-amber-200 text-amber-950"
                              : "bg-rose-50/70 border-rose-200 text-rose-950"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-black text-xs sm:text-sm">
                              {item.kata_target}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-black">
                              {isCorrect ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Benar</span>
                                </>
                              ) : isClose ? (
                                <>
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Mendekati</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                  <span>Perbaiki</span>
                                </>
                              )}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold opacity-85 truncate">
                            Terdengar: <strong>{item.ucapan_terdeteksi || "-"}</strong>
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Visual Mouth Shape + SIBI Initial Sign + Specific Advice */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <MouthShapeSvg
                  shapeType={activeMouthShapeType}
                  className="w-14 h-14 shrink-0"
                />
                <div className="w-11 h-11 rounded-xl bg-amber-100/70 border border-amber-200 flex items-center justify-center shrink-0">
                  <SignHandSvg letter={activeReferenceChar} className="w-9 h-9" />
                </div>
                <div className="text-xs space-y-1 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <strong className="font-black text-slate-900 truncate">
                      {inspectedAssessment?.kata_target || activePrompt.teks}
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        speakWordIndonesian(
                          inspectedAssessment?.kata_target || activePrompt.teks
                        )
                      }
                      className="text-teal-700 hover:underline font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Dengar</span>
                    </button>
                  </div>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    {inspectedAssessment?.saran_kata || evaluation.saran_artikulasi}
                  </p>
                </div>
              </div>

              {/* Overall Summary */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs leading-relaxed">
                <p className="text-slate-800 font-semibold">
                  <strong className="text-slate-950 font-black">Evaluasi: </strong>
                  {evaluation.ringkasan_penilaian}
                </p>
                <p className="text-slate-600">
                  <strong className="text-teal-800 font-black">
                    Saran Artikulasi:{" "}
                  </strong>
                  {evaluation.saran_artikulasi}
                </p>
              </div>

              {/* Retry / Next Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleStartPractice}
                  className="flex-1 min-h-[42px] py-2 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Latih Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextItem}
                  className="flex-1 min-h-[42px] py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Materi Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {/* STATE 3: COMPACT ARTICULATION & LIP GUIDE (Before Recording) */}
          {!evaluation && !isEvaluating && (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-2xs flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Smile className="w-4 h-4 sm:w-5 sm:h-5 text-teal-700" />
                  <h3 className="text-sm sm:text-base font-black text-slate-900">
                    Panduan Bibir &amp; Artikulasi
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  Huruf Awal {activeReferenceChar}
                </span>
              </div>

              {/* Visual Lip + Object Photo / SIBI Sign Row */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                {activePhotoUrl && (
                  <img
                    src={activePhotoUrl}
                    alt={activePrompt.teks}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                )}
                <MouthShapeSvg
                  shapeType={activeMouthShapeType}
                  title={guideReferenceLetter.lip_shape_name}
                  className="w-16 h-16 sm:w-20 sm:h-20 shrink-0"
                  isSpeaking={
                    isPreviewingTTS || isRecording || isPlayingFamilyDrill
                  }
                />
                {!activePhotoUrl && (
                  <div className="w-14 h-14 rounded-xl bg-amber-100/70 border border-amber-200 flex items-center justify-center shrink-0">
                    <SignHandSvg
                      letter={activeReferenceChar}
                      className="w-11 h-11"
                    />
                  </div>
                )}
                <div className="space-y-1 text-xs min-w-0 flex-1">
                  <p className="font-black text-slate-900">
                    Suku Kata:{" "}
                    <span className="text-teal-800">{activePrompt.suku_kata}</span>
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    {activePrompt.fokus_artikulasi}
                  </p>
                </div>
              </div>

              {/* Tactile & Lip Guidance */}
              <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                <p>
                  <strong className="text-slate-900 font-black">
                    Gerak Bibir &amp; Leher:{" "}
                  </strong>
                  {stage === "SukuKata" && !activeCustomItem
                    ? activeSyllableItem.panduan_terapi_detail
                    : activePrompt.panduan_bibir}
                </p>

                {stage === "SukuKata" && !activeCustomItem ? (
                  <div className="pt-1 space-y-2">
                    <p className="text-slate-600">
                      <strong className="text-slate-900 font-bold">
                        Tips Raba Getaran:{" "}
                      </strong>
                      {activeSyllableItem.tips_sensorik_tuli} (
                      {activeSyllableItem.getaran_leher
                        ? "Leher Bergetar"
                        : "Tanpa Getaran Leher"}
                      )
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span className="text-[11px] font-bold text-slate-500">
                        Contoh Kata:
                      </span>
                      {activeSyllableItem.contoh_kata.map((contoh) => (
                        <button
                          key={contoh}
                          type="button"
                          onClick={() => {
                            triggerHaptic(20);
                            playPopSound();
                            const wordUpper = contoh.toUpperCase();
                            setStage("Dasar");
                            setActiveCustomItem({
                              id: `contoh-${wordUpper.toLowerCase()}`,
                              level: "Dasar",
                              teks: wordUpper,
                              suku_kata: splitIndonesianSyllables(wordUpper),
                              fokus_artikulasi: `Contoh kata berawalan suku kata ${activeSyllableItem.suku_kata}.`,
                              panduan_bibir: activeSyllableItem.panduan_bibir_ringkas,
                              durasi_rekomendasi_detik: 3,
                            });
                            resetPracticeFeedback();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-800 hover:text-teal-900 border border-slate-200 text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          {contoh}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-600">
                    Tekan <strong>Mulai Ucapkan &amp; Rekam</strong>, ikuti sorotan pada layar cermin, lalu tekan <strong>Selesai &amp; Nilai Ucapan</strong>.
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Tercatat otomatis di Rapor &amp; Sertifikat</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-700">
                  ~{activePrompt.durasi_rekomendasi_detik}d
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
