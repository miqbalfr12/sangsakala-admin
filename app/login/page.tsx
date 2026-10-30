"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldCheck, Lock, ArrowRight, Delete, X, Terminal, Sparkles } from "lucide-react";
import { setStoredToken } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function LoginPage() {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyPress = useCallback((num: string) => {
    setPin((prev) => (prev.length < 6 ? prev + num : prev));
  }, []);

  const handleDelete = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setPin("");
  }, []);

  const handleSubmit = useCallback(async (currentPin?: string) => {
    const pinToSubmit = currentPin || pin;
    if (!pinToSubmit || pinToSubmit.length < 4) {
      toast.error("PIN minimal 4 digit dan maksimal 6 digit");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinToSubmit }),
      });

      const data = await res.json();
      if (data.success && data.accessToken) {
        setStoredToken(data.accessToken, data.user.role, data.user.name);
        toast.success(`Akses Diterima: ${data.user.name}`);
        window.location.href = "/";
      } else {
        toast.error(data.message || "PIN tidak valid atau ditolak");
        setPin("");
      }
    } catch (err: any) {
      toast.error("Gagal terhubung ke server autentikasi");
    } finally {
      setLoading(false);
    }
  }, [pin]);

  // Listener Keyboard Fisik: Memungkinkan input angka (0-9), Backspace, Escape, dan Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Abaikan jika fokus pada input text lain jika ada
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleDelete();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleClear();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (pin.length >= 4 && !loading) {
          handleSubmit();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyPress, handleDelete, handleClear, handleSubmit, pin, loading]);

  // Auto-submit saat tepat 6 digit dimasukkan
  useEffect(() => {
    if (pin.length === 6 && !loading) {
      const timer = setTimeout(() => {
        handleSubmit(pin);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [pin, loading, handleSubmit]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#07090e] px-4 relative overflow-hidden select-none font-sans">
      {/* ── BACKGROUND TACTICAL HUD LAYER ── */}
      <div className="fixed inset-0 pointer-events-none">
        {/* Tactical Grid */}
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Tactical Glow Orbs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#FF4655]/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-red-600/5 blur-[100px] rounded-full pointer-events-none" />

        {/* Corner Crosshairs */}
        <div className="absolute top-6 left-6 text-white/15 font-mono text-lg">+</div>
        <div className="absolute top-6 right-6 text-white/15 font-mono text-lg">+</div>
        <div className="absolute bottom-6 left-6 text-white/15 font-mono text-lg">+</div>
        <div className="absolute bottom-6 right-6 text-white/15 font-mono text-lg">+</div>

        {/* Giant Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[16vw] font-black tracking-widest text-white/[0.012] uppercase whitespace-nowrap pointer-events-none">
          SANGSAKALA
        </div>
      </div>

      {/* ── CARD LOGIN (VALORANT/TACTICAL SANGSAKALA STYLE) ── */}
      <div className="w-full max-w-sm sm:max-w-md relative z-10">
        <div className="relative bg-[#0d121c]/90 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {/* Top Decorative Line */}
          <div className="absolute top-0 left-8 right-8 h-[2px] bg-gradient-to-r from-transparent via-[#FF4655] to-transparent" />

          {/* Header Portal */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative mb-3">
              <div className="w-14 h-14 rounded-xl bg-[#FF4655]/10 border border-[#FF4655]/30 flex items-center justify-center text-[#FF4655] shadow-lg shadow-[#FF4655]/20">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#0d121c] animate-pulse" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono tracking-widest text-slate-400 uppercase mb-1.5">
              <Terminal className="w-3 h-3 text-[#FF4655]" />
              SECURE_AUTH // V2.0
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">IT Admin Portal</h1>
            <p className="text-xs text-slate-400 mt-0.5">Sangsakala Tournament Management</p>
          </div>

          {/* PIN Slots (Mendukung 4 s/d 6 digit) */}
          <div className="mb-6">
            <div className="flex justify-center items-center gap-2 sm:gap-2.5 mb-2">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const isFilled = pin.length > idx;
                const isCurrent = pin.length === idx;
                return (
                  <div
                    key={idx}
                    className={`relative w-10 sm:w-12 h-12 sm:h-14 rounded-lg flex items-center justify-center text-xl font-mono font-bold transition-all duration-150 ${
                      isFilled
                        ? "border border-[#FF4655] bg-[#FF4655]/15 text-white shadow-md shadow-[#FF4655]/25 scale-105"
                        : isCurrent
                        ? "border border-white/40 bg-white/5 text-white animate-pulse"
                        : "border border-white/10 bg-black/30 text-transparent"
                    }`}
                  >
                    {isFilled ? (
                      <span className="w-3 h-3 rounded-full bg-[#FF4655] shadow-[0_0_8px_#FF4655]" />
                    ) : (
                      <span className="text-white/20 text-xs font-mono">{idx + 1}</span>
                    )}

                    {/* Indicator minimum threshold */}
                    {idx === 3 && (
                      <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-500/60" title="Batas Minimal PIN (4 Digit)" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between px-2 text-[11px] font-mono text-slate-400 mt-2">
              <span className="flex items-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${pin.length >= 4 ? "bg-emerald-400" : "bg-slate-600"}`} />
                {pin.length < 4 ? `Kurang ${4 - pin.length} digit` : "Siap Masuk (4-6 Digit)"}
              </span>
              <span className="text-slate-500">Keyboard Aktif [0-9]</span>
            </div>
          </div>

          {/* Tactical Keypad */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mb-5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleKeyPress(num)}
                disabled={loading}
                className="h-12 sm:h-13 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] active:bg-[#FF4655]/20 active:scale-95 text-white font-bold text-lg border border-white/5 hover:border-white/15 transition-all flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={handleClear}
              disabled={loading || pin.length === 0}
              className="h-12 sm:h-13 rounded-lg bg-white/[0.02] hover:bg-red-500/10 active:scale-95 text-[11px] font-mono font-bold tracking-wider text-slate-400 hover:text-red-400 border border-white/5 transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <X className="w-3.5 h-3.5" />
              CLEAR
            </button>

            <button
              type="button"
              onClick={() => handleKeyPress("0")}
              disabled={loading}
              className="h-12 sm:h-13 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] active:bg-[#FF4655]/20 active:scale-95 text-white font-bold text-lg border border-white/5 hover:border-white/15 transition-all flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleDelete}
              disabled={loading || pin.length === 0}
              className="h-12 sm:h-13 rounded-lg bg-white/[0.02] hover:bg-white/[0.08] active:scale-95 text-slate-300 hover:text-white border border-white/5 transition-all flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={loading || pin.length < 4}
            className="w-full h-12 rounded-lg bg-[#FF4655] hover:bg-[#e03444] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-[#FF4655]/25 transition-all cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2 font-mono">
                <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                MEMVERIFIKASI...
              </span>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>OTORISASI MASUK</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </>
            )}
          </button>

          {/* Footer Guide */}
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>Tekan [Enter] untuk submit</span>
            <span>[Esc] bersihkan</span>
          </div>
        </div>
      </div>
    </div>
  );
}
