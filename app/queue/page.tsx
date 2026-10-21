"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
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
  Search,
  Edit3,
  Save,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import {
  getKeypadButtons,
  isKeyAllowed,
  getTieBreakerColumns,
  calculateLocalScoresDynamic,
  normalizeTargetFace,
  TargetFaceType,
} from "@/lib/targetFace";

export default function QueuePage() {
  const [activeEvent, setActiveEvent] = useState<{ id: string; slug: string; name: string } | null>(null);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [switchingEvent, setSwitchingEvent] = useState(false);
  const [queueItems, setQueueItems] = useState<any[]>([]);
  const [queueSearchQuery, setQueueSearchQuery] = useState("");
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
    displayId?: string;
    participantId?: string;
    categorySlug?: string;
    rambahanNomor: number;
    arrows: any[];
    total: number | string;
    photoUrl?: string;
    runnerName?: string;
    dataEntryName?: string;
    timestamp?: string;
    tahapan?: string;
    allRambahans?: any[];
    arrowCount?: number;
    numRambahans?: number;
    targetFaceType?: string;
  } | null>(null);

  // State untuk mode edit validator skor admin
  const [isEditingScorecard, setIsEditingScorecard] = useState(false);
  const [editArrowValues, setEditArrowValues] = useState<string[]>([]);
  const [activeArrowIndex, setActiveArrowIndex] = useState(0);
  const [modifiedRambahans, setModifiedRambahans] = useState<Record<number, string[]>>({});
  const [isSavingScore, setIsSavingScore] = useState(false);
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
      const res = await fetchApi(`/queue?status=${queueStatusRef.current}${eventQuery}&_t=${Date.now()}`);
      if (res.success) {
        const fetchedItems = res.data || [];
        setQueueItems(fetchedItems);

        // 🚀 Auto-update modal validasi skor jika admin sedang membuka scorecard peserta yang diperbarui runner
        setSelectedScorecard((currentSelected) => {
          if (!currentSelected) return null;
          const matchingQueueItem = fetchedItems.find((item: any) => {
            const uId = item["ID Peserta"] || item.uniqueId;
            const pId = item.participantId;
            return (
              (pId && pId === currentSelected.participantId) ||
              (uId && (uId === currentSelected.uniqueId || uId === currentSelected.displayId))
            );
          });

          if (matchingQueueItem) {
            const newPhoto = getPhotoUrl(matchingQueueItem.photoUrl || matchingQueueItem["URL Foto"]);
            const oldPhoto = currentSelected.photoUrl;

            if (newPhoto && (newPhoto !== oldPhoto || matchingQueueItem.createdAt !== currentSelected.timestamp)) {
              toast.info(`Foto scorecard terbaru diterima untuk ${currentSelected.pesertaName}!`);
              return {
                ...currentSelected,
                photoUrl: newPhoto,
                timestamp: matchingQueueItem.Timestamp || matchingQueueItem.createdAt,
                runnerName: matchingQueueItem.Runner || matchingQueueItem.runnerName,
              };
            }
          }
          return currentSelected;
        });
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
    socket.on("queue_updated", triggerSilentRefresh);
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

  // Filter Antrean Scorecard Runner berdasarkan pencarian
  const filteredQueueItems = useMemo(() => {
    if (!queueSearchQuery.trim()) return queueItems;
    const q = queueSearchQuery.toLowerCase().trim();
    return queueItems.filter((item) => {
      const name = String(item["Nama Peserta"] || item.participantName || "").toLowerCase();
      const id = String(item["ID Peserta"] || item.uniqueId || "").toLowerCase();
      const runner = String(item["Runner"] || item.runnerName || "").toLowerCase();
      const de = String(item["Data-Entry"] || item.dataEntryName || "").toLowerCase();
      const kat = String(item["Kategori"] || item.kategoriNama || "").toLowerCase();
      return name.includes(q) || id.includes(q) || runner.includes(q) || de.includes(q) || kat.includes(q);
    });
  }, [queueItems, queueSearchQuery]);

  // Profil Kategori & Target Face Aktif
  const currentCat = useMemo(
    () => categories.find((c) => c.id === selectedCatId || c.slug === selectedCatId),
    [categories, selectedCatId]
  );
  const currentTargetFace = useMemo(
    () => normalizeTargetFace(currentCat?.targetFaceType),
    [currentCat]
  );
  const currentTieBreakerCols = useMemo(
    () => getTieBreakerColumns(currentTargetFace),
    [currentTargetFace]
  );

  // Kalkulasi Skor Lokal untuk Validator Admin (Adaptif terhadap Target Face)
  const calculateLocalScores = (scores: string[], targetFace?: string) => {
    const tf = normalizeTargetFace(targetFace || selectedScorecard?.targetFaceType || currentTargetFace);
    return calculateLocalScoresDynamic(scores, tf);
  };

  // Helper Tampilan tiap Rambahan dalam Modal Scorecard
  const getModalRambahanDisplay = (rNum: number) => {
    if (!selectedScorecard) return { total: "-" as number | string, hasScores: false, isModified: false, scores: [] as string[] };
    const isActive = selectedScorecard.rambahanNomor === rNum;
    const currentModified = isActive && isEditingScorecard ? editArrowValues : modifiedRambahans[rNum];
    const tf = normalizeTargetFace(selectedScorecard.targetFaceType || currentTargetFace);

    if (currentModified && currentModified.some((v) => v.trim() !== "" && v.trim() !== "-")) {
      const calc = calculateLocalScoresDynamic(currentModified, tf);
      return {
        total: calc.total,
        hasScores: true,
        isModified: Boolean(modifiedRambahans[rNum] || (isActive && isEditingScorecard)),
        scores: currentModified.filter((s) => s.trim() !== "" && s.trim() !== "-"),
      };
    }

    const rec = (selectedScorecard.allRambahans || []).find((r: any) => Number(r.nomor) === rNum);
    if (rec && rec.arrows && rec.arrows.some((v: any) => v !== undefined && v !== null && v !== "" && v !== "-")) {
      return {
        total: rec.totalRambahan ?? calculateLocalScoresDynamic(rec.arrows, tf).total,
        hasScores: true,
        isModified: false,
        scores: (rec.arrows || []).filter((s: any) => s !== "" && s !== "-"),
      };
    }

    return {
      total: "-",
      hasScores: false,
      isModified: false,
      scores: [] as string[],
    };
  };

  // Total kumulatif seluruh rambahan dalam modal
  const modalCumulativeScore = useMemo(() => {
    if (!selectedScorecard) return 0;
    const numR = selectedScorecard.numRambahans || selectedScorecard.allRambahans?.length || 6;
    let sum = 0;
    for (let r = 1; r <= numR; r++) {
      const disp = getModalRambahanDisplay(r);
      if (typeof disp.total === "number") {
        sum += disp.total;
      }
    }
    return sum;
  }, [selectedScorecard, editArrowValues, modifiedRambahans, isEditingScorecard]);

  // Berpindah antar rambahan di dalam modal
  const switchModalRambahan = (targetRNum: number) => {
    if (!selectedScorecard || targetRNum === selectedScorecard.rambahanNomor) return;

    const currentRNum = Number(selectedScorecard.rambahanNomor);
    const updatedModified = { ...modifiedRambahans };
    if (isEditingScorecard) {
      updatedModified[currentRNum] = [...editArrowValues];
      setModifiedRambahans(updatedModified);
    }

    const arrowCount = selectedScorecard.arrowCount || 6;
    let nextArrows: string[] = [];
    if (updatedModified[targetRNum]) {
      nextArrows = [...updatedModified[targetRNum]];
    } else {
      const targetRec = (selectedScorecard.allRambahans || []).find(
        (r: any) => Number(r.nomor) === targetRNum
      );
      if (targetRec && targetRec.arrows && targetRec.arrows.length > 0) {
        nextArrows = targetRec.arrows.map((a: any) => String(a ?? "").trim());
      }
    }
    while (nextArrows.length < arrowCount) nextArrows.push("");

    const targetRec = (selectedScorecard.allRambahans || []).find(
      (r: any) => Number(r.nomor) === targetRNum
    );
    const nextPhoto = targetRec?.photoUrl ? getPhotoUrl(targetRec.photoUrl) : selectedScorecard.photoUrl;
    const nextRunner = targetRec?.runnerName || selectedScorecard.runnerName;
    const nextDataEntry = targetRec?.dataEntryName || selectedScorecard.dataEntryName;
    const nextTimestamp = targetRec?.timestamp || selectedScorecard.timestamp;

    setSelectedScorecard((prev) =>
      prev
        ? {
            ...prev,
            rambahanNomor: targetRNum,
            arrows: nextArrows,
            total: targetRec?.totalRambahan ?? "-",
            photoUrl: nextPhoto,
            runnerName: nextRunner,
            dataEntryName: nextDataEntry,
            timestamp: nextTimestamp,
          }
        : null
    );

    setEditArrowValues(nextArrows);
    setActiveArrowIndex(0);
  };

  // Buka Modal Langsung dalam Mode Validasi / Edit
  const openScorecardForEdit = (participant: any, rb: any, rbIdx: number) => {
    const catObj = categories.find((c) => c.id === selectedCatId || c.slug === selectedCatId);
    const catSlug = catObj?.slug || "";
    const arrowCount =
      (activeStage === "ELIMINASI" ? catObj?.arrowEliminasi : catObj?.arrowKualifikasi) ||
      rb.arrows?.length ||
      6;
    const numR =
      (activeStage === "ELIMINASI" ? catObj?.rambahanEliminasi : catObj?.rambahanKualifikasi) ||
      participant.rambahanData?.length ||
      6;
    const arrows = (rb.arrows || []).map((a: any) => String(a ?? "").trim());
    while (arrows.length < arrowCount) arrows.push("");

    const realUniqueId = participant.uniqueId || participant.participantId || "";
    const displayId =
      participant.uniqueId ||
      (participant.bantalan
        ? `Bantalan ${participant.bantalan}`
        : participant.participantId
        ? participant.participantId.slice(0, 8)
        : "-");

    const rNum = Number(rb.nomor || rbIdx + 1);

    setSelectedScorecard({
      pesertaName: participant.nama || participant.name || "Peserta",
      uniqueId: realUniqueId,
      displayId: displayId,
      participantId: participant.participantId,
      categorySlug: catSlug,
      rambahanNomor: rNum,
      arrows: arrows,
      total: rb.totalRambahan ?? "-",
      photoUrl: rb.photoUrl ? getPhotoUrl(rb.photoUrl) : undefined,
      runnerName: rb.runnerName,
      dataEntryName: rb.dataEntryName,
      timestamp: rb.timestamp,
      allRambahans: participant.rambahanData || [],
      arrowCount: arrowCount,
      numRambahans: numR,
      targetFaceType: catObj?.targetFaceType || "RING_6",
    });
    setModifiedRambahans({});
    setEditArrowValues(arrows);
    setActiveArrowIndex(0);
    setIsEditingScorecard(true);
  };

  // Buka Modal Validasi Skor dari Antrean Runner (Kolom Kiri)
  const openScorecardForQueueItem = async (item: any) => {
    const photo = getPhotoUrl(item.photoUrl || item["URL Foto"]);
    const catSlug = item.kategoriSlug || item.Kategori || "";
    const catObj = categories.find(
      (c) =>
        c.slug === catSlug ||
        c.id === catSlug ||
        c.name.toLowerCase() === (item.kategoriNama || item.Kategori || "").toLowerCase()
    );
    const resolvedCatSlug = catObj?.slug || catSlug;

    // Tentukan tahap & target rambahan
    const tahapanStr = String(item.Tahapan || item.tahapan || "KUALIFIKASI").toUpperCase();
    const isAduan = tahapanStr.includes("ADUAN");
    const isElim = tahapanStr.includes("ELIM");
    const stage = isAduan ? "ADUAN" : isElim ? "ELIMINASI" : "KUALIFIKASI";
    if (activeStage !== stage && (stage === "KUALIFIKASI" || stage === "ELIMINASI")) {
      setActiveStage(stage);
    }

    const arrowCount =
      (stage === "ADUAN" ? catObj?.arrowAduan : stage === "ELIMINASI" ? catObj?.arrowEliminasi : catObj?.arrowKualifikasi) ||
      Number(item.arrowCount || item.Arrow || 6);
    const numR = (stage === "ADUAN" ? catObj?.rambahanAduan : stage === "ELIMINASI" ? catObj?.rambahanEliminasi : catObj?.rambahanKualifikasi) || 6;

    let targetRNum = 1;
    if (typeof item.targetRambahan === "number" && item.targetRambahan > 0) {
      targetRNum = item.targetRambahan;
    } else if (typeof item.TargetRambahan === "number" && item.TargetRambahan > 0) {
      targetRNum = item.TargetRambahan;
    } else {
      const match = tahapanStr.match(/rambahan\s*(\d+)/i) || tahapanStr.match(/r(\d+)/i);
      if (match) targetRNum = parseInt(match[1], 10);
    }

    // Ambil rambahan yang sudah ada dengan isolasi ketat antar-tahap
    const participantId = item.participantId;
    const uniqueId = item["ID Peserta"] || item.uniqueId || "";
    let allRambahans: any[] = [];
    let participant: any = null;

    if (stage === "ELIMINASI") {
      const currentList = viewerData.eliminasi;
      participant = currentList.find(
        (p: any) =>
          (participantId && p.participantId === participantId) ||
          (uniqueId && (p.uniqueId === uniqueId || p.participantId === uniqueId))
      );
      allRambahans = participant?.rambahanData || [];

      if (allRambahans.length === 0 && catObj?.id) {
        try {
          const evSlug = activeEventRef.current?.slug;
          const evQuery = evSlug ? `?event=${encodeURIComponent(evSlug)}` : "";
          const res = await fetchApi(`/scores/viewer/${catObj.id}${evQuery}`);
          if (res.success && res.parsedEliminasiData) {
            const found = res.parsedEliminasiData.find(
              (p: any) =>
                (participantId && p.participantId === participantId) ||
                (uniqueId && (p.uniqueId === uniqueId || p.participantId === uniqueId))
            );
            if (found?.rambahanData) {
              allRambahans = found.rambahanData;
              participant = found;
            }
          }
        } catch (e) {
          console.error("Gagal load viewer data for queue item", e);
        }
      }
    } else if (stage === "KUALIFIKASI") {
      const currentList = viewerData.kualifikasi;
      participant = currentList.find(
        (p: any) =>
          (participantId && p.participantId === participantId) ||
          (uniqueId && (p.uniqueId === uniqueId || p.participantId === uniqueId))
      );
      allRambahans = participant?.rambahanData || [];

      if (allRambahans.length === 0 && catObj?.id) {
        try {
          const evSlug = activeEventRef.current?.slug;
          const evQuery = evSlug ? `?event=${encodeURIComponent(evSlug)}` : "";
          const res = await fetchApi(`/scores/viewer/${catObj.id}${evQuery}`);
          if (res.success && res.parsedPesertaData) {
            const found = res.parsedPesertaData.find(
              (p: any) =>
                (participantId && p.participantId === participantId) ||
                (uniqueId && (p.uniqueId === uniqueId || p.participantId === uniqueId))
            );
            if (found?.rambahanData) {
              allRambahans = found.rambahanData;
              participant = found;
            }
          }
        } catch (e) {
          console.error("Gagal load viewer data for queue item", e);
        }
      }
    } else if (stage === "ADUAN") {
      // 🔒 ISOLASI KETAT ADUAN: Cegah kebocoran foto/rambahan kualifikasi!
      const relatedAduanQueue = queueItems.filter((q: any) => {
        const qTahap = String(q.Tahapan || q.tahapan || q.stage || "").toUpperCase();
        if (!qTahap.includes("ADUAN")) return false;
        const qPid = q.participantId || q["ID Peserta"] || q.uniqueId;
        const curPid = participantId || uniqueId;
        const sameParticipant = qPid && curPid && (qPid === curPid || qPid === participantId || qPid === uniqueId);
        const sameMatch = item.aduanMatchId && q.aduanMatchId && item.aduanMatchId === q.aduanMatchId;
        return sameParticipant || sameMatch;
      });

      allRambahans = relatedAduanQueue.map((q: any) => {
        let qRNum = 1;
        if (typeof q.targetRambahan === "number" && q.targetRambahan > 0) qRNum = q.targetRambahan;
        else if (typeof q.TargetRambahan === "number" && q.TargetRambahan > 0) qRNum = q.TargetRambahan;
        else {
          const m = String(q.Tahapan || q.tahapan || "").match(/rambahan\s*(\d+)/i) || String(q.Tahapan || q.tahapan || "").match(/r(\d+)/i);
          if (m) qRNum = parseInt(m[1], 10);
        }
        return {
          nomor: qRNum,
          arrows: q.scores || [],
          totalRambahan: q.total ?? q.Total ?? "-",
          photoUrl: q.photoUrl || q["Foto Lembar Skor"] || null,
          runnerName: q.runnerName || q.Runner || "",
          dataEntryName: q.dataEntryName || q.Entry || "",
          timestamp: q.timestamp || q.Timestamp || q.Waktu || "",
        };
      });

      if (!allRambahans.find((r: any) => r.nomor === targetRNum)) {
        allRambahans.push({
          nomor: targetRNum,
          arrows: item.scores || [],
          totalRambahan: item.total ?? item.Total ?? "-",
          photoUrl: item.photoUrl || item["Foto Lembar Skor"] || null,
          runnerName: item.runnerName || item.Runner || "",
          dataEntryName: item.dataEntryName || item.Entry || "",
          timestamp: item.timestamp || item.Timestamp || item.Waktu || "",
        });
      }
    }

    // Cari skor panah rambahan target
    const targetRb = allRambahans.find((rb: any) => Number(rb.nomor) === targetRNum);
    let arrows: string[] = [];
    if (targetRb?.arrows && targetRb.arrows.length > 0) {
      arrows = targetRb.arrows.map((a: any) => String(a ?? "").trim());
    } else if (item.scores && Array.isArray(item.scores) && item.scores.length > 0) {
      arrows = item.scores.map((a: any) => String(a ?? "").trim());
    }
    while (arrows.length < arrowCount) arrows.push("");

    // Jika kategori berbeda dari yang sedang aktif di kanan, ganti kategori agar sinkron
    if (catObj?.id && catObj.id !== selectedCatId) {
      setSelectedCatId(catObj.id);
    }

    setSelectedScorecard({
      pesertaName: item["Nama Peserta"] || item.participantName || "Peserta",
      uniqueId: uniqueId,
      displayId: uniqueId || (participant?.bantalan ? `Bantalan ${participant.bantalan}` : "-"),
      participantId: participantId || participant?.participantId,
      categorySlug: resolvedCatSlug,
      rambahanNomor: targetRNum,
      arrows: arrows,
      total: targetRb?.totalRambahan ?? (item.totalRambahan || "-"),
      photoUrl: photo,
      runnerName: item.Runner || item.runnerName,
      dataEntryName: item["Data-Entry"] || item.dataEntryName,
      timestamp: item.Timestamp || item.createdAt,
      tahapan: item.Tahapan || item.tahapan || stage,
      allRambahans: allRambahans,
      arrowCount: arrowCount,
      numRambahans: numR,
      targetFaceType: catObj?.targetFaceType || "RING_6",
    });
    setModifiedRambahans({});
    setEditArrowValues(arrows);
    setActiveArrowIndex(0);
    setIsEditingScorecard(true);
  };

  // Buka Modal Validasi Scorecard dari Match Aduan (Bagan)
  const handleOpenScorecardForMatch = (match: any, roundTitle?: string) => {
    // 1. Cari apakah ada queue item untuk match ini
    const qItem = queueItems.find((q: any) => {
      const isMatchSame = (q.aduanMatchId && q.aduanMatchId === match.id) ||
        (q.matchNumber && q.matchNumber === match.matchNumber);
      const isPartSame = match.participants?.some(
        (p: any) => p.id && (p.id === q.participantId || p.uniqueId === q["ID Peserta"] || p.uniqueId === q.uniqueId)
      );
      return isMatchSame || isPartSame;
    });

    if (qItem) {
      openScorecardForQueueItem(qItem);
      return;
    }

    // 2. Jika tidak ada di antrean aktif, buat synthetic item dari peserta pertama yang valid
    const firstPart = match.participants?.find((p: any) => p.name && p.name !== "BYE") || match.participants?.[0];
    if (!firstPart) {
      toast.error("Pertandingan ini tidak memiliki peserta aktif (BYE)");
      return;
    }

    const catObj = categories.find((c) => c.id === selectedCatId);
    const syntheticItem = {
      id: `aduan-${match.id || match.matchNumber}`,
      aduanMatchId: match.id,
      matchNumber: match.matchNumber,
      participantId: firstPart.id || firstPart.participantId,
      participantName: firstPart.name,
      uniqueId: firstPart.uniqueId || "",
      "Nama Peserta": firstPart.name,
      "ID Peserta": firstPart.uniqueId || "",
      Tahapan: `ADUAN - ${roundTitle || match.round || "Match"}`,
      targetRambahan: 1,
      scores: firstPart.details?.filter((d: any) => !d.header.startsWith("R") && d.header !== "SO").map((d: any) => d.value) || [],
      categorySlug: catObj?.slug,
      photoUrl: match.photoUrl || null,
      status: match.status === "DONE" ? "DONE" : "PENDING",
      runnerName: match.runnerName || "Runner Aduan",
      dataEntryName: match.dataEntryName || "Data Entry",
    };

    openScorecardForQueueItem(syntheticItem);
  };

  // Handler Keypad untuk Mode Validasi
  const handleKeypadEdit = (val: string) => {
    setEditArrowValues((prev) => {
      const next = [...prev];
      if (val === "DEL") {
        next[activeArrowIndex] = "";
      } else if (val === "CLR") {
        const cleared = new Array(next.length).fill("");
        if (selectedScorecard) {
          const curR = Number(selectedScorecard.rambahanNomor);
          setModifiedRambahans((m) => ({ ...m, [curR]: cleared }));
        }
        return cleared;
      } else {
        next[activeArrowIndex] = val;
        if (activeArrowIndex < next.length - 1) {
          setActiveArrowIndex((idx) => idx + 1);
        }
      }
      if (selectedScorecard) {
        const curR = Number(selectedScorecard.rambahanNomor);
        setModifiedRambahans((m) => ({ ...m, [curR]: next }));
      }
      return next;
    });
  };

  // Listener Keyboard Fisik saat modal edit skor aktif
  useEffect(() => {
    if (!selectedScorecard || !isEditingScorecard) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;

      const key = e.key;
      const tf = normalizeTargetFace(selectedScorecard.targetFaceType);
      if (!isKeyAllowed(key, tf)) return;

      if (key === "+" || key.toLowerCase() === "x") {
        e.preventDefault();
        handleKeypadEdit("+");
      } else if (key.toLowerCase() === "m" || key === "0") {
        e.preventDefault();
        handleKeypadEdit("M");
      } else if (key === "Backspace" || key === "Delete") {
        e.preventDefault();
        handleKeypadEdit("DEL");
      } else if (key === "ArrowLeft") {
        e.preventDefault();
        setActiveArrowIndex((idx) => Math.max(0, idx - 1));
      } else if (key === "ArrowRight") {
        e.preventDefault();
        setActiveArrowIndex((idx) => Math.min(editArrowValues.length - 1, idx + 1));
      } else {
        e.preventDefault();
        handleKeypadEdit(key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedScorecard, isEditingScorecard, activeArrowIndex, editArrowValues.length]);

  // Simpan Koreksi Skor oleh Admin Validator (Mendukung Batch Multi-Rambahan)
  const handleSaveScoreValidation = async () => {
    if (!selectedScorecard) return;

    const currentRNum = Number(selectedScorecard.rambahanNomor);
    const updatedModified = { ...modifiedRambahans };
    const activeArrows = editArrowValues.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
    if (activeArrows.length > 0) {
      updatedModified[currentRNum] = [...editArrowValues];
    }

    const rambahansPayload: { rambahan: number; scores: string[] }[] = [];
    for (const [rNumStr, arr] of Object.entries(updatedModified)) {
      const rNum = parseInt(rNumStr, 10);
      const cleanScores = arr.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
      if (cleanScores.length > 0) {
        rambahansPayload.push({
          rambahan: rNum,
          scores: cleanScores,
        });
      }
    }

    if (rambahansPayload.length === 0 && activeArrows.length > 0) {
      rambahansPayload.push({
        rambahan: currentRNum,
        scores: activeArrows,
      });
    }

    if (rambahansPayload.length === 0) {
      toast.error("Skor anak panah tidak boleh kosong");
      return;
    }

    setIsSavingScore(true);
    const toastId = toast.loading(
      rambahansPayload.length > 1
        ? `Menyimpan validasi skor ${rambahansPayload.length} rambahan...`
        : `Menyimpan validasi skor Rambahan #${currentRNum}...`
    );
    try {
      const targetCat = categories.find((c) => c.id === selectedCatId || c.slug === selectedCatId);
      const catSlug = selectedScorecard.categorySlug || targetCat?.slug || selectedCatId;

      const idToSubmit =
        selectedScorecard.uniqueId &&
        !selectedScorecard.uniqueId.startsWith("Bantalan ") &&
        selectedScorecard.uniqueId !== "-"
          ? selectedScorecard.uniqueId
          : (selectedScorecard.participantId || selectedScorecard.uniqueId);

      const res = await fetchApi("/scores/input", {
        method: "POST",
        body: JSON.stringify({
          idPeserta: idToSubmit,
          kategori: catSlug,
          tahapan: selectedScorecard.tahapan || activeStage,
          rambahans: rambahansPayload,
          dataEntryName: "Admin (Validator)",
          photoUrl: selectedScorecard.photoUrl,
        }),
      });

      if (res.success) {
        toast.success(
          rambahansPayload.length > 1
            ? `Skor ${rambahansPayload.length} rambahan berhasil divalidasi & diperbarui!`
            : `Skor Rambahan #${currentRNum} berhasil divalidasi & diperbarui!`,
          { id: toastId }
        );
        setModifiedRambahans({});
        setIsEditingScorecard(false);
        setSelectedScorecard(null);
        await loadRankings(true);
      } else {
        toast.error(res.message || "Gagal menyimpan skor", { id: toastId });
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal terhubung ke server", { id: toastId });
    } finally {
      setIsSavingScore(false);
    }
  };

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
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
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
                        onClick={() => openScorecardForQueueItem(item)}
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
                        onClick={() => openScorecardForQueueItem(item)}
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
                              onClick={() => openScorecardForQueueItem(item)}
                              className="px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Buka modal validasi skor"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Validasi</span>
                            </button>
                          </div>
                        </div>

                        <h4
                          onClick={() => openScorecardForQueueItem(item)}
                          className="font-semibold text-white text-sm truncate mt-0.5 hover:text-amber-400 cursor-pointer transition-colors"
                        >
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
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenScorecardForMatch(match, round.title);
                                      }}
                                      className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 transition-colors"
                                      title="Buka validasi dan lihat lembar skor fisik pertandingan ini"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Validasi & Scorecard</span>
                                    </button>
                                    <span className="flex items-center gap-1 text-amber-500/80 group-hover:text-amber-400 font-medium">
                                      <Eye className="w-3 h-3" />
                                      <span>Lihat Skor</span>
                                    </span>
                                  </div>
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
                      {currentTieBreakerCols.map((col) => (
                        <th key={col.key} className={`px-4 py-3 text-right ${col.colorClass}`}>
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {loadingRankings ? (
                      <tr>
                        <td colSpan={4 + currentTieBreakerCols.length} className="px-4 py-10 text-center text-slate-500">
                          Memuat klasemen...
                        </td>
                      </tr>
                    ) : currentRankingsList.length === 0 ? (
                      <tr>
                        <td colSpan={4 + currentTieBreakerCols.length} className="px-4 py-10 text-center text-slate-500">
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
                              {currentTieBreakerCols.map((col) => {
                                const val = col.key === "total" ? (r.totalSkor ?? 0) : ((r as any)[col.key] ?? 0);
                                return (
                                  <td
                                    key={col.key}
                                    className={`px-4 py-3 text-right font-mono font-bold ${col.colorClass} ${
                                      col.key === "total" ? "text-white text-sm" : ""
                                    }`}
                                  >
                                    {val}
                                  </td>
                                );
                              })}
                            </tr>

                            {/* EXPANDABLE ROW RINCIAN NILAI PER RAMBAHAN */}
                            {isExpanded && (
                              <tr className="bg-slate-950/70 border-b border-slate-800">
                                <td colSpan={4 + currentTieBreakerCols.length} className="p-4 pl-12">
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
                                          {currentTieBreakerCols
                                            .filter((c) => c.key !== "total")
                                            .map((col) => (
                                              <span
                                                key={col.key}
                                                className={`px-2 py-0.5 rounded bg-slate-900 border border-slate-700/80 ${col.colorClass} font-bold`}
                                              >
                                                {col.label}: {(r as any)[col.key] ?? 0}
                                              </span>
                                            ))}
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
                                                    const catObj = categories.find((c) => c.id === selectedCatId || c.slug === selectedCatId);
                                                    const catSlug = catObj?.slug || "";
                                                    const arrowCount =
                                                      (activeStage === "ELIMINASI" ? catObj?.arrowEliminasi : catObj?.arrowKualifikasi) ||
                                                      rb.arrows?.length ||
                                                      6;
                                                    const numR =
                                                      (activeStage === "ELIMINASI" ? catObj?.rambahanEliminasi : catObj?.rambahanKualifikasi) ||
                                                      r.rambahanData?.length ||
                                                      6;
                                                    const arrows = (rb.arrows || []).map((a: any) => String(a ?? "").trim());
                                                    while (arrows.length < arrowCount) arrows.push("");

                                                    const realUniqueId = r.uniqueId || r.participantId || "";
                                                    const displayId =
                                                      r.uniqueId ||
                                                      (r.bantalan
                                                        ? `Bantalan ${r.bantalan}`
                                                        : r.participantId
                                                        ? r.participantId.slice(0, 8)
                                                        : "-");

                                                    const rNum = Number(rb.nomor || rbIdx + 1);

                                                    setSelectedScorecard({
                                                      pesertaName: displayName,
                                                      uniqueId: realUniqueId,
                                                      displayId: displayId,
                                                      participantId: r.participantId,
                                                      categorySlug: catSlug,
                                                      rambahanNomor: rNum,
                                                      arrows: arrows,
                                                      total: rb.totalRambahan ?? "-",
                                                      photoUrl: rb.photoUrl ? getPhotoUrl(rb.photoUrl) : undefined,
                                                      runnerName: rb.runnerName,
                                                      dataEntryName: rb.dataEntryName,
                                                      timestamp: rb.timestamp,
                                                      allRambahans: r.rambahanData || [],
                                                      arrowCount: arrowCount,
                                                      numRambahans: numR,
                                                      targetFaceType: catObj?.targetFaceType || "RING_6",
                                                    });
                                                    setModifiedRambahans({});
                                                    setEditArrowValues(arrows);
                                                    setActiveArrowIndex(0);
                                                    setIsEditingScorecard(false);
                                                  }}
                                                  className="hover:bg-slate-900/80 cursor-pointer transition-colors group"
                                                  title="Klik untuk melihat rincian scorecard"
                                                >
                                                  <td className="py-1.5 px-3 text-left font-sans font-medium text-slate-300 flex items-center justify-between gap-2">
                                                    <span>Rambahan {rb.nomor || rbIdx + 1}</span>
                                                    <div className="flex items-center gap-1.5">
                                                      <button
                                                        type="button"
                                                        onClick={(e) => {
                                                          e.stopPropagation();
                                                          openScorecardForEdit(r, rb, rbIdx);
                                                        }}
                                                        className="px-2 py-0.5 rounded text-[10px] bg-amber-500/10 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-medium flex items-center gap-1 transition-colors"
                                                        title="Koreksi / Validasi skor rambahan ini sebagai Admin Validator"
                                                      >
                                                        <Edit3 className="w-2.5 h-2.5" />
                                                        <span>Validasi</span>
                                                      </button>
                                                      <span className="text-[10px] text-slate-400 group-hover:text-slate-200 font-normal flex items-center gap-0.5 opacity-60 group-hover:opacity-100">
                                                        <Eye className="w-2.5 h-2.5" />
                                                        <span>Scorecard</span>
                                                      </span>
                                                    </div>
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

      {/* ── MODAL 2: DETAIL & VALIDASI SCORECARD RUNNER & DATA-ENTRY PER RAMBAHAN ── */}
      {selectedScorecard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => {
            setSelectedScorecard(null);
            setIsEditingScorecard(false);
          }}
        >
          <div
            className={`bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full overflow-hidden flex flex-col max-h-[92vh] transition-all duration-300 ${
              isEditingScorecard ? "max-w-4xl" : "max-w-2xl"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-red-950/60 to-slate-950">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-red-400 tracking-wider uppercase font-semibold">
                    Scorecard Rambahan {selectedScorecard.rambahanNomor}
                  </span>
                  {isEditingScorecard && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold animate-pulse">
                      Mode Validasi Aktif
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-white text-base leading-tight mt-0.5">
                  {selectedScorecard.pesertaName}
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  ID: {selectedScorecard.displayId || selectedScorecard.uniqueId || selectedScorecard.participantId || "-"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!isEditingScorecard ? (
                  <button
                    type="button"
                    onClick={() => {
                      const arrowCount = selectedScorecard.arrowCount || 6;
                      const arrows = (selectedScorecard.arrows || []).map((a: any) => String(a ?? "").trim());
                      while (arrows.length < arrowCount) arrows.push("");
                      setEditArrowValues(arrows);
                      setActiveArrowIndex(0);
                      setIsEditingScorecard(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Koreksi / Validasi</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingScorecard(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <span>Mode Tinjau</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setSelectedScorecard(null);
                    setIsEditingScorecard(false);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto">
              {/* Matriks Scorecard (Pilihan Seluruh Rambahan - Sinkron Multi-Rambahan) */}
              <div className="mb-5 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800 shadow-inner">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Matriks Scorecard ({selectedScorecard.numRambahans || 6} Rambahan)
                    </span>
                    {Object.keys(modifiedRambahans).length > 0 && (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                        <Edit3 className="w-3 h-3" />
                        <span>{Object.keys(modifiedRambahans).length} Rambahan Diedit</span>
                      </span>
                    )}
                  </div>
                  <div className="text-right flex items-center gap-1.5">
                    <span className="text-xs text-slate-400">Total Kumulatif:</span>
                    <span className="text-lg font-black font-mono text-amber-400">{modalCumulativeScore}</span>
                    <span className="text-xs text-slate-400">pts</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
                  {Array.from({ length: selectedScorecard.numRambahans || 6 }, (_, i) => i + 1).map((rNum) => {
                    const rData = getModalRambahanDisplay(rNum);
                    const isActive = selectedScorecard.rambahanNomor === rNum;
                    const isModified = Boolean(modifiedRambahans[rNum]);

                    return (
                      <button
                        key={rNum}
                        type="button"
                        onClick={() => switchModalRambahan(rNum)}
                        className={`p-2 rounded-lg border text-left transition-all relative flex flex-col justify-between min-h-[58px] cursor-pointer ${
                          isActive
                            ? "border-amber-500 bg-amber-950/80 ring-2 ring-amber-500 shadow-md text-white scale-[1.02]"
                            : isModified
                            ? "border-emerald-600 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-100"
                            : rData.hasScores
                            ? "border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200"
                            : "border-slate-800 bg-slate-950 hover:bg-slate-900/60 text-slate-500"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-bold flex items-center gap-1">
                            R{rNum}
                          </span>
                          {isActive ? (
                            <span className="text-[9px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.2 rounded">
                              Aktif
                            </span>
                          ) : isModified ? (
                            <span className="text-[9px] text-emerald-400 font-bold">
                              ✏️ Edit
                            </span>
                          ) : rData.hasScores ? (
                            <span className="text-[9px] text-emerald-400/90 font-bold">
                              ✓
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-600">-</span>
                          )}
                        </div>
                        <div className="mt-1 flex items-baseline justify-between w-full">
                          <span className="text-sm font-black font-mono">
                            {rData.hasScores ? rData.total : "-"}
                          </span>
                          {rData.hasScores && rData.scores.length > 0 && (
                            <span className="text-[9px] text-slate-400 font-mono truncate max-w-[65px]">
                              {rData.scores.join(" ")}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isEditingScorecard ? (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  {/* Kolom Kiri: Foto Fisik Scorecard sebagai Referensi */}
                  <div className="md:col-span-5 space-y-2">
                    <span className="text-xs font-bold text-slate-300 block">
                      Foto Lembar Skor (Referensi):
                    </span>
                    {selectedScorecard.photoUrl ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group flex flex-col items-center">
                        <img
                          src={selectedScorecard.photoUrl}
                          alt="Foto Scorecard"
                          className="w-full max-h-[380px] object-contain rounded-lg"
                        />
                        <a
                          href={selectedScorecard.photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-medium flex items-center gap-1 border border-slate-700"
                        >
                          <span>Buka Foto Penuh</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-500">
                        Foto fisik lembar skor tidak ditemukan di antrean runner.
                      </div>
                    )}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1">
                      <div className="flex justify-between text-slate-400">
                        <span>Runner:</span>
                        <span className="font-semibold text-slate-200">{selectedScorecard.runnerName || "—"}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Entri Sebelumnya:</span>
                        <span className="font-semibold text-emerald-400">{selectedScorecard.dataEntryName || "—"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Kolom Kanan: Keypad FESPATI & Kotak Arrow Interaktif */}
                  <div className="md:col-span-7 space-y-4">
                    {/* Kotak-kotak Arrow Interaktif */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-300">
                          Kotak Nilai Panah (Pilih kotak untuk mengedit):
                        </span>
                        <button
                          type="button"
                          onClick={() => handleKeypadEdit("CLR")}
                          className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 font-medium transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset Semua</span>
                        </button>
                      </div>
                      <div
                        className={`grid gap-2 ${
                          editArrowValues.length === 9
                            ? "grid-cols-3 sm:grid-cols-9"
                            : editArrowValues.length === 8
                            ? "grid-cols-4 sm:grid-cols-8"
                            : editArrowValues.length === 5
                            ? "grid-cols-5"
                            : editArrowValues.length === 4
                            ? "grid-cols-4"
                            : editArrowValues.length === 3
                            ? "grid-cols-3"
                            : editArrowValues.length === 10
                            ? "grid-cols-5 sm:grid-cols-10"
                            : "grid-cols-6"
                        }`}
                      >
                        {editArrowValues.map((arrVal, aIdx) => {
                          const str = String(arrVal || "").trim();
                          const isActive = activeArrowIndex === aIdx;
                          const isPlus = str === "+" || str.toUpperCase() === "X";
                          const is6 = str === "6";
                          const is5 = str === "5";
                          const isMiss = str.toUpperCase() === "M";

                          return (
                            <button
                              key={aIdx}
                              type="button"
                              onClick={() => setActiveArrowIndex(aIdx)}
                              className={`h-14 rounded-xl flex flex-col items-center justify-center font-mono font-bold text-base transition-all ${
                                isActive
                                  ? "ring-2 ring-amber-400 bg-amber-500/20 border-2 border-amber-400 scale-105 shadow-lg shadow-amber-500/10 text-white"
                                  : isPlus
                                  ? "bg-red-500/20 border border-red-500/40 text-red-400"
                                  : is6
                                  ? "bg-blue-500/20 border border-blue-500/40 text-blue-400"
                                  : is5
                                  ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400"
                                  : isMiss
                                  ? "bg-slate-900 border border-slate-700 text-slate-500"
                                  : "bg-slate-950 border border-slate-800 text-slate-400 hover:border-slate-700"
                              }`}
                            >
                              <span className="text-[9px] font-sans text-slate-500 -mt-1 font-normal">A{aIdx + 1}</span>
                              <span className="text-lg leading-tight">{str || "·"}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Summary Kalkulasi Skor */}
                    {(() => {
                      const tf = normalizeTargetFace(selectedScorecard.targetFaceType);
                      const calc = calculateLocalScoresDynamic(editArrowValues, tf);
                      const cols = getTieBreakerColumns(tf);
                      return (
                        <div className={`grid grid-cols-${cols.length} gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-center font-mono`}>
                          {cols.map((col) => (
                            <div key={col.key}>
                              <span className={`text-[10px] uppercase font-sans font-bold block ${col.colorClass}`}>
                                {col.label}
                              </span>
                              <span className={`text-xl font-bold ${col.colorClass}`}>
                                {(calc as any)[col.key] ?? 0}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* Keypad On-screen Dinamis Berdasarkan Target Face */}
                    <div className="space-y-2 pt-1">
                      {(() => {
                        const tf = normalizeTargetFace(selectedScorecard.targetFaceType);
                        const buttons = getKeypadButtons(tf);
                        const gridClass = tf === "MEGA_MENDUNG" ? "grid-cols-4" : (tf === "PUTA" || tf === "RING_PUTA") ? "grid-cols-2" : "grid-cols-3";
                        return (
                          <div className={`grid ${gridClass} gap-2`}>
                            {buttons.map((btn) => (
                              <button
                                key={btn.value}
                                type="button"
                                onClick={() => handleKeypadEdit(btn.value)}
                                className={`h-12 rounded-xl flex items-center justify-center shadow transition-colors active:scale-95 ${btn.className}`}
                                title={btn.title}
                              >
                                {btn.label}
                              </button>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Tombol Navigasi Panah Sebelumnya / Selanjutnya */}
                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveArrowIndex((idx) => Math.max(0, idx - 1))}
                          disabled={activeArrowIndex === 0}
                          className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                        >
                          ◀ Panah Sebelumnya
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveArrowIndex((idx) => Math.min(editArrowValues.length - 1, idx + 1))}
                          disabled={activeArrowIndex === editArrowValues.length - 1}
                          className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                        >
                          Panah Berikutnya ▶
                        </button>
                      </div>

                      <p className="text-[10px] text-slate-500 text-center italic pt-1">
                        Tip: Anda juga dapat menggunakan keyboard fisik (angka 1-6, +, x, m, Backspace, panah kiri/kanan).
                      </p>
                    </div>

                    {/* Tombol Aksi Simpan & Batal */}
                    <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setIsEditingScorecard(false)}
                        disabled={isSavingScore}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveScoreValidation}
                        disabled={isSavingScore}
                        className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50 active:scale-95"
                      >
                        {isSavingScore ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            <span>
                              {Object.keys(modifiedRambahans).length > 1
                                ? `Simpan Validasi (${Object.keys(modifiedRambahans).length} Rambahan)`
                                : "Simpan Validasi Skor"}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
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
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-300">
                        Nilai Anak Panah Rambahan #{selectedScorecard.rambahanNomor}:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const maxA = selectedScorecard.arrowCount || 6;
                          const curRNum = selectedScorecard.rambahanNomor || 1;
                          const currentSrc = modifiedRambahans[curRNum] || (selectedScorecard.arrows || []);
                          const arrows = currentSrc.map((a: any) => String(a ?? "").trim());
                          while (arrows.length < maxA) arrows.push("");
                          setEditArrowValues(arrows.slice(0, maxA));
                          setActiveArrowIndex(0);
                          setIsEditingScorecard(true);
                        }}
                        className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Koreksi Nilai Ini</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const curRNum = selectedScorecard.rambahanNomor || 1;
                          const currentArrows = modifiedRambahans[curRNum] || selectedScorecard.arrows || [];
                          return currentArrows.map((arr: any, aIdx: number) => {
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
                          });
                        })()}
                      </div>
                      <div className="text-right pl-3 border-l border-slate-800">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Total</span>
                        <span className="text-xl font-bold font-mono text-white">
                          {(() => {
                            const curRNum = selectedScorecard.rambahanNomor || 1;
                            return getModalRambahanDisplay(curRNum).total;
                          })()}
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
              )}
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

            <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  handleOpenScorecardForMatch(selectedMatch, selectedMatch.roundTitle);
                  setSelectedMatch(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Buka Validasi & View Scorecard</span>
              </button>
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
