"use client";

import React from "react";
import { Clock, Search, Eye, Edit3, CheckCircle2, UserCheck } from "lucide-react";
import { QueueItem } from "./types";

interface QueueSidebarProps {
  filteredQueueItems: QueueItem[];
  loadingQueue: boolean;
  queueStatus: string;
  setQueueStatus: (status: string) => void;
  queueSearchQuery: string;
  setQueueSearchQuery: (q: string) => void;
  getPhotoUrl: (url?: string) => string;
  onOpenScorecardForQueueItem: (item: QueueItem) => void;
}

export function QueueSidebar({
  filteredQueueItems,
  loadingQueue,
  queueStatus,
  setQueueStatus,
  queueSearchQuery,
  setQueueSearchQuery,
  getPhotoUrl,
  onOpenScorecardForQueueItem,
}: QueueSidebarProps) {
  return (
    <div className="lg:col-span-5 space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="font-bold text-white text-sm">Antrean Scorecard Runner</h2>
            <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
              {filteredQueueItems.length}
            </span>
          </div>
          <select
            value={queueStatus}
            onChange={(e) => setQueueStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-300"
          >
            <option value="ALL">Semua</option>
            <option value="PENDING">Pending</option>
            <option value="DONE">Selesai (Done)</option>
          </select>
        </div>

        {/* Input Pencarian Antrean */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama atlet, ID, atau runner..."
            value={queueSearchQuery}
            onChange={(e) => setQueueSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
          {queueSearchQuery && (
            <button
              type="button"
              onClick={() => setQueueSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 max-h-[750px] overflow-y-auto pr-1">
        {loadingQueue ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
            Memuat antrean...
          </div>
        ) : filteredQueueItems.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
            {queueSearchQuery
              ? `Tidak ada antrean yang cocok dengan pencarian "${queueSearchQuery}".`
              : "Tidak ada antrean scorecard saat ini."}
          </div>
        ) : (
          filteredQueueItems.map((item) => {
            const photo = getPhotoUrl(item.photoUrl || item["URL Foto"]);
            const dataEntryName =
              item["Data-Entry"] || item.dataEntryName || (item as any).data_entry_name || "";
            const hasDataEntry = Boolean(
              dataEntryName && dataEntryName !== "-" && dataEntryName !== ""
            );

            return (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex gap-3 shadow-md hover:border-slate-700 transition-all"
              >
                {/* Thumbnail Foto Scorecard */}
                {photo ? (
                  <button
                    type="button"
                    onClick={() => onOpenScorecardForQueueItem(item)}
                    title="Klik untuk membuka validasi skor & foto"
                    className="w-16 h-20 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 relative group text-left cursor-pointer focus:outline-none focus:ring-1 focus:ring-red-500"
                  >
                    <img
                      src={photo}
                      alt="Scorecard"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Eye className="w-5 h-5 text-white drop-shadow" />
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenScorecardForQueueItem(item)}
                    className="w-16 h-20 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 flex flex-col items-center justify-center text-[10px] text-slate-500 flex-shrink-0 cursor-pointer"
                    title="Buka validasi skor"
                  >
                    <Edit3 className="w-4 h-4 mb-1 text-slate-600" />
                    <span>No Photo</span>
                  </button>
                )}

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-red-400">
                        {item["ID Peserta"] || item.uniqueId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.Status === "DONE" || item.status === "DONE" ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" />
                            DONE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            <Clock className="w-3 h-3" />
                            PENDING
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenScorecardForQueueItem(item)}
                          className="px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Buka modal validasi skor"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Validasi</span>
                        </button>
                      </div>
                    </div>

                    <h4
                      onClick={() => onOpenScorecardForQueueItem(item)}
                      className="font-semibold text-white text-sm truncate mt-0.5 hover:text-amber-400 cursor-pointer transition-colors"
                    >
                      {item["Nama Peserta"] || item.participantName}
                    </h4>
                    <p className="text-xs text-slate-400 truncate">
                      {item.Tahapan || item.tahapan}
                    </p>
                  </div>

                  {/* Footer Info: Runner & Data-Entry */}
                  <div className="pt-2 border-t border-slate-800/60 flex flex-col gap-1 text-[11px] text-slate-500">
                    <div className="flex items-center justify-between">
                      <span>
                        Runner:{" "}
                        <strong className="text-slate-300">
                          {item.Runner || item.runnerName}
                        </strong>
                      </span>
                      <span>{item.Timestamp || ""}</span>
                    </div>
                    {hasDataEntry && (
                      <div className="flex items-center gap-1 text-emerald-400/90 font-medium">
                        <UserCheck className="w-3 h-3" />
                        <span>
                          Entry: <strong>{dataEntryName}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
