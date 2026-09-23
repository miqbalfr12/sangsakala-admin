"use client";

import { useEffect, useState, useRef } from "react";
import { fetchApi } from "@/lib/api";
import { io, Socket } from "socket.io-client";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trophy,
  ExternalLink,
  Target,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

export default function QueuePage() {
  const [queueItems, setQueueItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [rankings, setRankings] = useState<any[]>([]);
  const [queueStatus, setQueueStatus] = useState("ALL");
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingRankings, setLoadingRankings] = useState(false);
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  const selectedCatIdRef = useRef(selectedCatId);
  const queueStatusRef = useRef(queueStatus);

  useEffect(() => {
    selectedCatIdRef.current = selectedCatId;
  }, [selectedCatId]);

  useEffect(() => {
    queueStatusRef.current = queueStatus;
  }, [queueStatus]);

  const getPhotoUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const base = process.env.NEXT_PUBLIC_API_URL || (
      typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
        ? "https://api.sangsakala.com"
        : "http://localhost:4000"
    );
    return `${base.replace(/\/+$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        const sorted = sortCategoriesCanonical(res.categories);
        setCategories(sorted);
        if (!selectedCatId && sorted.length > 0) {
          setSelectedCatId(sorted[0].id);
        }
      }
    } catch (err: any) {
      toast.error("Gagal memuat kategori");
    }
  };

  const loadQueue = async (isSilent = false) => {
    if (!isSilent) setLoadingQueue(true);
    try {
      const res = await fetchApi(`/queue?status=${queueStatusRef.current}`);
      if (res.success) {
        setQueueItems(res.data || []);
      }
    } catch (err: any) {
      if (!isSilent) toast.error("Gagal memuat antrean scorecard");
    } finally {
      if (!isSilent) setLoadingQueue(false);
    }
  };

  const loadRankings = async (isSilent = false) => {
    const catId = selectedCatIdRef.current;
    if (!catId) return;
    if (!isSilent) setLoadingRankings(true);
    try {
      const res = await fetchApi(`/scores/rankings/${catId}`);
      if (res.success) {
        setRankings(res.rankings || []);
      }
    } catch (err: any) {
      if (!isSilent) toast.error("Gagal memuat klasemen");
    } finally {
      if (!isSilent) setLoadingRankings(false);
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

  // Realtime Socket.io listeners
  useEffect(() => {
    const defaultSocketUrl =
      typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
        ? "https://socket.sangsakala.com"
        : "http://localhost:3002";
    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || defaultSocketUrl;

    const socket: Socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => {
      setIsSocketConnected(true);
      // Sinkronisasi data awal saat berhasil connect (silent)
      loadQueue(true);
      if (selectedCatIdRef.current) loadRankings(true);
    });

    socket.on("disconnect", () => {
      setIsSocketConnected(false);
    });

    // Debounce helper agar tidak spam fetch saat event masuk beruntun
    let refreshDebounce: NodeJS.Timeout | null = null;
    const triggerSilentRefresh = () => {
      if (refreshDebounce) clearTimeout(refreshDebounce);
      refreshDebounce = setTimeout(() => {
        loadQueue(true);
        if (selectedCatIdRef.current) loadRankings(true);
      }, 500);
    };

    // Realtime events (update secara mulus di background tanpa menampilkan 'Memuat antrean...')
    socket.on("queue_added", triggerSilentRefresh);
    socket.on("new_queue_item", triggerSilentRefresh);
    socket.on("item_completed", triggerSilentRefresh);
    socket.on("queue_completed", triggerSilentRefresh);
    socket.on("livescore_updated", triggerSilentRefresh);
    socket.on("score_updated", triggerSilentRefresh);

    // Fallback polling diperpanjang ke 60s dan hanya jalan jika socket TERPUTUS
    const fallbackInterval = setInterval(() => {
      if (!socket.connected) {
        loadQueue(true);
        if (selectedCatIdRef.current) loadRankings(true);
      }
    }, 60000);

    return () => {
      if (refreshDebounce) clearTimeout(refreshDebounce);
      clearInterval(fallbackInterval);
      socket.disconnect();
    };
  }, []);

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
          {/* Realtime Socket Status Indicator */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg text-xs font-semibold shadow-inner">
            <span className="relative flex h-2 w-2">
              {isSocketConnected ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </>
              ) : (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </>
              )}
            </span>
            <span className={isSocketConnected ? "text-emerald-400 font-medium" : "text-amber-400 font-medium"}>
              {isSocketConnected ? "Live Socket Aktif" : "Menghubungkan Socket..."}
            </span>
          </div>

          <button
            onClick={() => {
              loadQueue();
              loadRankings();
            }}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all shadow-sm"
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
              queueItems.map((item) => {
                const photo = getPhotoUrl(item.photoUrl || item["URL Foto"]);
                return (
                  <div
                    key={item.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex gap-3 shadow-md hover:border-slate-700 transition-all"
                  >
                    {/* Thumbnail Foto Scorecard */}
                    {photo ? (
                      <a
                        href={photo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-16 h-20 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 relative group"
                      >
                        <img
                          src={photo}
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
              );
            })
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
