import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Upload,
  PenTool,
  RotateCcw,
  Check,
  Image as ImageIcon,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { triggerHaptic, playPopSound, playSuccessSound } from "../utils/audioUtils";

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: "guru" | "developer";
  title: string;
  currentSignatureUrl: string | null;
  onSaveSignature: (signatureDataUrl: string | null) => Promise<void> | void;
}

export const SignaturePadModal: React.FC<SignaturePadModalProps> = ({
  isOpen,
  onClose,
  target,
  title,
  currentSignatureUrl,
  onSaveSignature,
}) => {
  const [activeTab, setActiveTab] = useState<"upload" | "draw">("upload");
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentSignatureUrl);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync current signature when modal opens
  useEffect(() => {
    if (isOpen) {
      setPreviewUrl(currentSignatureUrl);
      setHasDrawn(false);
    }
  }, [isOpen, currentSignatureUrl]);

  // Setup drawing canvas
  useEffect(() => {
    if (activeTab === "draw" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#162B54";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, [activeTab]);

  if (!isOpen) return null;

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Mohon pilih file gambar (PNG, JPG, atau WEBP)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const dataUrl = loadEvent.target?.result as string;
      if (dataUrl) {
        setPreviewUrl(dataUrl);
        triggerHaptic(20);
        playPopSound();
      }
    };
    reader.readAsDataURL(file);
  };

  // Canvas drawing handlers
  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    setIsDrawing(true);
    setHasDrawn(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    ctx.beginPath();
    ctx.moveTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    ctx.lineTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    triggerHaptic(15);
    playPopSound();
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      triggerHaptic(30);

      let finalUrl = previewUrl;
      if (activeTab === "draw" && canvasRef.current && hasDrawn) {
        finalUrl = canvasRef.current.toDataURL("image/png");
      }

      await onSaveSignature(finalUrl);
      playSuccessSound();
      onClose();
    } catch (err: any) {
      alert("Gagal menyimpan tanda tangan: " + err?.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetSignature = async () => {
    if (confirm("Hapus tanda tangan ini dan kembalikan ke format default?")) {
      setPreviewUrl(null);
      await onSaveSignature(null);
      playPopSound();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-slate-700 rounded-3xl max-w-lg w-full shadow-2xl text-slate-100 flex flex-col overflow-hidden my-auto">
        {/* HEADER */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs font-black">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">{title}</h3>
              <p className="text-[11px] text-slate-400">
                Tanda tangan akan otomatis muncul resmi di sertifikat kelulusan.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TAB TOGGLE: UPLOAD FILE vs DRAW ONLINE */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 p-1 bg-slate-950 border border-slate-800 rounded-2xl text-xs font-black">
            <button
              onClick={() => setActiveTab("upload")}
              className={`py-2 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "upload"
                  ? "bg-blue-600 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah File (Scan/Foto)</span>
            </button>

            <button
              onClick={() => setActiveTab("draw")}
              className={`py-2 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "draw"
                  ? "bg-blue-600 text-white shadow-md"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Tanda Tangan Langsung</span>
            </button>
          </div>

          {/* TAB 1: UPLOAD FILE */}
          {activeTab === "upload" && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-6 border-2 border-dashed border-slate-700 hover:border-blue-500 rounded-2xl bg-slate-950/60 text-center space-y-2 cursor-pointer transition-all group"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    Klik untuk memilih file tanda tangan digital
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Mendukung PNG transparan, JPG, atau WEBP (Maks 5 MB)
                  </p>
                </div>
              </div>

              {/* CURRENT PREVIEW BOX */}
              {previewUrl && (
                <div className="p-3 bg-white rounded-2xl border-2 border-slate-300 space-y-1.5 text-center">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Pratinjau Tanda Tangan:
                  </p>
                  <div className="h-24 flex items-center justify-center p-2 bg-[#FFFDF9] rounded-xl border border-slate-200">
                    <img
                      src={previewUrl}
                      alt="Tanda Tangan"
                      className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                    />
                  </div>
                  <p className="text-[10px] text-emerald-700 font-bold flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Siap disematkan pada sertifikat resmi</span>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DRAW DIRECTLY ON CANVAS */}
          {activeTab === "draw" && (
            <div className="space-y-3">
              <div className="relative bg-[#FFFDF9] rounded-2xl border-2 border-slate-300 p-2 overflow-hidden shadow-inner">
                <canvas
                  ref={canvasRef}
                  width={460}
                  height={180}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-44 cursor-crosshair touch-none rounded-xl"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, #f1f5f9 1px, transparent 1px), linear-gradient(to bottom, #f1f5f9 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                />
                {!hasDrawn && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-400 space-y-1">
                    <PenTool className="w-5 h-5 opacity-40" />
                    <p className="text-xs font-serif italic">
                      Goreskan tanda tangan Anda di sini menggunakan mouse, layar sentuh, atau stylus
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Bersihkan / Ulangi</span>
                </button>
                <span className="text-[11px] text-slate-400">Tinta Resmi: Biru Gelap</span>
              </div>
            </div>
          )}
        </div>

        {/* MODAL ACTIONS */}
        <div className="px-5 py-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
          {currentSignatureUrl ? (
            <button
              type="button"
              onClick={handleResetSignature}
              className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Tanda Tangan</span>
            </button>
          ) : (
            <div></div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || (activeTab === "draw" && !hasDrawn && !previewUrl)}
              className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? "Menyimpan..." : "Gunakan Tanda Tangan Ini"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
