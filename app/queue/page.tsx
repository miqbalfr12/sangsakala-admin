"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import { io, Socket } from "socket.io-client";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import {
  isKeyAllowed,
  getTieBreakerColumns,
  calculateLocalScoresDynamic,
  normalizeTargetFace,
} from "@/lib/targetFace";

import {
  QueueItem,
  ScorecardModalState,
  ViewerData,
  SelectedMatch,
} from "./_components/types";
import { QueueHeader } from "./_components/QueueHeader";
import { QueueSidebar } from "./_components/QueueSidebar";
import { RankingsSection } from "./_components/RankingsSection";
import { ScorecardModal } from "./_components/ScorecardModal";
import { QueuePhotoModal } from "./_components/QueuePhotoModal";
import { AduanMatchModal } from "./_components/AduanMatchModal";

export default function QueuePage() {
  const [activeEvent, setActiveEvent] = useState<{ id: string; slug: string; name: string } | null>(
    null
  );
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [switchingEvent, setSwitchingEvent] = useState(false);
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [queueSearchQuery, setQueueSearchQuery] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [activeStage, setActiveStage] = useState<"KUALIFIKASI" | "ELIMINASI" | "ADUAN">(
    "KUALIFIKASI"
  );
  const [aduanRound, setAduanRound] = useState<
    "ALL" | "1/16" | "1/8" | "1/4" | "SEMIFINAL" | "FINAL"
  >("ALL");

  const [viewerData, setViewerData] = useState<ViewerData>({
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
  const [selectedScorecard, setSelectedScorecard] = useState<ScorecardModalState | null>(null);

  // State untuk mode edit validator skor admin
  const [isEditingScorecard, setIsEditingScorecard] = useState(false);
  const [editArrowValues, setEditArrowValues] = useState<string[]>([]);
  const [activeArrowIndex, setActiveArrowIndex] = useState(0);
  const [modifiedRambahans, setModifiedRambahans] = useState<Record<number, string[]>>({});
  const [isSavingScore, setIsSavingScore] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<SelectedMatch | null>(null);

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
      const evRes = await fetchApi("/admin/events");
      let activeEv: any = null;
      if (evRes.success && evRes.events) {
        setEventsList(evRes.events);
        activeEv =
          evRes.events.find((e: any) => e.slug === evRes.activeEventSlug) || evRes.events[0];
      }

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

          const currentValid = sorted.find(
            (c: any) => c.id === selectedCatIdRef.current || c.slug === selectedCatIdRef.current
          );
          const nextCatId = currentValid
            ? currentValid.id
            : sorted.length > 0
            ? sorted[0].id
            : "";
          setSelectedCatId(nextCatId);
          selectedCatIdRef.current = nextCatId;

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
        toast.success(
          res.message || `Event aktif diubah ke: ${res.activeEvent?.name || newSlug}`,
          { id: toastId }
        );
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
      const res = await fetchApi(
        `/queue?status=${queueStatusRef.current}${eventQuery}&_t=${Date.now()}`
      );
      if (res.success) {
        const fetchedItems = res.data || [];
        setQueueItems(fetchedItems);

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
            const newPhoto = getPhotoUrl(
              matchingQueueItem.photoUrl || matchingQueueItem["URL Foto"]
            );
            const oldPhoto = currentSelected.photoUrl;

            if (
              newPhoto &&
              (newPhoto !== oldPhoto ||
                matchingQueueItem.createdAt !== currentSelected.timestamp)
            ) {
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

    const catList = overrideCats || categories;
    const catObj = catList.find((c) => c.id === catId || c.slug === catId);
    const targetIdentifier = catObj?.id || catId;
    const evSlug = overrideEvSlug || activeEventRef.current?.slug;
    const eventQuery = evSlug ? `?event=${encodeURIComponent(evSlug)}` : "";

    if (!isSilent) setLoadingRankings(true);
    try {
      const res = await fetchApi(`/scores/viewer/${targetIdentifier}${eventQuery}`);
      if (res.success) {
        setViewerData({
          kualifikasi: res.parsedPesertaData || [],
          eliminasi: res.parsedEliminasiData || [],
          aduan: res.parsedAduanData || null,
        });
      } else {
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
      return (
        name.includes(q) ||
        id.includes(q) ||
        runner.includes(q) ||
        de.includes(q) ||
        kat.includes(q)
      );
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

  // Helper Tampilan tiap Rambahan dalam Modal Scorecard
  const getModalRambahanDisplay = (rNum: number) => {
    if (!selectedScorecard)
      return {
        total: "-" as number | string,
        hasScores: false,
        isModified: false,
        scores: [] as string[],
      };
    const isActive = selectedScorecard.rambahanNomor === rNum;
    const currentModified =
      isActive && isEditingScorecard ? editArrowValues : modifiedRambahans[rNum];
    const tf = normalizeTargetFace(selectedScorecard.targetFaceType || currentTargetFace);

    if (
      currentModified &&
      currentModified.some((v) => v.trim() !== "" && v.trim() !== "-")
    ) {
      const calc = calculateLocalScoresDynamic(currentModified, tf);
      return {
        total: calc.total,
        hasScores: true,
        isModified: Boolean(modifiedRambahans[rNum] || (isActive && isEditingScorecard)),
        scores: currentModified.filter((s) => s.trim() !== "" && s.trim() !== "-"),
      };
    }

    const rec = (selectedScorecard.allRambahans || []).find(
      (r: any) => Number(r.nomor) === rNum
    );
    if (
      rec &&
      rec.arrows &&
      rec.arrows.some(
        (v: any) => v !== undefined && v !== null && v !== "" && v !== "-"
      )
    ) {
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
    const nextPhoto = targetRec?.photoUrl
      ? getPhotoUrl(targetRec.photoUrl)
      : selectedScorecard.photoUrl;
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

    const tahapanStr = String(item.Tahapan || item.tahapan || "KUALIFIKASI").toUpperCase();
    const isAduan = tahapanStr.includes("ADUAN");
    const isElim = tahapanStr.includes("ELIM");
    const stage = isAduan ? "ADUAN" : isElim ? "ELIMINASI" : "KUALIFIKASI";
    if (activeStage !== stage && (stage === "KUALIFIKASI" || stage === "ELIMINASI")) {
      setActiveStage(stage);
    }

    const arrowCount =
      (stage === "ADUAN"
        ? catObj?.arrowAduan
        : stage === "ELIMINASI"
        ? catObj?.arrowEliminasi
        : catObj?.arrowKualifikasi) || Number(item.arrowCount || item.Arrow || 6);
    const numR =
      (stage === "ADUAN"
        ? catObj?.rambahanAduan
        : stage === "ELIMINASI"
        ? catObj?.rambahanEliminasi
        : catObj?.rambahanKualifikasi) || 6;

    let targetRNum = 1;
    if (typeof item.targetRambahan === "number" && item.targetRambahan > 0) {
      targetRNum = item.targetRambahan;
    } else if (typeof item.TargetRambahan === "number" && item.TargetRambahan > 0) {
      targetRNum = item.TargetRambahan;
    } else {
      const match = tahapanStr.match(/rambahan\s*(\d+)/i) || tahapanStr.match(/r(\d+)/i);
      if (match) targetRNum = parseInt(match[1], 10);
    }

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
    }

    const currentRambahanRecord = allRambahans.find(
      (r: any) => Number(r.nomor) === targetRNum
    );

    let resolvedArrows: any[] = [];
    if (currentRambahanRecord?.arrows && currentRambahanRecord.arrows.length > 0) {
      resolvedArrows = currentRambahanRecord.arrows.map((a: any) => String(a ?? "").trim());
    } else if (item.scores && Array.isArray(item.scores) && item.scores.length > 0) {
      resolvedArrows = item.scores.map((a: any) => String(a ?? "").trim());
    }
    while (resolvedArrows.length < arrowCount) resolvedArrows.push("");

    const realUniqueId =
      item["ID Peserta"] || item.uniqueId || participant?.uniqueId || participantId || "";
    const displayId =
      item["ID Peserta"] ||
      item.uniqueId ||
      participant?.uniqueId ||
      (participant?.bantalan ? `Bantalan ${participant.bantalan}` : "-");

    setSelectedScorecard({
      pesertaName: item["Nama Peserta"] || item.participantName || participant?.nama || "Peserta",
      uniqueId: realUniqueId,
      displayId: displayId,
      participantId: participantId,
      categorySlug: resolvedCatSlug,
      rambahanNomor: targetRNum,
      arrows: resolvedArrows,
      total: currentRambahanRecord?.totalRambahan ?? item.totalScore ?? "-",
      photoUrl: photo || (currentRambahanRecord?.photoUrl ? getPhotoUrl(currentRambahanRecord.photoUrl) : undefined),
      runnerName: item.Runner || item.runnerName,
      dataEntryName: item["Data-Entry"] || item.dataEntryName,
      timestamp: item.Timestamp || item.createdAt,
      tahapan: item.Tahapan || item.tahapan,
      allRambahans: allRambahans,
      arrowCount: arrowCount,
      numRambahans: numR,
      targetFaceType: catObj?.targetFaceType || "RING_6",
    });
    setModifiedRambahans({});
    setEditArrowValues(resolvedArrows);
    setActiveArrowIndex(0);
    setIsEditingScorecard(true);
  };

  const handleOpenScorecardForMatch = (match: any, roundTitle?: string) => {
    const qItem = queueItems.find((q: any) => {
      const isMatchSame =
        (q.aduanMatchId && q.aduanMatchId === match.id) ||
        (q.matchNumber && q.matchNumber === match.matchNumber);
      const isPartSame = match.participants?.some(
        (p: any) =>
          p.id &&
          (p.id === q.participantId || p.uniqueId === q["ID Peserta"] || p.uniqueId === q.uniqueId)
      );
      return isMatchSame || isPartSame;
    });

    if (qItem) {
      openScorecardForQueueItem(qItem);
      return;
    }

    const firstPart =
      match.participants?.find((p: any) => p.name && p.name !== "BYE") || match.participants?.[0];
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
      scores:
        firstPart.details
          ?.filter((d: any) => !d.header.startsWith("R") && d.header !== "SO")
          .map((d: any) => d.value) || [],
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
      if (
        (e.target as HTMLElement)?.tagName === "INPUT" ||
        (e.target as HTMLElement)?.tagName === "TEXTAREA"
      )
        return;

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

  // Simpan Koreksi Skor oleh Admin Validator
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
          : selectedScorecard.participantId || selectedScorecard.uniqueId;

      const res = await fetchApi("/scores/input", {
        method: "POST",
        body: JSON.stringify({
          eventSlug: activeEventRef.current?.slug || activeEvent?.slug,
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

  const currentRankingsList =
    activeStage === "KUALIFIKASI"
      ? viewerData.kualifikasi
      : activeStage === "ELIMINASI"
      ? viewerData.eliminasi
      : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <QueueHeader
        eventsList={eventsList}
        activeEvent={activeEvent}
        switchingEvent={switchingEvent}
        onSwitchEvent={handleSwitchEvent}
        isSocketConnected={isSocketConnected}
        onRefresh={() => {
          loadQueue();
          loadRankings();
        }}
      />

      {/* Grid: Antrean Kiri, Klasemen Kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Antrean Scorecard (5 cols) */}
        <QueueSidebar
          filteredQueueItems={filteredQueueItems}
          loadingQueue={loadingQueue}
          queueStatus={queueStatus}
          setQueueStatus={setQueueStatus}
          queueSearchQuery={queueSearchQuery}
          setQueueSearchQuery={setQueueSearchQuery}
          getPhotoUrl={getPhotoUrl}
          onOpenScorecardForQueueItem={openScorecardForQueueItem}
        />

        {/* Kolom Kanan: Live Rankings FESPATI (7 cols) */}
        <RankingsSection
          categories={categories}
          selectedCatId={selectedCatId}
          setSelectedCatId={setSelectedCatId}
          activeStage={activeStage}
          setActiveStage={setActiveStage}
          aduanRound={aduanRound}
          setAduanRound={setAduanRound}
          loadingRankings={loadingRankings}
          viewerData={viewerData}
          currentRankingsList={currentRankingsList}
          currentTieBreakerCols={currentTieBreakerCols}
          expandedRows={expandedRows}
          toggleRow={toggleRow}
          onSelectMatch={setSelectedMatch}
          onOpenScorecardForMatch={handleOpenScorecardForMatch}
          onOpenScorecardForEdit={openScorecardForEdit}
          onSelectScorecard={(sc) => {
            setSelectedScorecard(sc);
            setModifiedRambahans({});
            setEditArrowValues(sc.arrows);
            setActiveArrowIndex(0);
            setIsEditingScorecard(false);
          }}
          getPhotoUrl={getPhotoUrl}
        />
      </div>

      {/* MODAL 1: PREVIEW FOTO KARTU ANTREAN (LIGHTBOX) */}
      <QueuePhotoModal
        previewPhoto={previewPhoto}
        onClose={() => setPreviewPhoto(null)}
      />

      {/* MODAL 2: DETAIL & VALIDASI SCORECARD RUNNER & DATA-ENTRY PER RAMBAHAN */}
      <ScorecardModal
        selectedScorecard={selectedScorecard}
        onClose={() => {
          setSelectedScorecard(null);
          setIsEditingScorecard(false);
        }}
        isEditingScorecard={isEditingScorecard}
        setIsEditingScorecard={setIsEditingScorecard}
        editArrowValues={editArrowValues}
        setEditArrowValues={setEditArrowValues}
        activeArrowIndex={activeArrowIndex}
        setActiveArrowIndex={setActiveArrowIndex}
        modifiedRambahans={modifiedRambahans}
        setModifiedRambahans={setModifiedRambahans}
        isSavingScore={isSavingScore}
        handleSaveScoreValidation={handleSaveScoreValidation}
        modalCumulativeScore={modalCumulativeScore}
        getModalRambahanDisplay={getModalRambahanDisplay}
        switchModalRambahan={switchModalRambahan}
        handleKeypadEdit={handleKeypadEdit}
      />

      {/* MODAL 3: DETAIL SKOR MATCH ADUAN (TABEL ANAK PANAH) */}
      <AduanMatchModal
        selectedMatch={selectedMatch}
        onClose={() => setSelectedMatch(null)}
        onOpenScorecardForMatch={handleOpenScorecardForMatch}
      />
    </div>
  );
}
