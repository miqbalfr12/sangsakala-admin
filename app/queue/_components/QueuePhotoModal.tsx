"use client";

import React from "react";
import { Camera, X, ExternalLink } from "lucide-react";

interface QueuePhotoModalProps {
  previewPhoto: { url: string; title: string } | null;
  onClose: () => void;
}

export function QueuePhotoModal({ previewPhoto, onClose }: QueuePhotoModalProps) {
  if (!previewPhoto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-red-500" />
            <h3 className="font-bold text-white text-sm truncate">{previewPhoto.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 flex items-center justify-center bg-black/50 overflow-auto flex-1 min-h-[300px]">
          <img
            src={previewPhoto.url}
            alt={previewPhoto.title}
            className="max-h-[75vh] w-auto max-w-full object-contain rounded-lg shadow-lg"
          />
        </div>
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span>Klik di luar gambar atau tombol silang untuk menutup</span>
          <a
            href={previewPhoto.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold"
          >
            <span>Buka Ukuran Asli</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
