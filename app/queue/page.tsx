"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trophy,
  ExternalLink,
  Target,
} from "lucide-react";
import { toast } from "sonner";

export default function QueuePage() {
  const [queueItems, setQueueItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [rankings, setRankings] = useState<any[]>([]);
  const [queueStatus, setQueueStatus] = useState("ALL");
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingRankings, setLoadingRankings] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        setCategories(res.categories);
        if (!selectedCatId && res.categories.length > 0) {
          setSelectedCatId(res.categories[0].id);
        }
      }
    } catch (err: any) {
      toast.error("Gagal memuat kategori");
    }
  };

  const loadQueue = async () => {
    setLoadingQueue(true);
    try {
      const res = await fetchApi(`/queue?status=${queueStatus}`);
      if (res.success) {
        setQueueItems(res.data || []);
      }
    } catch (err: any) {
      toast.error("Gagal memuat antrean scorecard");
    } finally {
      setLoadingQueue(false);
    }
  };

  const loadRankings = async () => {
    if (!selectedCatId) return;
    setLoadingRankings(true);
    try {
      const res = await fetchApi(`/scores/rankings/${selectedCatId}`);
      if (res.success) {
        setRankings(res.rankings || []);
      }
    } catch (err: any) {
      toast.error("Gagal memuat klasemen");
    } finally {
      setLoadingRankings(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadQueue();
  }, [queueStatus]);

  useEffect(() => {
    if (selectedCatId) {
      loadRankings();
    }
  }, [selectedCatId]);

  // Auto-refresh interval every 6 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadQueue();
      if (selectedCatId) loadRankings();
    }, 6000);
    return () => clearInterval(interval);
  }, [autoRefresh, selectedCatId, queueStatus]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Antrean & Klasemen Skor</h1>
          <p className="text-sm text-slate-400">
            Pemantauan antrean scorecard runner dan kalkulasi peringkat tie-breaker FESPATI
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded text-red-600 focus:ring-0"
            />
            <span>Auto Refresh (6s)</span>
          </label>

          <button
            onClick={() => {
              loadQueue();
              loadRankings();
            }}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Grid: Antrean Kiri, Klasemen Kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Antrean Scorecard (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h2 className="font-bold text-white text-sm">Antrean Scorecard Runner</h2>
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

          <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1">
            {loadingQueue ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
                Memuat antrean...
              </div>
            ) : queueItems.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
                Tidak ada antrean scorecard saat ini.
              </div>
            ) : (
              queueItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex gap-3 shadow-md hover:border-slate-700 transition-all"
                >
                  {/* Thumbnail Foto Scorecard */}
                  {item.photoUrl ? (
                    <a
                      href={item.photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-16 h-20 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 relative group"
                    >
                      <img
                        src={item.photoUrl}
                        alt="Scorecard"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <ExternalLink className="w-4 h-4 text-white" />
                      </div>
                    </a>
                  ) : (
                    <div className="w-16 h-20 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-[10px] text-slate-600 flex-shrink-0">
                      No Photo
                    </div>
                  )}

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-red-400">
                          {item["ID Peserta"]}
                        </span>
                        {item.Status === "DONE" ? (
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
                      </div>

                      <h4 className="font-semibold text-white text-sm truncate mt-0.5">
                        {item["Nama Peserta"]}
                      </h4>
                      <p className="text-xs text-slate-400 truncate">{item.Tahapan}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Runner: <strong className="text-slate-400">{item.Runner}</strong></span>
                      <span>{item.Timestamp}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Kolom Kanan: Live Rankings FESPATI (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="font-bold text-white text-sm">Klasemen & Peringkat Resmi FESPATI</h2>
            </div>

            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-semibold focus:outline-none focus:border-red-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Table Klasemen */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-4 py-3 text-center">Rank</th>
                    <th className="px-4 py-3">Nama Atlet</th>
                    <th className="px-4 py-3">Klub</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right text-red-400">Jml +</th>
                    <th className="px-4 py-3 text-right">Jml 6</th>
                    <th className="px-4 py-3 text-right">Jml 5</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {loadingRankings ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        Memuat klasemen...
                      </td>
                    </tr>
                  ) : rankings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        Belum ada skor yang diinput untuk kategori ini.
                      </td>
                    </tr>
                  ) : (
                    rankings.map((r, idx) => (
                      <tr
                        key={r.participantId || idx}
                        className={`hover:bg-slate-800/30 transition-colors ${
                          r.needsShootoff ? "bg-amber-500/5 border-l-2 border-amber-500" : ""
                        }`}
                      >
                        <td className="px-4 py-3 text-center font-bold">
                          {idx === 0 ? (
                            <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 inline-flex items-center justify-center font-bold">
                              1
                            </span>
                          ) : idx === 1 ? (
                            <span className="w-6 h-6 rounded-full bg-slate-400/20 text-slate-300 inline-flex items-center justify-center font-bold">
                              2
                            </span>
                          ) : idx === 2 ? (
                            <span className="w-6 h-6 rounded-full bg-amber-700/20 text-amber-600 inline-flex items-center justify-center font-bold">
                              3
                            </span>
                          ) : (
                            <span className="text-slate-400">{r.rank || idx + 1}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-white">{r.name}</p>
                          <span className="font-mono text-[10px] text-slate-500">{r.uniqueId}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-300 truncate max-w-[120px]">
                          {r.kontingen}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-white text-sm">
                          {r.totalSkor}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-red-400">
                          {r.jmlPlus}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-300">{r.jml6}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-400">{r.jml5}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
