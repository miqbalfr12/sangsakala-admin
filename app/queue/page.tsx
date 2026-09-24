"use client";

import React, { useEffect, useState, useRef } from "react";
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
  UserCheck,
  ChevronDown,
  ChevronRight,
  Swords,
  Medal,
  X,
  Eye,
  Camera,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

export default function QueuePage() {
  const [activeEvent, setActiveEvent] = useState<{ id: string; slug: string; name: string } | null>(null);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [switchingEvent, setSwitchingEvent] = useState(false);
  const [queueItems, setQueueItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [activeStage, setActiveStage] = useState<"KUALIFIKASI" | "ELIMINASI" | "ADUAN">("KUALIFIKASI");
  const [aduanRound, setAduanRound] = useState<"ALL" | "1/16" | "1/8" | "1/4" | "SEMIFINAL" | "FINAL">("ALL");

  const [viewerData, setViewerData] = useState<{
    kualifikasi: any[];
    eliminasi: any[];
    aduan: any | null;
  }>({
    kualifikasi: [],
    eliminasi: [],
    aduan: null,
  });

  const [queueStatus, setQueueStatus] = useState("ALL");
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingRankings, setLoadingRankings] = useState(false);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Modal states
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);
  const [selectedScorecard, setSelectedScorecard] = useState<{
    pesertaName: string;
    uniqueId: string;
    rambahanNomor: number | string;
    arrows: any[];
    total: number | string;
    photoUrl?: string;
    runnerName?: string;
    dataEntryName?: string;
    timestamp?: string;
  } | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<any | null>(null);

  const activeEventRef = useRef<{ id: string; slug: string; name: string } | null>(activeEvent);
  const selectedCatIdRef = useRef(selectedCatId);
  const queueStatusRef = useRef(queueStatus);
  const activeStageRef = useRef(activeStage);
  const aduanRoundRef = useRef(aduanRound);

  useEffect(() => {
    activeEventRef.current = activeEvent;
  }, [activeEvent]);

  useEffect(() => {
    selectedCatIdRef.current = selectedCatId;
  }, [selectedCatId]);

  useEffect(() => {
    queueStatusRef.current = queueStatus;
  }, [queueStatus]);

  useEffect(() => {
    activeStageRef.current = activeStage;
  }, [activeStage]);

  useEffect(() => {
    aduanRoundRef.current = aduanRound;
  }, [aduanRound]);

  const toggleRow = (participantId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(participantId)) {
        next.delete(participantId);
      } else {
        next.add(participantId);
      }
      return next;
    });
  };

  const getPhotoUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const base =
      process.env.NEXT_PUBLIC_API_URL ||
      (typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
        ? "https://api.sangsakala.com"
        : "http://localhost:4000");
    return `${base.replace(/\/+$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const loadCategories = async () => {
    try {
      // 1. Ambil daftar event
      const evRes = await fetchApi("/admin/events");
      let activeEv: any = null;
      if (evRes.success && evRes.events) {
        setEventsList(evRes.events);
        activeEv = evRes.events.find((e: any) => e.slug === evRes.activeEventSlug) || evRes.events[0];
      }

      // 2. Ambil stats & categories
      const res = await fetchApi("/admin/stats");
      if (res.success) {
        const ev = res.activeEvent || activeEv;
        if (ev) {
          setActiveEvent(ev);
          activeEventRef.current = ev;
        }
        if (res.categories) {
          const sorted = sortCategoriesCanonical(res.categories);
          setCategories(sorted);

          // Pastikan selectedCatId valid di dalam kategori event ini
          const currentValid = sorted.find((c: any) => c.id === selectedCatIdRef.current || c.slug === selectedCatIdRef.current);
          const nextCatId = currentValid ? currentValid.id : (sorted.length > 0 ? sorted[0].id : "");
          setSelectedCatId(nextCatId);
          selectedCatIdRef.current = nextCatId;

          // Muat antrean & klasemen langsung untuk event yang aktif
          loadQueue(true);
          if (nextCatId) {
            loadRankings(true, nextCatId, sorted, ev?.slug);
          }
        }
      }
    } catch {
      toast.error("Gagal memuat kategori");
    }
  };

  const handleSwitchEvent = async (newSlug: string) => {
    if (!newSlug || newSlug === activeEvent?.slug) return;
    setSwitchingEvent(true);
    const toastId = toast.loading("Beralih event...");
    try {
      const res = await fetchApi("/admin/active-event", {
        method: "PATCH",
        body: JSON.stringify({ slug: newSlug }),
      });
      if (res.success) {
        toast.success(res.message || `Event aktif diubah ke: ${res.activeEvent?.name || newSlug}`, { id: toastId });
        await loadCategories();
      } else {
        toast.error(res.message || "Gagal mengubah event aktif", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server", { id: toastId });
    } finally {
      setSwitchingEvent(false);
    }
  };

  const loadQueue = async (isSilent = false) => {
    if (!isSilent) setLoadingQueue(true);
    try {
      const evSlug = activeEventRef.current?.slug;
      const eventQuery = evSlug ? `&event=${encodeURIComponent(evSlug)}` : "";
      const res = await fetchApi(`/queue?status=${queueStatusRef.current}${eventQuery}`);
      if (res.success) {
        setQueueItems(res.data || []);
      }
    } catch {
      if (!isSilent) toast.error("Gagal memuat antrean scorecard");
    } finally {
      if (!isSilent) setLoadingQueue(false);
    }
  };

  const loadRankings = async (
    isSilent = false,
    overrideCatId?: string,
    overrideCats?: any[],
    overrideEvSlug?: string
  ) => {
    const catId = overrideCatId || selectedCatIdRef.current;
    if (!catId) return;

    // Prioritaskan ID UUID kategori agar spesifik untuk event yang dipilih
    const catList = overrideCats || categories;
    const catObj = catList.find((c) => c.id === catId || c.slug === catId);
    const targetIdentifier = catObj?.id || catId;
    const evSlug = overrideEvSlug || activeEventRef.current?.slug;
    const eventQuery = evSlug ? `?event=${encodeURIComponent(evSlug)}` : "";

    if (!isSilent) setLoadingRankings(true);
    try {
      // Ambil data lengkap termasuk per-rambahan via viewer endpoint
      const res = await fetchApi(`/scores/viewer/${targetIdentifier}${eventQuery}`);
      if (res.success) {
        setViewerData({
          kualifikasi: res.parsedPesertaData || [],
          eliminasi: res.parsedEliminasiData || [],
          aduan: res.parsedAduanData || null,
        });
      } else {
        // Fallback ke rankings dasar jika viewer kosong
        const fbRes = await fetchApi(`/scores/rankings/${targetIdentifier}${eventQuery}`);
        if (fbRes.success) {
          const mapped = (fbRes.rankings || []).map((r: any) => ({
            ...r,
            nama: r.nama || r.name || "Peserta",
            rambahanData: [],
          }));
          setViewerData({
            kualifikasi: mapped,
            eliminasi: [],
            aduan: null,
          });
        }
      }
    } catch {
      if (!isSilent) toast.error("Gagal memuat data klasemen & skor");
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
      loadQueue(true);
      if (selectedCatIdRef.current) loadRankings(true);
    });

    socket.on("disconnect", () => {
      setIsSocketConnected(false);
    });

    let refreshDebounce: NodeJS.Timeout | null = null;
    const triggerSilentRefresh = () => {
      if (refreshDebounce) clearTimeout(refreshDebounce);
      refreshDebounce = setTimeout(() => {
        loadQueue(true);
        if (selectedCatIdRef.current) loadRankings(true);
      }, 500);
    };

    socket.on("queue_added", triggerSilentRefresh);
    socket.on("new_queue_item", triggerSilentRefresh);
    socket.on("item_completed", triggerSilentRefresh);
    socket.on("queue_completed", triggerSilentRefresh);
    socket.on("livescore_updated", triggerSilentRefresh);
    socket.on("score_updated", triggerSilentRefresh);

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
  }, [categories]);

  useEffect(() => {
    if (activeEvent?.slug) {
      loadQueue(true);
      if (selectedCatId) {
        loadRankings(true);
      }
    }
  }, [activeEvent?.slug]);

  // Data rankings yang aktif sesuai stage yang dipilih
  const currentRankingsList =
    activeStage === "KUALIFIKASI"
      ? viewerData.kualifikasi
      : activeStage === "ELIMINASI"
      ? viewerData.eliminasi
      : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-white tracking-tight">Antrean & Klasemen Skor</h1>
            {eventsList.length > 0 ? (
              <div className="flex items-center gap-1.5 bg-slate-900 border border-amber-500/30 rounded-lg px-2.5 py-1">
                <span className="text-[11px] font-semibold text-amber-400">Event:</span>
                <select
                  value={activeEvent?.slug || ""}
                  onChange={(e) => handleSwitchEvent(e.target.value)}
                  disabled={switchingEvent}
                  className="bg-transparent text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
                >
                  {eventsList.map((ev) => (
                    <option key={ev.slug} value={ev.slug} className="bg-slate-900 text-white">
                      {ev.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : activeEvent ? (
              <span className="text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                Event: {activeEvent.name}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Pemantauan antrean scorecard runner/data-entry dan klasemen resmi FESPATI dengan rincian rambahan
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
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all shadow-sm cursor-pointer"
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

          <div className="space-y-3 max-h-[750px] overflow-y-auto pr-1">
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
                const dataEntryName = item["Data-Entry"] || item.dataEntryName || item.data_entry_name || "";
                const hasDataEntry = Boolean(dataEntryName && dataEntryName !== "-" && dataEntryName !== "");

                return (
                  <div
                    key={item.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex gap-3 shadow-md hover:border-slate-700 transition-all"
                  >
                    {/* Thumbnail Foto Scorecard */}
                    {photo ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPhoto({
                            url: photo,
                            title: `Scorecard - ${item["Nama Peserta"] || item.participantName || item["ID Peserta"] || item.uniqueId}`,
                          })
                        }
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
                      <div className="w-16 h-20 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-[10px] text-slate-600 flex-shrink-0">
                        No Photo
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-red-400">
                            {item["ID Peserta"] || item.uniqueId}
                          </span>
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
                        </div>

                        <h4 className="font-semibold text-white text-sm truncate mt-0.5">
                          {item["Nama Peserta"] || item.participantName}
                        </h4>
                        <p className="text-xs text-slate-400 truncate">{item.Tahapan || item.tahapan}</p>
                      </div>

                      {/* Footer Info: Runner & Data-Entry */}
                      <div className="pt-2 border-t border-slate-800/60 flex flex-col gap-1 text-[11px] text-slate-500">
                        <div className="flex items-center justify-between">
                          <span>
                            Runner: <strong className="text-slate-300">{item.Runner || item.runnerName}</strong>
                          </span>
                          <span>{item.Timestamp || ""}</span>
                        </div>
                        {hasDataEntry && (
                          <div className="flex items-center gap-1 text-emerald-400/90 font-medium">
                            <UserCheck className="w-3 h-3" />
                            <span>Entry: <strong>{dataEntryName}</strong></span>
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

        {/* Kolom Kanan: Live Rankings FESPATI (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Header Kontrol: Kategori & Stage Tabs */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h2 className="font-bold text-white text-sm">Klasemen & Peringkat Resmi FESPATI</h2>
              </div>

              {/* Selector Kategori */}
              <select
                value={selectedCatId}
                onChange={(e) => setSelectedCatId(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-semibold focus:outline-none focus:border-red-500 cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Pilihan Tahap: Kualifikasi | Eliminasi | Aduan (Bagan) */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <span className="text-xs text-slate-400 font-medium mr-1">Tahap:</span>
              <button
                onClick={() => setActiveStage("KUALIFIKASI")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeStage === "KUALIFIKASI"
                    ? "bg-red-600 text-white shadow-sm"
                    : "bg-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                Kualifikasi
              </button>
              <button
                onClick={() => setActiveStage("ELIMINASI")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeStage === "ELIMINASI"
                    ? "bg-red-600 text-white shadow-sm"
                    : "bg-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                Eliminasi
              </button>
              <button
                onClick={() => setActiveStage("ADUAN")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeStage === "ADUAN"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "bg-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                <Swords className="w-3 h-3" />
                <span>Aduan (Bagan)</span>
              </button>

              {/* Sub-Babak jika Aduan dipilih */}
              {activeStage === "ADUAN" && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] text-amber-400/80 font-medium">Babak:</span>
                  <select
                    value={aduanRound}
                    onChange={(e) => setAduanRound(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-xs text-slate-300"
                  >
                    <option value="ALL">Semua Babak</option>
                    <option value="1/16">1/16 Besar</option>
                    <option value="1/8">1/8 Besar</option>
                    <option value="1/4">1/4 (Perempat Final)</option>
                    <option value="SEMIFINAL">Semifinal</option>
                    <option value="FINAL">Final & Juara 3</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Tampilan Konten Stage: Klasemen (Kualifikasi / Eliminasi) VS Bagan Aduan */}
          {activeStage === "ADUAN" ? (
            /* VIEW ADUAN (BAGAN & MATCHES) */
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              {loadingRankings ? (
                <div className="p-8 text-center text-xs text-slate-500">Memuat data aduan...</div>
              ) : !viewerData.aduan || !viewerData.aduan.rounds || viewerData.aduan.rounds.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Bagan aduan belum dibuka atau belum terbentuk untuk kategori ini.
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Juara / Podium Highlight jika ada */}
                  {viewerData.aduan.championName && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-950 border border-amber-500/20 rounded-lg p-3 text-xs">
                      <div className="flex items-center gap-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded">
                        <span className="text-lg">🥇</span>
                        <div className="truncate">
                          <p className="font-bold text-amber-300 truncate">{viewerData.aduan.championName}</p>
                          <p className="text-[10px] text-slate-400 truncate">{viewerData.aduan.championKontingen}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-slate-400/10 border border-slate-400/30 rounded">
                        <span className="text-lg">🥈</span>
                        <div className="truncate">
                          <p className="font-bold text-slate-200 truncate">{viewerData.aduan.juara2Name || "-"}</p>
                          <p className="text-[10px] text-slate-400 truncate">{viewerData.aduan.juara2Kontingen || "-"}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-amber-700/10 border border-amber-700/30 rounded">
                        <span className="text-lg">🥉</span>
                        <div className="truncate">
                          <p className="font-bold text-amber-500 truncate">{viewerData.aduan.juara3Name || "-"}</p>
                          <p className="text-[10px] text-slate-400 truncate">{viewerData.aduan.juara3Kontingen || "-"}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Daftar Match per Round */}
                  {viewerData.aduan.rounds
                    .filter((round: any) => {
                      if (aduanRound === "ALL") return true;
                      const title = (round.title || "").toUpperCase();
                      if (aduanRound === "1/16") return title.includes("1/16") || title.includes("32");
                      if (aduanRound === "1/8") return title.includes("1/8") || title.includes("16");
                      if (aduanRound === "1/4") return title.includes("1/4") || title.includes("QUARTER") || title.includes("PEREMPAT");
                      if (aduanRound === "SEMIFINAL") return title.includes("SEMI");
                      if (aduanRound === "FINAL") return title.includes("FINAL") || title.includes("JUARA");
                      return true;
                    })
                    .map((round: any, rIdx: number) => (
                      <div key={rIdx} className="space-y-2">
                        <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Swords className="w-3 h-3" />
                          <span>{round.title}</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {round.matches.map((match: any, mIdx: number) => {
                            const hasDetails = match.participants?.some(
                              (p: any) => p.details && p.details.length > 0
                            );
                            return (
                              <div
                                key={match.id || mIdx}
                                onClick={() => setSelectedMatch({ ...match, roundTitle: round.title })}
                                className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-lg p-3 space-y-2 shadow-sm cursor-pointer transition-all hover:shadow-md group relative"
                              >
                                <div className="flex items-center justify-between text-[10px] text-slate-500 border-b border-slate-800/80 pb-1">
                                  <span>Match #{mIdx + 1}</span>
                                  <span className="flex items-center gap-1 text-amber-500/80 group-hover:text-amber-400 font-medium">
                                    <Eye className="w-3 h-3" />
                                    <span>Lihat Skor</span>
                                  </span>
                                </div>

                                {match.participants?.map((p: any, pIdx: number) => (
                                  <div
                                    key={pIdx}
                                    className={`flex items-center justify-between p-2 rounded ${
                                      p.isWinner
                                        ? "bg-emerald-500/10 border border-emerald-500/30 font-bold text-white"
                                        : "bg-slate-900/60 text-slate-300"
                                    }`}
                                  >
                                    <div className="min-w-0 pr-2">
                                      <span className="text-[10px] text-slate-500 font-mono mr-1.5">
                                        {p.label || `P${pIdx + 1}`}
                                      </span>
                                      <span className="text-xs truncate">{p.name}</span>
                                      <span className="block text-[10px] text-slate-400 truncate">{p.kontingen}</span>
                                    </div>
                                    <div className="text-right">
                                      <span className="font-mono text-sm font-bold text-amber-400">
                                        {p.totalScore || "0"}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          ) : (
            /* VIEW KLASEMEN (KUALIFIKASI / ELIMINASI) DENGAN EXPANDED DETAILS */
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="px-3 py-3 text-center w-12">Detail</th>
                      <th className="px-3 py-3 text-center w-12">Rank</th>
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
                        <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                          Memuat klasemen...
                        </td>
                      </tr>
                    ) : currentRankingsList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                          Belum ada skor yang diinput untuk tahap {activeStage} kategori ini.
                        </td>
                      </tr>
                    ) : (
                      currentRankingsList.map((r, idx) => {
                        const pid = r.participantId || String(idx);
                        const isExpanded = expandedRows.has(pid);
                        const displayName = r.nama || r.name || "Peserta";
                        const displayUniqueId = r.uniqueId || (r.bantalan ? `Bantalan ${r.bantalan}` : "-");
                        const rambahans = r.rambahanData || [];

                        return (
                          <React.Fragment key={pid}>
                            <tr
                              onClick={() => toggleRow(pid)}
                              className={`hover:bg-slate-800/40 transition-colors cursor-pointer ${
                                r.needsShootoff ? "bg-amber-500/5 border-l-2 border-amber-500" : ""
                              } ${isExpanded ? "bg-slate-800/20" : ""}`}
                            >
                              <td className="px-3 py-3 text-center text-slate-400">
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4 mx-auto text-red-400" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 mx-auto" />
                                )}
                              </td>
                              <td className="px-3 py-3 text-center font-bold">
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
                                <p className="font-semibold text-white text-sm">{displayName}</p>
                                <span className="font-mono text-[10px] text-slate-500">{displayUniqueId}</span>
                              </td>
                              <td className="px-4 py-3 text-slate-300 truncate max-w-[140px]">
                                {r.kontingen || "-"}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-bold text-white text-sm">
                                {r.totalSkor ?? 0}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-bold text-red-400">
                                {r.jmlPlus ?? 0}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-300">{r.jml6 ?? 0}</td>
                              <td className="px-4 py-3 text-right font-mono text-slate-400">{r.jml5 ?? 0}</td>
                            </tr>

                            {/* EXPANDABLE ROW RINCIAN NILAI PER RAMBAHAN */}
                            {isExpanded && (
                              <tr className="bg-slate-950/70 border-b border-slate-800">
                                <td colSpan={8} className="p-4 pl-12">
                                  {rambahans.length === 0 ? (
                                    <div className="text-xs text-slate-500 italic">
                                      Belum ada rincian anak panah yang tercatat untuk atlet ini.
                                    </div>
                                  ) : (
                                    <div className="space-y-3">
                                      <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                                          <Target className="w-3.5 h-3.5" />
                                          <span>Rincian Poin per Rambahan ({displayName})</span>
                                        </h4>
                                        <div className="flex items-center gap-2 text-[11px]">
                                          <span className="px-2 py-0.5 rounded bg-red-950/60 border border-red-500/30 text-red-400 font-bold">
                                            Jml (+): {r.jmlPlus ?? 0}
                                          </span>
                                          <span className="px-2 py-0.5 rounded bg-blue-950/60 border border-blue-500/30 text-blue-400 font-bold">
                                            Jml (6): {r.jml6 ?? 0}
                                          </span>
                                          <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-bold">
                                            Jml (5): {r.jml5 ?? 0}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="overflow-x-auto rounded-lg border border-slate-800">
                                        <table className="w-full text-center text-xs">
                                          <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                                            <tr>
                                              <th className="py-2 px-3 text-left w-24">Rambahan</th>
                                              {Array.from(
                                                { length: Math.max(...rambahans.map((rb: any) => rb.arrows?.length || 6), 6) },
                                                (_, i) => (
                                                  <th key={i} className="py-2 px-2">
                                                    A{i + 1}
                                                  </th>
                                                )
                                              )}
                                              <th className="py-2 px-3 font-bold text-white w-20">Total</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-800/60 font-mono">
                                            {rambahans.map((rb: any, rbIdx: number) => {
                                              const maxArr = Math.max(...rambahans.map((x: any) => x.arrows?.length || 6), 6);
                                              return (
                                                <tr
                                                  key={rbIdx}
                                                  onClick={() => {
                                                    setSelectedScorecard({
                                                      pesertaName: displayName,
                                                      uniqueId: displayUniqueId,
                                                      rambahanNomor: rb.nomor || rbIdx + 1,
                                                      arrows: rb.arrows || [],
                                                      total: rb.totalRambahan ?? "-",
                                                      photoUrl: rb.photoUrl ? getPhotoUrl(rb.photoUrl) : undefined,
                                                      runnerName: rb.runnerName,
                                                      dataEntryName: rb.dataEntryName,
                                                      timestamp: rb.timestamp,
                                                    });
                                                  }}
                                                  className="hover:bg-slate-900/80 cursor-pointer transition-colors group"
                                                  title="Klik untuk melihat foto scorecard & detail runner/data-entry"
                                                >
                                                  <td className="py-1.5 px-3 text-left font-sans font-medium text-slate-300 flex items-center justify-between">
                                                    <span>Rambahan {rb.nomor || rbIdx + 1}</span>
                                                    <span className="text-[10px] text-amber-500/80 group-hover:text-amber-400 font-normal flex items-center gap-0.5 opacity-60 group-hover:opacity-100">
                                                      <Eye className="w-2.5 h-2.5" />
                                                      <span>Scorecard</span>
                                                    </span>
                                                  </td>
                                                  {Array.from({ length: maxArr }, (_, aIdx) => {
                                                    const val = rb.arrows?.[aIdx];
                                                    const str = val !== undefined && val !== null && val !== "" ? String(val).trim() : "-";
                                                    const isPlus = str === "+" || str.toUpperCase() === "X";
                                                    const is6 = str === "6";
                                                    const is5 = str === "5";
                                                    const isMiss = str.toUpperCase() === "M";

                                                    return (
                                                      <td
                                                        key={aIdx}
                                                        className={`py-1.5 px-2 ${
                                                          isPlus
                                                            ? "bg-red-500/20 text-red-400 font-black text-sm"
                                                            : is6
                                                            ? "text-blue-400 font-bold"
                                                            : is5
                                                            ? "text-emerald-400 font-bold"
                                                            : isMiss
                                                            ? "text-slate-600 italic"
                                                            : "text-slate-300"
                                                        }`}
                                                      >
                                                        {str}
                                                      </td>
                                                    );
                                                  })}
                                                  <td className="py-1.5 px-3 font-bold text-white bg-slate-900/60">
                                                    {rb.totalRambahan ?? "-"}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL 1: PREVIEW FOTO KARTU ANTREAN (LIGHTBOX) ── */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewPhoto(null)}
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
                onClick={() => setPreviewPhoto(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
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
      )}

      {/* ── MODAL 2: DETAIL SCORECARD RUNNER & DATA-ENTRY PER RAMBAHAN ── */}
      {selectedScorecard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedScorecard(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-red-950/60 to-slate-950">
              <div>
                <span className="text-[10px] font-mono text-red-400 tracking-wider uppercase font-semibold">
                  Scorecard Rambahan {selectedScorecard.rambahanNomor}
                </span>
                <h3 className="font-bold text-white text-base leading-tight mt-0.5">
                  {selectedScorecard.pesertaName}
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  ID: {selectedScorecard.uniqueId}
                </span>
              </div>
              <button
                onClick={() => setSelectedScorecard(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Info Runner & Data Entry Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                    Petugas Runner
                  </span>
                  <p className="font-semibold text-slate-200 mt-0.5">
                    {selectedScorecard.runnerName || "—"}
                  </p>
                  {selectedScorecard.timestamp && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      Waktu: {selectedScorecard.timestamp}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                    Petugas Data-Entry
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5 text-emerald-400 font-semibold">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{selectedScorecard.dataEntryName || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Rincian Poin Arrow */}
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2">
                  Nilai Anak Panah Rambahan #{selectedScorecard.rambahanNomor}:
                </span>
                <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedScorecard.arrows.map((arr: any, aIdx: number) => {
                      const str = arr !== undefined && arr !== null && arr !== "" ? String(arr).trim() : "-";
                      const isPlus = str === "+" || str.toUpperCase() === "X";
                      const is6 = str === "6";
                      const is5 = str === "5";
                      return (
                        <div
                          key={aIdx}
                          className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center font-mono font-bold text-xs ${
                            isPlus
                              ? "bg-red-500/20 border border-red-500/40 text-red-400 text-sm"
                              : is6
                              ? "bg-blue-500/20 border border-blue-500/40 text-blue-400"
                              : is5
                              ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400"
                              : "bg-slate-900 border border-slate-800 text-slate-300"
                          }`}
                        >
                          <span className="text-[8px] text-slate-500 font-sans -mb-0.5">A{aIdx + 1}</span>
                          <span>{str}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-right pl-3 border-l border-slate-800">
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Total</span>
                    <span className="text-xl font-bold font-mono text-white">
                      {selectedScorecard.total}
                    </span>
                  </div>
                </div>
              </div>

              {/* Foto Fisik Scorecard jika ada */}
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2">
                  Foto Fisik Lembar Scorecard:
                </span>
                {selectedScorecard.photoUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group">
                    <img
                      src={selectedScorecard.photoUrl}
                      alt="Foto Scorecard"
                      className="w-full max-h-[340px] object-contain rounded-lg"
                    />
                    <a
                      href={selectedScorecard.photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 shadow border border-slate-700"
                    >
                      <span>Buka Foto Penuh</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-500">
                    Foto fisik lembar skor belum diunggah atau tidak ditemukan di antrean runner.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: DETAIL SKOR MATCH ADUAN (TABEL ANAK PANAH) ── */}
      {selectedMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedMatch(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-amber-950/60 to-slate-950">
              <div className="flex items-center gap-2">
                <Swords className="w-5 h-5 text-amber-500" />
                <div>
                  <span className="text-[10px] font-mono text-amber-400 tracking-wider uppercase font-semibold">
                    Babak Aduan: {selectedMatch.roundTitle || "Match Details"}
                  </span>
                  <h3 className="font-bold text-white text-base leading-tight">
                    Rincian Skor Pertandingan
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedMatch(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-x-auto">
              {(() => {
                const valid = selectedMatch.participants?.filter(
                  (p: any) => p.name && p.name !== "BYE"
                ) || [];
                const headers: string[] = valid[0]?.details?.map((d: any) => d.header) || [];

                if (valid.length === 0) {
                  return (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Tidak ada peserta valid pada match ini (BYE).
                    </div>
                  );
                }

                return (
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                        <th className="p-3 text-left w-52 font-semibold">Peserta</th>
                        {headers.map((h, i) => (
                          <th
                            key={i}
                            className={`p-2 text-center font-bold ${
                              h.startsWith("R") || h === "SO"
                                ? "bg-slate-900 text-amber-400"
                                : "text-slate-300"
                            }`}
                          >
                            {h}
                          </th>
                        ))}
                        <th className="p-3 text-center font-bold text-amber-400 bg-slate-900 w-24">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 font-mono">
                      {valid.map((p: any, pIdx: number) => (
                        <tr
                          key={pIdx}
                          className={
                            p.isWinner
                              ? "bg-emerald-950/20 text-white font-semibold"
                              : "bg-slate-900/30 text-slate-300"
                          }
                        >
                          <td className="p-3 text-left font-sans">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white text-sm">{p.name}</span>
                              {p.isWinner && (
                                <span className="text-[9px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30">
                                  Menang
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              {p.kontingen || "—"}
                            </div>
                          </td>
                          {p.details && p.details.length > 0 ? (
                            p.details.map((d: any, dIdx: number) => {
                              const isRambahan = d.header.startsWith("R") || d.header === "SO";
                              const isPlus = d.value === "+" || String(d.value).toUpperCase() === "X";
                              return (
                                <td
                                  key={dIdx}
                                  className={`p-2 text-center ${
                                    isRambahan
                                      ? "font-bold bg-slate-900/60 text-white"
                                      : isPlus
                                      ? "text-red-400 font-black"
                                      : "text-slate-300"
                                  }`}
                                >
                                  {d.value === "" ? "—" : d.value}
                                </td>
                              );
                            })
                          ) : (
                            <td colSpan={headers.length} className="text-center text-slate-600 italic py-3">
                              Rincian anak panah belum tercatat
                            </td>
                          )}
                          <td className="p-3 text-center font-bold text-base text-amber-400 bg-slate-900/60">
                            {p.totalScore || "0"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                );
              })()}
            </div>

            <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 text-right">
              <button
                onClick={() => setSelectedMatch(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
