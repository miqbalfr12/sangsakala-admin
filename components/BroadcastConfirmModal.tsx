"use client";

import React, { useState, useEffect } from "react";
import {
  Send,
  X,
  MessageSquare,
  Copy,
  Check,
  Clock,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { fetchApi } from "@/lib/api";
import { generateBroadcastMessage, getWibTimePlusMinutes } from "@/lib/broadcastTemplates";

export interface BroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId?: string;
  categoryName?: string;
  categorySlug?: string;
  actionType: string;
  actionTitle?: string;
  stage?: "KUALIFIKASI" | "ELIMINASI" | "ADUAN";
  defaultTarget?: string;
  scoreViewerBaseUrl?: string;
  eventName?: string;
  onSuccess?: () => void;
}

export default function BroadcastConfirmModal({
  isOpen,
  onClose,
  categoryId,
  categoryName = "Semua Kategori",
  categorySlug = "",
  actionType,
  actionTitle = "Broadcast WhatsApp",
  stage = "KUALIFIKASI",
  defaultTarget = "120363428232704501@g.us",
  scoreViewerBaseUrl,
  eventName: propEventName,
  onSuccess,
}: BroadcastModalProps) {
  const [targetNumber, setTargetNumber] = useState(defaultTarget);
  const [message, setMessage] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loadedConfig, setLoadedConfig] = useState<{
    target: string;
    scoreUrl: string;
    eventName: string;
  }>({
    target: defaultTarget,
    scoreUrl: scoreViewerBaseUrl || "",
    eventName: propEventName || "",
  });

  // Fetch configured broadcast target, score viewer base URL, and event name from API
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    async function fetchConfig() {
      try {
        const res = await fetchApi("/admin/broadcast/config");
        if (res?.success && res.config && isMounted) {
          const target = res.config.whatsappBroadcastTarget || defaultTarget;
          const scoreUrl = res.config.whatsappScoreViewerBaseUrl || scoreViewerBaseUrl || "";
          const eventName = res.eventName || propEventName || "Turnamen Panahan";

          setLoadedConfig({ target, scoreUrl, eventName });
          setTargetNumber(target);

          const generated = generateBroadcastMessage({
            actionType,
            categoryName,
            categorySlug,
            stageName: stage === "ELIMINASI" ? "Eliminasi" : stage === "ADUAN" ? "Aduan 1v1" : "Kualifikasi",
            scoreViewerBaseUrl: scoreUrl,
            durationMinutes,
            eventName,
          });
          setMessage(generated);
          return;
        }
      } catch (err) {
        // Fallback to local params
      }

      if (isMounted) {
        setTargetNumber(defaultTarget);
        const generated = generateBroadcastMessage({
          actionType,
          categoryName,
          categorySlug,
          stageName: stage === "ELIMINASI" ? "Eliminasi" : stage === "ADUAN" ? "Aduan 1v1" : "Kualifikasi",
          scoreViewerBaseUrl,
          durationMinutes,
          eventName: propEventName,
        });
        setMessage(generated);
      }
    }

    fetchConfig();
    return () => {
      isMounted = false;
    };
  }, [isOpen, actionType, categoryName, categorySlug, stage, defaultTarget, scoreViewerBaseUrl, propEventName]);

  // Update template if duration minutes changes
  useEffect(() => {
    if (isOpen && actionType === "open_sanggah") {
      const generated = generateBroadcastMessage({
        actionType,
        categoryName,
        categorySlug,
        stageName: stage === "ELIMINASI" ? "Eliminasi" : stage === "ADUAN" ? "Aduan 1v1" : "Kualifikasi",
        scoreViewerBaseUrl: loadedConfig.scoreUrl || scoreViewerBaseUrl,
        durationMinutes,
        eventName: loadedConfig.eventName || propEventName,
      });
      setMessage(generated);
    }
  }, [durationMinutes]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    toast.success("Pesan berhasil disalin ke clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSend = async () => {
    if (!targetNumber.trim()) {
      toast.error("Nomor / Group ID WhatsApp tujuan wajib diisi!");
      return;
    }
    if (!message.trim()) {
      toast.error("Pesan WhatsApp tidak boleh kosong!");
      return;
    }

    setSending(true);
    try {
      const res = await fetchApi("/admin/broadcast/stage-event", {
        method: "POST",
        body: JSON.stringify({
          categoryId,
          actionType,
          stage,
          targetNumber: targetNumber.trim(),
          customMessage: message.trim(),
          durationMinutes,
          scoreViewerBaseUrl: loadedConfig.scoreUrl || scoreViewerBaseUrl,
        }),
      });

      if (res.success) {
        toast.success(res.message || "Pesan WhatsApp berhasil dikirim!");
        onSuccess?.();
        onClose();
      } else {
        toast.error(res.message || "Gagal mengirim broadcast WhatsApp");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan koneksi saat mengirim broadcast");
    } finally {
      setSending(false);
    }
  };

  const isGroup = targetNumber.trim().endsWith("@g.us");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>{actionTitle}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono border border-slate-700">
                  {stage}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Kategori: <strong className="text-slate-200">{categoryName}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Target Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-300 flex items-center gap-1.5">
                <span>🎯 Tujuan Broadcast WhatsApp</span>
                {isGroup && (
                  <span className="text-[10px] px-1.5 py-0.2 bg-emerald-950 text-emerald-400 rounded border border-emerald-800/60 font-mono">
                    WhatsApp Group
                  </span>
                )}
              </label>
              <span className="text-[11px] text-slate-500 font-mono">
                Bisa ID Grup (@g.us) / No. HP
              </span>
            </div>
            <input
              type="text"
              value={targetNumber}
              onChange={(e) => setTargetNumber(e.target.value)}
              placeholder="Contoh: 120363427406135898@g.us atau 08123456789"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all text-xs"
            />
          </div>

          {/* If open_sanggah, show duration control */}
          {actionType === "open_sanggah" && (
            <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Durasi Masa Sanggah:
                </span>
                <span className="text-xs font-mono font-bold text-amber-400">
                  {durationMinutes} Menit (s.d. {getWibTimePlusMinutes(durationMinutes)} WIB)
                </span>
              </div>
              <div className="flex gap-2">
                {[15, 20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMinutes(m)}
                    className={`flex-1 py-1 rounded-lg text-xs font-bold transition-all border ${
                      durationMinutes === m
                        ? "bg-amber-500 text-slate-950 border-amber-400 shadow-sm"
                        : "bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800"
                    }`}
                  >
                    {m} Mnt
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message Preview & Editor */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-300 flex items-center gap-1.5">
                <span>📝 Pratinjau & Edit Teks Pesan</span>
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "Tersalin" : "Salin Teks"}</span>
              </button>
            </div>
            <div className="relative">
              <textarea
                rows={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-slate-200 font-mono text-[11px] leading-relaxed focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all resize-y"
                placeholder="Ketik pesan broadcast..."
              />
            </div>
          </div>

          <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3 flex items-start gap-2 text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] leading-normal">
              Pesan akan dikirim langsung via WhatsApp Bot ke nomor/grup tujuan dan dicatat di riwayat audit log aktivitas panitia.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
          >
            <Send className={`w-3.5 h-3.5 ${sending ? "animate-spin" : ""}`} />
            <span>{sending ? "Mengirim Pesan..." : "Kirim Pesan Sekarang"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
