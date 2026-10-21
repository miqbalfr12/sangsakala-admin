"use client";

import React, { useRef } from "react";
import { Eye, X, Upload } from "lucide-react";
import { BuktiModalState } from "./types";

interface PaymentProofModalProps {
  buktiModal: BuktiModalState;
  onClose: () => void;
  getPhotoUrl: (url?: string) => string;
  handleUploadBukti: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploadingBukti: boolean;
}

export function PaymentProofModal({
  buktiModal,
  onClose,
  getPhotoUrl,
  handleUploadBukti,
  uploadingBukti,
}: PaymentProofModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!buktiModal.isOpen || !buktiModal.participant) return null;

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>Bukti Pembayaran</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {buktiModal.participant.name} ({buktiModal.participant.uniqueId}) • Order ID:{" "}
              <span className="font-mono text-cyan-300">{buktiModal.participant.orderId}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            disabled={uploadingBukti}
            onChange={handleUploadBukti}
            className="hidden"
          />

          {buktiModal.currentUrl ? (
            <div className="space-y-3">
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center min-h-[240px] max-h-[50vh] p-2">
                <img
                  src={getPhotoUrl(buktiModal.currentUrl)}
                  alt="Bukti Transfer"
                  className="max-h-full max-w-full object-contain rounded-lg shadow-md"
                  onError={(e) => {
                    (e.target as any).src =
                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E";
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <a
                  href={getPhotoUrl(buktiModal.currentUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-400 hover:text-cyan-300 underline font-mono flex items-center gap-1"
                >
                  Buka Gambar di Tab Baru &rarr;
                </a>

                <button
                  type="button"
                  disabled={uploadingBukti}
                  onClick={triggerFileInput}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingBukti ? "Mengunggah..." : "Ganti Bukti Bayar"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center space-y-3 rounded-xl border border-dashed border-slate-800 bg-slate-950/40">
              <p className="text-sm text-slate-400">Belum ada bukti pembayaran yang diunggah.</p>
              <button
                type="button"
                disabled={uploadingBukti}
                onClick={triggerFileInput}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-950/50 transition-all cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>{uploadingBukti ? "Mengunggah..." : "Unggah Bukti Bayar Sekarang"}</span>
              </button>
            </div>
          )}

          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3 text-[11px] text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">Catatan Panitia:</p>
            <p>
              Format file gambar (JPG, PNG, WEBP). Bukti akan disimpan dan terhubung dengan Order{" "}
              {buktiModal.participant.orderId}.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
