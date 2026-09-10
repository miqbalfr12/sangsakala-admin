"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Shield, Lock, ArrowRight, ArrowLeft } from "lucide-react";
import { setStoredToken } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function LoginPage() {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + num);
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin("");
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pin) {
      toast.error("Silakan masukkan PIN");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });

      const data = await res.json();
      if (data.success && data.accessToken) {
        setStoredToken(data.accessToken, data.user.role, data.user.name);
        toast.success(`Selamat datang, ${data.user.name}!`);
        window.location.href = "/";
      } else {
        toast.error(data.message || "PIN tidak valid atau ditolak");
        setPin("");
      }
    } catch (err: any) {
      toast.error("Gagal terhubung ke server API");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
        {/* Decorative Top Banner */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 via-amber-500 to-red-600" />

        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500 mb-4 shadow-inner">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">IT Admin Portal</h1>
          <p className="text-sm text-slate-400 mt-1">Sangsakala Tournament Management</p>
        </div>

        {/* PIN Display */}
        <div className="mb-6">
          <div className="flex justify-center gap-3 mb-2">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`w-11 h-13 rounded-xl border-2 flex items-center justify-center text-xl font-mono font-bold transition-all ${
                  pin[idx]
                    ? "border-red-500 bg-red-500/10 text-white shadow-md shadow-red-500/20"
                    : "border-slate-700 bg-slate-950 text-slate-500"
                }`}
              >
                {pin[idx] ? "•" : ""}
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500">Masukkan 6 digit PIN Panitia atau Master PIN</p>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleKeyPress(num)}
              className="h-14 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-bold text-xl border border-slate-700/60 transition-all flex items-center justify-center"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-14 rounded-xl bg-slate-800/40 hover:bg-slate-800 text-xs font-semibold text-slate-400 border border-slate-700/40 transition-all flex items-center justify-center"
          >
            HAPUS
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress("0")}
            className="h-14 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-bold text-xl border border-slate-700/60 transition-all flex items-center justify-center"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="h-14 rounded-xl bg-slate-800/40 hover:bg-slate-800 text-slate-300 border border-slate-700/40 transition-all flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={loading || pin.length < 4}
          className="w-full h-13 rounded-xl bg-red-600 hover:bg-red-500 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-600/30 transition-all"
        >
          {loading ? (
            <span className="animate-pulse">Memverifikasi...</span>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Masuk Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
