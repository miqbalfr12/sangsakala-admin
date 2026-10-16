"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { fetchApi } from "@/lib/api";
import {
  FileSpreadsheet,
  Search,
  Download,
  Printer,
  RefreshCw,
  Trophy,
  Target,
  Swords,
  CheckCircle2,
  ArrowUpDown,
  Edit3,
  X,
  Save,
  Clock,
  UserCheck,
  ExternalLink,
  RotateCcw,
  AlertCircle,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

// Helper kalkulasi skor lokal untuk live feedback
function calculateLocalScores(arrows: string[]) {
  let total = 0;
  let jmlPlus = 0;
  let jml6 = 0;
  let jml5 = 0;

  for (const a of arrows) {
    const s = String(a || "").trim();
    if (!s || s === "-" || s.toUpperCase() === "M") continue;

    if (s === "+" || s.toUpperCase() === "X") {
      total += 6;
      jmlPlus += 1;
    } else {
      const num = parseInt(s, 10);
      if (!isNaN(num)) {
        total += num;
        if (num === 6) jml6 += 1;
        else if (num === 5) jml5 += 1;
      }
    }
  }

  return { total, jmlPlus, jml6, jml5 };
}

// Helper URL foto
function getPhotoUrl(path?: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) return path;
  const defaultBase =
    typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
      ? "https://api.sangsakala.com"
      : "http://localhost:4000";
  const apiBase = process.env.NEXT_PUBLIC_API_URL || defaultBase;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBase}${cleanPath}`;
}

// Helper konversi index angka ke huruf kolom Excel (0 -> A, 25 -> Z, 26 -> AA, dst)
function getColumnLetter(colIndex: number): string {
  let letter = "";
  colIndex++; // 1-indexed
  while (colIndex > 0) {
    const rem = (colIndex - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    colIndex = Math.floor((colIndex - 1) / 26);
  }
  return letter;
}

export default function CategorySheetPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [sheetData, setSheetData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewStage, setViewStage] = useState<"all" | "kualifikasi" | "eliminasi" | "aduan">("all");
  const [sortBy, setSortBy] = useState<"gbt" | "reg_asc" | "rank_kual" | "name">("gbt");
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  // State Modal Validasi Skor
  const [selectedValidationModal, setSelectedValidationModal] = useState<{
    participant: any;
    stage: "KUALIFIKASI" | "ELIMINASI";
    activeRNum: number;
    arrowCount: number;
    numRambahans: number;
    allRambahans: any[];
    photoUrl?: string;
  } | null>(null);

  const [editArrowValues, setEditArrowValues] = useState<string[]>([]);
  const [activeArrowIndex, setActiveArrowIndex] = useState(0);
  const [modifiedRambahans, setModifiedRambahans] = useState<Record<number, string[]>>({});
  const [isSavingScore, setIsSavingScore] = useState(false);

  // State Modal Validasi Skor Babak Aduan
  const [selectedAduanModal, setSelectedAduanModal] = useState<{
    row: any;
    roundKey: string;
    detail: any;
    activeAthlete: "A" | "B";
    activeRNum: number;
    arrowCount: number;
    numRambahans: number;
    athleteA: {
      id: string;
      name: string;
      uniqueId: string;
      gbt: string;
      kontingen: string;
      allRambahans: any[];
      photoUrl?: string;
    };
    athleteB?: {
      id: string;
      name: string;
      uniqueId: string;
      gbt: string;
      kontingen: string;
      allRambahans: any[];
      photoUrl?: string;
    } | null;
  } | null>(null);

  const [aduanEditArrows, setAduanEditArrows] = useState<string[]>([]);
  const [aduanActiveArrowIndex, setAduanActiveArrowIndex] = useState(0);
  const [aduanModifiedRambahans, setAduanModifiedRambahans] = useState<Record<string, string[]>>({});
  const [isSavingAduanScore, setIsSavingAduanScore] = useState(false);

  // Shootoff state in Aduan modal
  const [showShootoffSection, setShowShootoffSection] = useState(false);
  const [aduanShootoffScoreA, setAduanShootoffScoreA] = useState("");
  const [aduanShootoffScoreB, setAduanShootoffScoreB] = useState("");
  const [aduanShootoffWinner, setAduanShootoffWinner] = useState<"A" | "B" | null>(null);
  const [aduanShootoffClosest, setAduanShootoffClosest] = useState<"A" | "B" | null>(null);
  const [isSavingShootoff, setIsSavingShootoff] = useState(false);

  const selectedCatIdRef = useRef(selectedCatId);
  useEffect(() => {
    selectedCatIdRef.current = selectedCatId;
  }, [selectedCatId]);

  // Load Categories list
  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        const sorted = sortCategoriesCanonical(res.categories);
        setCategories(sorted);
        if (!selectedCatId && sorted.length > 0) {
          setSelectedCatId(sorted[0].id);
        }
      } else if (res.message) {
        toast.error(res.message);
      }
    } catch (err: any) {
      console.error("Gagal memuat kategori:", err);
      toast.error(err?.message || "Gagal memuat kategori");
    }
  };

  // Load Sheet Data for selected category
  const loadSheetData = async (catId: string, isSilent = false) => {
    if (!catId) return;
    if (!isSilent) setLoading(true);
    try {
      const res = await fetchApi(`/admin/category-sheet/${catId}`);
      if (res.success) {
        setSheetData(res);
      } else {
        if (!isSilent) toast.error(res.message || "Gagal memuat data sheet");
      }
    } catch {
      if (!isSilent) toast.error("Terjadi kesalahan jaringan");
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedCatId) {
      loadSheetData(selectedCatId);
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
      if (selectedCatIdRef.current) loadSheetData(selectedCatIdRef.current, true);
    });

    socket.on("disconnect", () => {
      setIsSocketConnected(false);
    });

    let refreshDebounce: NodeJS.Timeout | null = null;
    const triggerSilentRefresh = () => {
      if (refreshDebounce) clearTimeout(refreshDebounce);
      refreshDebounce = setTimeout(() => {
        if (selectedCatIdRef.current) loadSheetData(selectedCatIdRef.current, true);
      }, 500);
    };

    socket.on("livescore_updated", triggerSilentRefresh);
    socket.on("score_updated", triggerSilentRefresh);
    socket.on("item_completed", triggerSilentRefresh);
    socket.on("queue_completed", triggerSilentRefresh);
    socket.on("queue_added", triggerSilentRefresh);
    socket.on("new_queue_item", triggerSilentRefresh);
    socket.on("queue_updated", triggerSilentRefresh);

    const fallbackInterval = setInterval(() => {
      if (!socket.connected && selectedCatIdRef.current) {
        loadSheetData(selectedCatIdRef.current, true);
      }
    }, 60000);

    return () => {
      if (refreshDebounce) clearTimeout(refreshDebounce);
      clearInterval(fallbackInterval);
      socket.disconnect();
    };
  }, []);

  const activeCategory = sheetData?.category || categories.find((c) => c.id === selectedCatId);
  const numRambahanKual = activeCategory?.rambahanKualifikasi || 6;
  const numRambahanElim = activeCategory?.rambahanEliminasi || 6;

  // Helper buka modal validasi skor
  const openValidationModal = (row: any, stage: "KUALIFIKASI" | "ELIMINASI", rNum: number) => {
    const arrowCount =
      (stage === "ELIMINASI" ? activeCategory?.arrowEliminasi : activeCategory?.arrowKualifikasi) || 6;
    const numR = (stage === "ELIMINASI" ? numRambahanElim : numRambahanKual) || 6;
    const allRambahans = (stage === "ELIMINASI" ? row.eliminasi?.rambahans : row.kualifikasi?.rambahans) || [];

    const targetRb = allRambahans.find((rb: any) => Number(rb.nomor) === rNum);
    const arrows = (targetRb?.arrows || []).map((a: any) => String(a ?? "").trim());
    while (arrows.length < arrowCount) arrows.push("");

    const photo = targetRb?.photoUrl || row.photoUrl || undefined;

    setSelectedValidationModal({
      participant: row,
      stage,
      activeRNum: rNum,
      arrowCount,
      numRambahans: numR,
      allRambahans,
      photoUrl: photo ? getPhotoUrl(photo) : undefined,
    });
    setModifiedRambahans({});
    setEditArrowValues(arrows.slice(0, arrowCount));
    setActiveArrowIndex(0);
  };

  // Helper display nilai & status rambahan modal
  const getModalRambahanDisplay = (rNum: number) => {
    if (!selectedValidationModal) return { arrows: [], total: "-", isModified: false, hasOriginal: false };
    const modified = modifiedRambahans[rNum];
    if (modified) {
      const calc = calculateLocalScores(modified);
      return {
        arrows: modified,
        total: calc.total,
        isModified: true,
        hasOriginal: true,
      };
    }

    const orig = selectedValidationModal.allRambahans.find((rb: any) => Number(rb.nomor) === rNum);
    if (orig) {
      return {
        arrows: orig.arrows || [],
        total: orig.totalRambahan ?? calculateLocalScores(orig.arrows || []).total,
        isModified: false,
        hasOriginal: true,
      };
    }

    return {
      arrows: [],
      total: "-",
      isModified: false,
      hasOriginal: false,
    };
  };

  // Hitung Total Kumulatif Modal
  const modalCumulativeScore = useMemo(() => {
    if (!selectedValidationModal) return 0;
    let sum = 0;
    for (let r = 1; r <= selectedValidationModal.numRambahans; r++) {
      const disp = getModalRambahanDisplay(r);
      if (typeof disp.total === "number") {
        sum += disp.total;
      }
    }
    return sum;
  }, [selectedValidationModal, modifiedRambahans, editArrowValues]);

  // Beralih Rambahan dalam Modal
  const switchModalRambahan = (targetRNum: number) => {
    if (!selectedValidationModal || selectedValidationModal.activeRNum === targetRNum) return;

    const currentRNum = selectedValidationModal.activeRNum;
    const currentArrows = [...editArrowValues];

    // Simpan rambahan saat ini ke modifiedRambahans jika ada nilainya
    const hasValues = currentArrows.some((v) => v.trim() !== "" && v.trim() !== "-");
    const updatedModified = { ...modifiedRambahans };
    if (hasValues) {
      updatedModified[currentRNum] = currentArrows;
      setModifiedRambahans(updatedModified);
    }

    // Ambil panah rambahan target
    const maxA = selectedValidationModal.arrowCount;
    let nextArrows: string[] = [];
    if (updatedModified[targetRNum]) {
      nextArrows = [...updatedModified[targetRNum]];
    } else {
      const targetRb = selectedValidationModal.allRambahans.find((rb: any) => Number(rb.nomor) === targetRNum);
      if (targetRb?.arrows && targetRb.arrows.length > 0) {
        nextArrows = targetRb.arrows.map((a: any) => String(a ?? "").trim());
      }
    }
    while (nextArrows.length < maxA) nextArrows.push("");
    nextArrows = nextArrows.slice(0, maxA);

    // Cari foto spesifik rambahan jika ada
    const targetRbObj = selectedValidationModal.allRambahans.find((rb: any) => Number(rb.nomor) === targetRNum);
    const photo = targetRbObj?.photoUrl || selectedValidationModal.participant.photoUrl || undefined;

    setSelectedValidationModal((prev) =>
      prev
        ? {
            ...prev,
            activeRNum: targetRNum,
            photoUrl: photo ? getPhotoUrl(photo) : undefined,
          }
        : null
    );

    setEditArrowValues(nextArrows);
    setActiveArrowIndex(0);
  };

  // Handler Keypad
  const handleKeypadEdit = (val: string) => {
    setEditArrowValues((prev) => {
      const next = [...prev];
      if (val === "DEL") {
        next[activeArrowIndex] = "";
      } else if (val === "CLR") {
        const cleared = new Array(next.length).fill("");
        if (selectedValidationModal) {
          const curR = selectedValidationModal.activeRNum;
          setModifiedRambahans((m) => ({ ...m, [curR]: cleared }));
        }
        return cleared;
      } else {
        next[activeArrowIndex] = val;
        if (activeArrowIndex < next.length - 1) {
          setActiveArrowIndex((idx) => idx + 1);
        }
      }
      if (selectedValidationModal) {
        const curR = selectedValidationModal.activeRNum;
        setModifiedRambahans((m) => ({ ...m, [curR]: next }));
      }
      return next;
    });
  };

  // Keyboard Listener saat Modal Aktif
  useEffect(() => {
    if (!selectedValidationModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;

      const key = e.key;
      if (["1", "2", "3", "4", "5", "6"].includes(key)) {
        e.preventDefault();
        handleKeypadEdit(key);
      } else if (key === "+" || key.toLowerCase() === "x") {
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
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedValidationModal, activeArrowIndex, editArrowValues.length]);

  // Simpan Validasi Skor Batch Multi-Rambahan
  const handleSaveScoreValidation = async () => {
    if (!selectedValidationModal) return;

    const currentRNum = selectedValidationModal.activeRNum;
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
      const catSlug = activeCategory?.slug || selectedCatId;
      const idToSubmit =
        selectedValidationModal.participant.uniqueId &&
        !selectedValidationModal.participant.uniqueId.startsWith("Bantalan ") &&
        selectedValidationModal.participant.uniqueId !== "-"
          ? selectedValidationModal.participant.uniqueId
          : selectedValidationModal.participant.participantId;

      const res = await fetchApi("/scores/input", {
        method: "POST",
        body: JSON.stringify({
          idPeserta: idToSubmit,
          kategori: catSlug,
          tahapan: selectedValidationModal.stage,
          rambahans: rambahansPayload,
          dataEntryName: "Admin (Sheet Validator)",
          photoUrl: selectedValidationModal.photoUrl,
        }),
      });

      if (res.success) {
        toast.success(
          rambahansPayload.length > 1
            ? `Berhasil memvalidasi skor ${rambahansPayload.length} rambahan (${selectedValidationModal.participant.name})`
            : `Berhasil memvalidasi skor Rambahan #${currentRNum} (${selectedValidationModal.participant.name})`,
          { id: toastId }
        );
        setSelectedValidationModal(null);
        setModifiedRambahans({});
        if (selectedCatId) {
          loadSheetData(selectedCatId, true);
        }
      } else {
        toast.error(res.message || "Gagal menyimpan validasi skor", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server untuk menyimpan skor", { id: toastId });
    } finally {
      setIsSavingScore(false);
    }
  };

  // ── HELPER & HANDLER MODAL VALIDASI SKOR BABAK ADUAN ──
  const openAduanValidationModal = (row: any, roundKey: string) => {
    const detail = row.aduan?.roundDetails?.[roundKey];
    if (!detail) {
      toast.error("Data babak aduan peserta belum tersedia atau belum dijadwalkan.");
      return;
    }

    const numR = activeCategory?.rambahanAduan || 2;
    const arrowCount = activeCategory?.arrowAduan || 6;

    const athleteA = {
      id: row.participantId,
      name: row.name,
      uniqueId: row.uniqueId,
      gbt: row.gbt || (row.aduan?.seed ? `#${row.aduan.seed}` : "-"),
      kontingen: row.kontingen || "-",
      allRambahans: detail.rambahans || [],
      photoUrl: detail.rambahans?.[0]?.photoUrl || row.photoUrl || undefined,
    };

    let athleteB = null;
    if (detail.opponent) {
      const oppRow = sheetData?.rows?.find((r: any) => r.participantId === detail.opponent.id);
      athleteB = {
        id: detail.opponent.id,
        name: detail.opponent.name,
        uniqueId: detail.opponent.uniqueId || oppRow?.uniqueId || "-",
        gbt: detail.opponent.gbt || oppRow?.gbt || "-",
        kontingen: detail.opponent.kontingen || oppRow?.kontingen || "-",
        allRambahans: detail.oppRambahans || [],
        photoUrl: detail.oppRambahans?.[0]?.photoUrl || oppRow?.photoUrl || undefined,
      };
    }

    const initialArrows = (detail.rambahans?.[0]?.arrows || []).map((a: any) => String(a ?? "").trim());
    while (initialArrows.length < arrowCount) initialArrows.push("");

    setSelectedAduanModal({
      row,
      roundKey,
      detail,
      activeAthlete: "A",
      activeRNum: 1,
      arrowCount,
      numRambahans: numR,
      athleteA,
      athleteB,
    });
    setAduanModifiedRambahans({});
    setAduanEditArrows(initialArrows.slice(0, arrowCount));
    setAduanActiveArrowIndex(0);

    setAduanShootoffScoreA(detail.shootoffScore || "");
    setAduanShootoffScoreB(detail.oppShootoffScore || "");
    setAduanShootoffWinner(detail.isWinner ? "A" : (detail.status === "DONE" && detail.opponent ? "B" : null));
    setAduanShootoffClosest(null);
    setShowShootoffSection(Boolean(detail.shootoffScore || detail.oppShootoffScore));
  };

  const getAduanModalRambahanDisplay = (athleteKey: "A" | "B", rNum: number) => {
    if (!selectedAduanModal) return { arrows: [], total: "-", isModified: false, hasOriginal: false };
    const modKey = `${athleteKey}-${rNum}`;
    const modified = aduanModifiedRambahans[modKey];
    if (modified) {
      const calc = calculateLocalScores(modified);
      return {
        arrows: modified,
        total: calc.total,
        isModified: true,
        hasOriginal: true,
      };
    }

    const athleteObj = athleteKey === "A" ? selectedAduanModal.athleteA : selectedAduanModal.athleteB;
    const orig = athleteObj?.allRambahans?.find((rb: any) => Number(rb.nomor) === rNum);
    if (orig) {
      return {
        arrows: orig.arrows || [],
        total: orig.totalRambahan ?? calculateLocalScores(orig.arrows || []).total,
        isModified: false,
        hasOriginal: true,
      };
    }

    return {
      arrows: [],
      total: "-",
      isModified: false,
      hasOriginal: false,
    };
  };

  const switchAduanModalAthleteOrRambahan = (targetAthlete: "A" | "B", targetRNum: number) => {
    if (!selectedAduanModal) return;

    const currAthlete = selectedAduanModal.activeAthlete;
    const currRNum = selectedAduanModal.activeRNum;
    const currArrows = [...aduanEditArrows];

    const hasValues = currArrows.some((v) => v.trim() !== "" && v.trim() !== "-");
    const updatedModified = { ...aduanModifiedRambahans };
    if (hasValues) {
      updatedModified[`${currAthlete}-${currRNum}`] = currArrows;
      setAduanModifiedRambahans(updatedModified);
    }

    const maxA = selectedAduanModal.arrowCount;
    let nextArrows: string[] = [];
    const targetKey = `${targetAthlete}-${targetRNum}`;
    if (updatedModified[targetKey]) {
      nextArrows = [...updatedModified[targetKey]];
    } else {
      const targetAthleteObj = targetAthlete === "A" ? selectedAduanModal.athleteA : selectedAduanModal.athleteB;
      const targetRb = targetAthleteObj?.allRambahans?.find((rb: any) => Number(rb.nomor) === targetRNum);
      if (targetRb?.arrows && targetRb.arrows.length > 0) {
        nextArrows = targetRb.arrows.map((a: any) => String(a ?? "").trim());
      }
    }
    while (nextArrows.length < maxA) nextArrows.push("");
    nextArrows = nextArrows.slice(0, maxA);

    setSelectedAduanModal((prev) =>
      prev
        ? {
            ...prev,
            activeAthlete: targetAthlete,
            activeRNum: targetRNum,
          }
        : null
    );
    setAduanEditArrows(nextArrows);
    setAduanActiveArrowIndex(0);
  };

  const getAduanAthleteCumulativeScore = (athleteKey: "A" | "B") => {
    if (!selectedAduanModal) return 0;
    let sum = 0;
    for (let r = 1; r <= selectedAduanModal.numRambahans; r++) {
      if (selectedAduanModal.activeAthlete === athleteKey && selectedAduanModal.activeRNum === r) {
        const calc = calculateLocalScores(aduanEditArrows);
        sum += calc.total;
      } else {
        const disp = getAduanModalRambahanDisplay(athleteKey, r);
        if (typeof disp.total === "number") {
          sum += disp.total;
        }
      }
    }
    return sum;
  };

  const handleAduanKeypadEdit = (val: string) => {
    if (!selectedAduanModal) return;

    if (val === "CLR") {
      setAduanEditArrows(new Array(selectedAduanModal.arrowCount).fill(""));
      setAduanActiveArrowIndex(0);
      return;
    }

    if (val === "DEL") {
      const copy = [...aduanEditArrows];
      copy[aduanActiveArrowIndex] = "";
      setAduanEditArrows(copy);
      setAduanActiveArrowIndex((prev) => Math.max(0, prev - 1));
      return;
    }

    const copy = [...aduanEditArrows];
    copy[aduanActiveArrowIndex] = val;
    setAduanEditArrows(copy);
    setAduanActiveArrowIndex((prev) => Math.min(selectedAduanModal.arrowCount - 1, prev + 1));
  };

  // Keyboard Listener untuk Modal Aduan
  useEffect(() => {
    if (!selectedAduanModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;

      const key = e.key;
      if (key === "Escape") {
        e.preventDefault();
        setSelectedAduanModal(null);
      } else if (["1", "2", "3", "4", "5", "6"].includes(key)) {
        e.preventDefault();
        handleAduanKeypadEdit(key);
      } else if (key === "+" || key.toLowerCase() === "x") {
        e.preventDefault();
        handleAduanKeypadEdit("+");
      } else if (key.toLowerCase() === "m" || key === "0") {
        e.preventDefault();
        handleAduanKeypadEdit("M");
      } else if (key === "Backspace" || key === "Delete") {
        e.preventDefault();
        handleAduanKeypadEdit("DEL");
      } else if (key === "ArrowLeft") {
        e.preventDefault();
        setAduanActiveArrowIndex((idx) => Math.max(0, idx - 1));
      } else if (key === "ArrowRight") {
        e.preventDefault();
        setAduanActiveArrowIndex((idx) => Math.min(aduanEditArrows.length - 1, idx + 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedAduanModal, aduanActiveArrowIndex, aduanEditArrows.length]);

  const handleSaveAduanScore = async () => {
    if (!selectedAduanModal) return;

    const athleteKey = selectedAduanModal.activeAthlete;
    const athleteObj = athleteKey === "A" ? selectedAduanModal.athleteA : selectedAduanModal.athleteB;
    if (!athleteObj) return;

    const currentRNum = selectedAduanModal.activeRNum;
    const updatedModified = { ...aduanModifiedRambahans };
    const activeArrows = aduanEditArrows.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
    if (activeArrows.length > 0) {
      updatedModified[`${athleteKey}-${currentRNum}`] = [...aduanEditArrows];
    }

    const rambahansPayload: { rambahan: number; scores: string[] }[] = [];
    for (let r = 1; r <= selectedAduanModal.numRambahans; r++) {
      const arr = updatedModified[`${athleteKey}-${r}`];
      if (arr) {
        const cleanScores = arr.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
        if (cleanScores.length > 0) {
          rambahansPayload.push({
            rambahan: r,
            scores: cleanScores,
          });
        }
      } else {
        const orig = athleteObj.allRambahans?.find((rb: any) => Number(rb.nomor) === r);
        if (orig?.arrows && orig.arrows.length > 0) {
          const cleanScores = orig.arrows.map((s: any) => String(s ?? "").trim()).filter((s: string) => s !== "" && s !== "-");
          if (cleanScores.length > 0) {
            rambahansPayload.push({
              rambahan: r,
              scores: cleanScores,
            });
          }
        }
      }
    }

    if (rambahansPayload.length === 0 && activeArrows.length > 0) {
      rambahansPayload.push({
        rambahan: currentRNum,
        scores: activeArrows,
      });
    }

    if (rambahansPayload.length === 0) {
      toast.error(`Skor anak panah untuk ${athleteObj.name} tidak boleh kosong`);
      return;
    }

    setIsSavingAduanScore(true);
    const toastId = toast.loading(
      `Menyimpan skor ${selectedAduanModal.detail.roundTitle} (${athleteObj.name})...`
    );

    try {
      const catSlug = activeCategory?.slug || selectedCatId;
      const idToSubmit =
        athleteObj.uniqueId && !athleteObj.uniqueId.startsWith("Bantalan ") && athleteObj.uniqueId !== "-"
          ? athleteObj.uniqueId
          : athleteObj.id;

      const res = await fetchApi("/scores/input", {
        method: "POST",
        body: JSON.stringify({
          idPeserta: idToSubmit,
          kategori: catSlug,
          tahapan: `ADUAN - ${selectedAduanModal.detail.roundTitle}`,
          rambahans: rambahansPayload,
          dataEntryName: "Admin (Sheet Aduan Validator)",
          photoUrl: athleteObj.photoUrl,
        }),
      });

      if (res.success) {
        toast.success(
          `Berhasil menyimpan skor ${selectedAduanModal.detail.roundTitle} untuk ${athleteObj.name}!`,
          { id: toastId }
        );
        if (selectedCatId) {
          await loadSheetData(selectedCatId, true);
        }
        setSelectedAduanModal(null);
        setAduanModifiedRambahans({});
      } else {
        toast.error(res.message || "Gagal menyimpan skor aduan", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server untuk menyimpan skor", { id: toastId });
    } finally {
      setIsSavingAduanScore(false);
    }
  };

  const handleSaveAduanShootoff = async () => {
    if (!selectedAduanModal) return;

    if (!aduanShootoffWinner) {
      toast.error("Pilih pemenang Shoot-Off terlebih dahulu");
      return;
    }

    const winnerId =
      aduanShootoffWinner === "A"
        ? selectedAduanModal.athleteA.id
        : selectedAduanModal.athleteB?.id;

    if (!winnerId) {
      toast.error("ID Pemenang Shoot-Off tidak valid");
      return;
    }

    setIsSavingShootoff(true);
    const toastId = toast.loading("Menyimpan hasil Shoot-Off Aduan...");

    try {
      const res = await fetchApi("/admin/rankings/shootoff", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          tahap: "ADUAN",
          matchId: selectedAduanModal.detail.matchId,
          winnerId,
          shootoffScoreA: aduanShootoffScoreA.trim() || undefined,
          shootoffScoreB: aduanShootoffScoreB.trim() || undefined,
          shootoffClosest: aduanShootoffClosest || undefined,
        }),
      });

      if (res.success) {
        toast.success("Hasil Shoot-Off Aduan berhasil disimpan!", { id: toastId });
        if (selectedCatId) {
          await loadSheetData(selectedCatId, true);
        }
        setSelectedAduanModal(null);
      } else {
        toast.error(res.message || "Gagal menyimpan hasil Shoot-Off", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server", { id: toastId });
    } finally {
      setIsSavingShootoff(false);
    }
  };

  // Helper render sel tabel babak Aduan
  const renderAduanCell = (r: any, roundKey: string) => {
    const detail = r.aduan?.roundDetails?.[roundKey];
    const rawText = r.aduan?.[roundKey] || "-";

    if (!detail) {
      return (
        <span className="text-slate-600">{rawText !== "-" ? rawText : "-"}</span>
      );
    }

    const rbs = detail.rambahans || [];
    const hasRambahans = rbs.length > 0;
    const r1 = rbs.find((x: any) => Number(x.nomor) === 1)?.totalRambahan;
    const r2 = rbs.find((x: any) => Number(x.nomor) === 2)?.totalRambahan;

    return (
      <div
        onClick={() => openAduanValidationModal(r, roundKey)}
        className="cursor-pointer hover:bg-blue-500/20 px-1 py-1 rounded transition-colors group/cell select-none"
        title={`Klik untuk validasi / koreksi skor Aduan ${detail.roundTitle} (${r.name})`}
      >
        <div className="font-semibold text-blue-300 group-hover/cell:underline leading-tight flex items-center justify-center gap-1">
          <span>{rawText}</span>
        </div>
        {hasRambahans && (
          <div className="text-[9px] text-blue-400/80 font-mono mt-0.5 whitespace-nowrap">
            {r1 !== undefined ? `R1:${r1}` : ""}{r2 !== undefined ? ` R2:${r2}` : ""}
          </div>
        )}
      </div>
    );
  };

  // Filtered & Sorted rows based on search, status & sort option
  const filteredRows = useMemo(() => {
    if (!sheetData?.rows) return [];
    let list = [...sheetData.rows];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.uniqueId.toLowerCase().includes(q) ||
          r.kontingen.toLowerCase().includes(q) ||
          r.gbt.toLowerCase().includes(q) ||
          r.sekolah.toLowerCase().includes(q) ||
          (r.nisn && r.nisn.toLowerCase().includes(q)) ||
          (r.noKta && r.noKta.toLowerCase().includes(q)) ||
          (r.provinsi && r.provinsi.toLowerCase().includes(q)) ||
          (r.kabupatenKota && r.kabupatenKota.toLowerCase().includes(q))
      );
    }

    if (filterStatus === "LUNAS") {
      list = list.filter((r) => r.status === "LUNAS");
    } else if (filterStatus === "PENDING") {
      list = list.filter((r) => r.status !== "LUNAS");
    } else if (filterStatus === "HADIR") {
      list = list.filter((r) => r.hadir);
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === "reg_asc") {
        return (a.regOrder ?? 0) - (b.regOrder ?? 0);
      }
      if (sortBy === "rank_kual") {
        const rA = a.kualifikasi?.rank ?? 9999;
        const rB = b.kualifikasi?.rank ?? 9999;
        if (rA !== rB) return rA - rB;
        const tA = a.kualifikasi?.total ?? -1;
        const tB = b.kualifikasi?.total ?? -1;
        return tB - tA;
      }
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      // Default: "gbt"
      const gA = typeof a.gelombang === "number" ? a.gelombang : 999;
      const gB = typeof b.gelombang === "number" ? b.gelombang : 999;
      if (gA !== gB) return gA - gB;

      const bA = typeof a.bantalan === "number" ? a.bantalan : 999;
      const bB = typeof b.bantalan === "number" ? b.bantalan : 999;
      if (bA !== bB) return bA - bB;

      const tA = a.target && a.target !== "-" ? a.target : "Z";
      const tB = b.target && b.target !== "-" ? b.target : "Z";
      if (tA !== tB) return tA.localeCompare(tB);

      return (a.regOrder ?? 0) - (b.regOrder ?? 0);
    });

    return list;
  }, [sheetData, search, filterStatus, sortBy]);

  // Download as Excel (.xlsx) dengan SheetJS (xlsx)
  const handleExportExcel = async () => {
    if (!sheetData || !filteredRows.length) {
      toast.error("Tidak ada data untuk diekspor");
      return;
    }

    const cat = sheetData.category;
    const headers = [
      "No",
      "No Urut Daftar",
      "ID Peserta",
      "Nama Atlet",
      "Jenis Kelamin",
      "Tanggal Lahir",
      "Umur",
      "Klub / Kontingen",
      "Asal Sekolah",
      "NISN",
      "No. KTA",
      "Kabupaten/Kota",
      "Provinsi",
      "Gelombang",
      "No Bantalan",
      "Face Target",
      "Slot G-BT",
    ];

    // Tambah Rambahan Kualifikasi
    for (let i = 1; i <= numRambahanKual; i++) {
      headers.push(`R${i} (Kual)`);
    }
    headers.push(
      "Total Kualifikasi",
      "Jml 5 (Kual)",
      "Jml 6 (Kual)",
      "Jml + (Kual)",
      "Rank Kualifikasi"
    );

    // Tambah Rambahan Eliminasi
    for (let i = 1; i <= numRambahanElim; i++) {
      headers.push(`R${i} (Elim)`);
    }
    headers.push("Total Eliminasi", "Rank Eliminasi", "Lolos Aduan");

    // Tambah Babak Aduan Lengkap (5 Babak + Seed + Medali)
    headers.push(
      "Seed Aduan",
      "Babak 1/16",
      "Babak 1/8",
      "Quarter Final (1/4)",
      "Semi Final (1/2)",
      "Final / Juara 3",
      "Hasil Medali Aduan",
      "Status Tagihan",
      "Kehadiran",
      "WhatsApp",
      "Email",
      "No. Surat",
      "Gelar Juara"
    );

    const dataRows = filteredRows.map((r, i) => {
      const row: (string | number)[] = [
        i + 1,
        r.regOrder ?? (i + 1),
        r.uniqueId || "",
        r.name || "",
        r.gender || "",
        r.birthDate || "",
        r.age ?? "",
        r.kontingen || "",
        r.sekolah || "",
        r.nisn && r.nisn !== "-" ? r.nisn : "-",
        r.noKta && r.noKta !== "-" ? r.noKta : "-",
        r.kabupatenKota || "-",
        r.provinsi || "-",
        r.gelombang ?? "",
        r.bantalan ?? "",
        r.target || "",
        r.gbt || "",
      ];

      // Kualifikasi rambahan
      for (let k = 0; k < numRambahanKual; k++) {
        row.push(r.kualifikasi?.rambahanTotals?.[k] ?? "");
      }
      row.push(
        r.kualifikasi?.total ?? "",
        r.kualifikasi?.jml5 ?? "",
        r.kualifikasi?.jml6 ?? "",
        r.kualifikasi?.jmlPlus ?? "",
        r.kualifikasi?.rank ?? ""
      );

      // Eliminasi rambahan
      for (let e = 0; e < numRambahanElim; e++) {
        row.push(r.eliminasi?.rambahanTotals?.[e] ?? "");
      }
      row.push(
        r.eliminasi?.total ?? "",
        r.eliminasi?.rank ?? "",
        r.eliminasi?.isPass ? "YA" : "TIDAK"
      );

      // Aduan 5 Babak + Status
      row.push(
        r.aduan?.seed ?? "",
        r.aduan?.r16 || "",
        r.aduan?.r8 || "",
        r.aduan?.r4 || "",
        r.aduan?.r2 || "",
        r.aduan?.finalJ3 || "",
        r.aduan?.result || "",
        r.status || "",
        r.hadir ? "Hadir" : "Belum",
        r.whatsapp ? String(r.whatsapp) : "",
        r.email || "",
        r.certificateNumber || "-",
        r.juaraLabel || "-"
      );

      return row;
    });

    try {
      const XLSX = await import("xlsx");
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
      const workbook = XLSX.utils.book_new();
      const sheetName = (cat.name || "Sheet").slice(0, 31).replace(/[:\\/?*\[\]]/g, " ");
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      
      const fileName = `Sheet_${cat.slug || "kategori"}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(workbook, fileName);
      toast.success(`Berhasil mengunduh Excel (.xlsx) ${cat.name}`);
    } catch (err) {
      console.error("Gagal ekspor Excel:", err);
      toast.error("Gagal membuat file Excel");
    }
  };

  // Download as CSV (Include all rambahan scores + 5 aduan rounds + global registration order)
  const handleExportCSV = () => {
    if (!sheetData || !filteredRows.length) {
      toast.error("Tidak ada data untuk diekspor");
      return;
    }

    const cat = sheetData.category;
    const headers = [
      "No",
      "No Urut Daftar",
      "ID Peserta",
      "Nama Atlet",
      "Jenis Kelamin",
      "Tanggal Lahir",
      "Umur",
      "Klub / Kontingen",
      "Asal Sekolah",
      "NISN",
      "No. KTA",
      "Kabupaten/Kota",
      "Provinsi",
      "Gelombang",
      "No Bantalan",
      "Face Target",
      "Slot G-BT",
    ];

    // Tambah Rambahan Kualifikasi
    for (let i = 1; i <= numRambahanKual; i++) {
      headers.push(`R${i} (Kual)`);
    }
    headers.push(
      "Total Kualifikasi",
      "Jml 5 (Kual)",
      "Jml 6 (Kual)",
      "Jml + (Kual)",
      "Rank Kualifikasi"
    );

    // Tambah Rambahan Eliminasi
    for (let i = 1; i <= numRambahanElim; i++) {
      headers.push(`R${i} (Elim)`);
    }
    headers.push("Total Eliminasi", "Rank Eliminasi", "Lolos Aduan");

    // Tambah Babak Aduan Lengkap (5 Babak + Seed + Medali)
    headers.push(
      "Seed Aduan",
      "Babak 1/16",
      "Babak 1/8",
      "Quarter Final (1/4)",
      "Semi Final (1/2)",
      "Final / Juara 3",
      "Hasil Medali Aduan",
      "Status Tagihan",
      "Kehadiran",
      "WhatsApp",
      "Email",
      "No. Surat",
      "Gelar Juara"
    );

    const csvRows = filteredRows.map((r, i) => {
      const row: (string | number)[] = [
        i + 1,
        r.regOrder ?? (i + 1),
        `"${r.uniqueId}"`,
        `"${r.name}"`,
        r.gender,
        `"${r.birthDate}"`,
        r.age,
        `"${r.kontingen}"`,
        `"${r.sekolah}"`,
        r.nisn && r.nisn !== "-" ? `'${r.nisn}` : `"-"`,
        r.noKta && r.noKta !== "-" ? `'${r.noKta}` : `"-"`,
        `"${r.kabupatenKota || "-"}"`,
        `"${r.provinsi || "-"}"`,
        r.gelombang,
        r.bantalan,
        r.target,
        `"${r.gbt}"`,
      ];

      // Kualifikasi rambahan
      for (let k = 0; k < numRambahanKual; k++) {
        row.push(r.kualifikasi?.rambahanTotals?.[k] ?? "");
      }
      row.push(
        r.kualifikasi?.total ?? "",
        r.kualifikasi?.jml5 ?? "",
        r.kualifikasi?.jml6 ?? "",
        r.kualifikasi?.jmlPlus ?? "",
        r.kualifikasi?.rank ?? ""
      );

      // Eliminasi rambahan
      for (let e = 0; e < numRambahanElim; e++) {
        row.push(r.eliminasi?.rambahanTotals?.[e] ?? "");
      }
      row.push(
        r.eliminasi?.total ?? "",
        r.eliminasi?.rank ?? "",
        r.eliminasi?.isPass ? "YA" : "TIDAK"
      );

      // Aduan 5 Babak + Status
      row.push(
        r.aduan?.seed ?? "",
        `"${r.aduan?.r16 || ""}"`,
        `"${r.aduan?.r8 || ""}"`,
        `"${r.aduan?.r4 || ""}"`,
        `"${r.aduan?.r2 || ""}"`,
        `"${r.aduan?.finalJ3 || ""}"`,
        `"${r.aduan?.result || ""}"`,
        r.status,
        r.hadir ? "Hadir" : "Belum",
        `'${r.whatsapp}`,
        `"${r.email}"`,
        `"${r.certificateNumber || "-"}"`,
        `"${r.juaraLabel || "-"}"`
      );

      return row;
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...csvRows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Sheet_${cat.slug}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Berhasil mengunduh CSV ${cat.name}`);
  };

  // Visibility Flags
  const showGBT = viewStage === "all" || viewStage === "kualifikasi";
  const showKual = viewStage === "all" || viewStage === "kualifikasi";
  const showElim = viewStage === "all" || viewStage === "eliminasi";
  const showAduan = viewStage === "all" || viewStage === "aduan";

  // Hitung total kolom untuk membuat Header Huruf Excel (A, B, C...)
  const totalColsCount =
    11 + // Identitas & Wilayah (Row, No. Urut, ID, Nama, Gender, Klub, Sekolah, NISN, No. KTA, Kab/Kota, Provinsi)
    (showGBT ? 4 : 0) + // G-BT (Gel, Btl, Tgt, Slot)
    (showKual ? numRambahanKual + 5 : 0) + // Kual (R1..RN, Total, Jml 5, 6, +, Rank)
    (showElim ? numRambahanElim + 3 : 0) + // Elim (R1..RN, Total, Rank, Lolos)
    (showAduan ? 7 : 0) + // Aduan (Seed, 1/16, 1/8, 1/4, 1/2, Final/J3, Medali)
    5; // Status & Kontak + Sertifikat (Tagihan, Absen, WA, No. Surat, Juara)

  return (
    <div className="space-y-4">
      {/* Top Bar / Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>Sheet Pendaftar & Nilai per Kategori</span>
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-normal">
                  Spreadsheet View
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                Tampilan tabular menyeluruh data atlet, nomor bantalan G-BT, serta skor Kualifikasi, Eliminasi, dan 5 Babak Aduan
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Socket Connection Indicator */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg text-xs print:hidden shadow-sm">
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
            onClick={handleExportExcel}
            disabled={loading || !filteredRows.length}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-3.5 py-2 rounded-lg text-xs font-bold shadow-md shadow-emerald-950/40 transition-all cursor-pointer disabled:opacity-50"
            title="Download file Excel resmi (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={loading || !filteredRows.length}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
            title="Download CSV untuk dibuka di spreadsheet lain"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            disabled={loading}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak (PDF)</span>
          </button>

          <button
            onClick={() => selectedCatId && loadSheetData(selectedCatId)}
            disabled={loading}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Category Tabs (Google Sheets Tabs Style) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 print:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {categories.map((c) => {
            const isSelected = selectedCatId === c.id;
            const isOfficial = c.isOfficial || c.slug === "official";

            return (
              <button
                key={c.id}
                onClick={() => setSelectedCatId(c.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? isOfficial
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                      : "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "bg-slate-950/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                <span>{c.name}</span>
                {isOfficial && (
                  <span className="text-[10px] bg-blue-900/60 text-blue-200 px-1.5 py-0.2 rounded font-mono">
                    Official
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spreadsheet Formula Bar & Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs print:hidden">
        {/* Formula Bar Look */}
        <div className="flex items-center gap-2 flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 font-mono">
          <span className="text-emerald-400 font-bold select-none">fx</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300 truncate">
            =SHEET(&quot;{activeCategory?.name}&quot;; Total: {filteredRows.length} Atlet; Kual: {numRambahanKual} Rambahan; Elim: {numRambahanElim} Rambahan; Aduan: 5 Babak)
          </span>
        </div>

        {/* View Mode, Sort & Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Stage View Selector */}
          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => setViewStage("all")}
              className={`px-2.5 py-1 rounded font-medium transition-all ${
                viewStage === "all" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Semua Kolom
            </button>
            <button
              onClick={() => setViewStage("kualifikasi")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "kualifikasi" ? "bg-emerald-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Target className="w-3 h-3" />
              <span>Kualifikasi</span>
            </button>
            <button
              onClick={() => setViewStage("eliminasi")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "eliminasi" ? "bg-amber-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Trophy className="w-3 h-3" />
              <span>Eliminasi</span>
            </button>
            <button
              onClick={() => setViewStage("aduan")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "aduan" ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Swords className="w-3 h-3" />
              <span>Aduan (5 Babak)</span>
            </button>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
              title="Pilih Urutan Tampilan"
            >
              <option value="gbt" className="bg-slate-900 text-white">Urutkan: Posisi Bantalan (G-BT)</option>
              <option value="reg_asc" className="bg-slate-900 text-white">Urutkan: No. Urut Pendaftaran Asli</option>
              <option value="rank_kual" className="bg-slate-900 text-white">Urutkan: Ranking Kualifikasi</option>
              <option value="name" className="bg-slate-900 text-white">Urutkan: Nama Atlet (A-Z)</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500 outline-none cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="LUNAS">Hanya Lunas</option>
            <option value="PENDING">Belum Lunas</option>
            <option value="HADIR">Telah Hadir (Absen)</option>
          </select>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari atlet / ID / klub / bantalan..."
              className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 w-52"
            />
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {sheetData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs print:hidden">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Total Pendaftar:</span>
            <strong className="text-white font-mono text-sm">{sheetData.stats?.total || 0} Atlet</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Status LUNAS:</span>
            <strong className="text-emerald-400 font-mono text-sm">{sheetData.stats?.lunas || 0}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Belum Lunas:</span>
            <strong className="text-amber-400 font-mono text-sm">{sheetData.stats?.pending || 0}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Telah Hadir (Absen):</span>
            <strong className="text-blue-400 font-mono text-sm">{sheetData.stats?.hadir || 0}</strong>
          </div>
        </div>
      )}

      {/* Spreadsheet Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl print:border-none print:shadow-none">
        <div className="overflow-x-auto max-h-[72vh] scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse font-sans">
            {/* Row 0: Column Letters (Google Sheets Style: A, B, C, D... AA, AB...) */}
            <thead className="bg-slate-950 text-slate-500 font-mono text-[10px] select-none border-b border-slate-800 sticky top-0 z-30">
              <tr>
                <th className="w-10 text-center border-r border-slate-800 py-1 bg-slate-950">#</th>
                {[...Array(totalColsCount - 1)].map((_, colIdx) => (
                  <th
                    key={colIdx}
                    className="text-center border-r border-slate-800 py-1 bg-slate-950 font-semibold"
                  >
                    {getColumnLetter(colIdx)}
                  </th>
                ))}
              </tr>
            </thead>

            {/* Row 1: Merged Stage Group Headers */}
            <thead className="sticky top-6 z-20 font-bold uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="bg-slate-950 border-r border-slate-800 py-2.5 px-2 text-center" colSpan={11}>
                  IDENTITAS ATLET, SEKOLAH & WILAYAH
                </th>

                {showGBT && (
                  <th className="bg-slate-900 border-r border-slate-800 py-2.5 px-2 text-center text-slate-300" colSpan={4}>
                    NOMOR BANTALAN (G-BT)
                  </th>
                )}

                {showKual && (
                  <th
                    className="bg-emerald-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-emerald-300"
                    colSpan={numRambahanKual + 5}
                  >
                    1. TAHAP KUALIFIKASI ({numRambahanKual} RAMBAHAN)
                  </th>
                )}

                {showElim && (
                  <th
                    className="bg-amber-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-amber-300"
                    colSpan={numRambahanElim + 3}
                  >
                    2. TAHAP ELIMINASI ({numRambahanElim} RAMBAHAN)
                  </th>
                )}

                {showAduan && (
                  <th className="bg-blue-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-blue-300" colSpan={7}>
                    3. TAHAP ADUAN (BAGAN 5 BABAK)
                  </th>
                )}

                <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={3}>
                  STATUS & KONTAK
                </th>
                <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={2}>
                  SERTIFIKAT
                </th>
              </tr>

              {/* Row 2: Detailed Column Titles */}
              <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase font-semibold border-b border-slate-800">
                <th className="py-2 px-2 text-center border-r border-slate-800">Row</th>
                <th className="py-2 px-2 text-center border-r border-slate-800 text-slate-300" title="Nomor Urut Pendaftaran Global Master Spreadsheet">
                  No. Urut
                </th>
                <th className="py-2 px-2.5 border-r border-slate-800 text-slate-200">ID Peserta</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-100">Nama Atlet</th>
                <th className="py-2 px-2 text-center border-r border-slate-800">L/P</th>
                <th className="py-2 px-3 border-r border-slate-800">Klub / Kontingen</th>
                <th className="py-2 px-3 border-r border-slate-800">Asal Sekolah</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-mono whitespace-nowrap">NISN</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-mono whitespace-nowrap">No. KTA</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-medium whitespace-nowrap">Kabupaten / Kota</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-medium whitespace-nowrap">Provinsi</th>

                {/* G-BT Columns */}
                {showGBT && (
                  <>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Gel.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Btl.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Tgt.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 font-bold text-slate-200">G-BT Slot</th>
                  </>
                )}

                {/* Kualifikasi Columns with Dynamic Rambahan */}
                {showKual && (
                  <>
                    {[...Array(numRambahanKual)].map((_, idx) => (
                      <th
                        key={idx}
                        className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400/90 font-mono"
                        title={`Skor Rambahan ${idx + 1}`}
                      >
                        R{idx + 1}
                      </th>
                    ))}
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold bg-emerald-950/40">
                      Total Skor
                    </th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 5</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 6</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml +</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold bg-emerald-950/40">
                      Rank
                    </th>
                  </>
                )}

                {/* Eliminasi Columns with Dynamic Rambahan */}
                {showElim && (
                  <>
                    {[...Array(numRambahanElim)].map((_, idx) => (
                      <th
                        key={idx}
                        className="py-2 px-1 text-center border-r border-slate-800 text-amber-400/90 font-mono"
                        title={`Skor Rambahan ${idx + 1}`}
                      >
                        R{idx + 1}
                      </th>
                    ))}
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold bg-amber-950/40">
                      Total Elim.
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold">
                      Rank Elim.
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300">
                      Lolos Aduan
                    </th>
                  </>
                )}

                {/* Aduan Columns: 5 Babak + Seed + Medali */}
                {showAduan && (
                  <>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-blue-300">Seed</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Babak 1/16 (32 Besar)">
                      1/16
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Babak 1/8 (16 Besar)">
                      1/8
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Quarter Final (Perempat Final)">
                      1/4 (QF)
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Semi Final">
                      1/2 (SF)
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Final & Perebutan Juara 3">
                      Final / J3
                    </th>
                    <th className="py-2 px-3 text-center border-r border-slate-800 text-blue-300 font-bold bg-blue-950/40">
                      Hasil / Medali
                    </th>
                  </>
                )}

                {/* Status & Kontak Columns */}
                <th className="py-2 px-2 text-center border-r border-slate-800">Tagihan</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800">Absen</th>
                  <th className="py-2 px-2 border-r border-slate-800">WhatsApp</th>
                  <th className="py-2 px-2 border-r border-slate-800">No. Surat</th>
                  <th className="py-2 px-2 border-r border-slate-800">Gelar Juara</th>
              </tr>
            </thead>

            {/* Table Body (Spreadsheet Cells) */}
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {loading ? (
                <tr>
                  <td colSpan={totalColsCount} className="py-16 text-center text-slate-500 font-sans">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    <span>Memuat lembar spreadsheet kategori...</span>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={totalColsCount} className="py-16 text-center text-slate-500 font-sans">
                    Tidak ada data peserta ditemukan untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r, idx) => {
                  const isLunas = r.status === "LUNAS";
                  const hasGBT = r.gbt && r.gbt !== "-";

                  return (
                    <tr
                      key={r.pCatId || idx}
                      className="hover:bg-slate-800/50 transition-colors group"
                    >
                      {/* Row Gutter (Spreadsheet Row Number: 1, 2, 3...) */}
                      <td className="py-1.5 px-2 text-center text-slate-600 bg-slate-950/80 border-r border-slate-800 select-none text-[10px]">
                        {idx + 1}
                      </td>

                      {/* No. Urut Pendaftaran Global Master Spreadsheet */}
                      <td className="py-1.5 px-2 text-center text-slate-300 border-r border-slate-800/80 font-bold" title="Nomor Urut Pendaftaran Global Master">
                        {r.regOrder ?? r.no}
                      </td>

                      {/* ID Peserta */}
                      <td className="py-1.5 px-2.5 font-bold text-white border-r border-slate-800/80">
                        {r.uniqueId}
                      </td>

                      {/* Nama Atlet */}
                      <td className="py-1.5 px-3 font-sans font-semibold text-slate-100 border-r border-slate-800/80 whitespace-nowrap">
                        {r.name}
                      </td>

                      {/* Gender */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            r.gender === "L"
                              ? "bg-blue-900/40 text-blue-300"
                              : "bg-pink-900/40 text-pink-300"
                          }`}
                        >
                          {r.gender}
                        </span>
                      </td>

                      {/* Klub / Kontingen */}
                      <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap">
                        {r.kontingen}
                      </td>

                      {/* Asal Sekolah */}
                      <td className="py-1.5 px-3 font-sans text-slate-400 border-r border-slate-800/80 whitespace-nowrap">
                        {r.sekolah}
                      </td>

                      {/* NISN */}
                      <td className="py-1.5 px-3 font-mono text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.nisn && r.nisn !== "-" ? (
                          r.nisn
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* No. KTA */}
                      <td className="py-1.5 px-3 font-mono text-emerald-400 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.noKta && r.noKta !== "-" ? (
                          r.noKta
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* Kabupaten / Kota */}
                      <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.kabupatenKota && r.kabupatenKota !== "-" ? (
                          r.kabupatenKota
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* Provinsi */}
                      <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.provinsi && r.provinsi !== "-" ? (
                          r.provinsi
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* G-BT Columns */}
                      {showGBT && (
                        <>
                          <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                            {r.gelombang}
                          </td>
                          <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                            {r.bantalan}
                          </td>
                          <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80 font-bold">
                            {r.target}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold">
                            {hasGBT ? (
                              <span className="text-red-400 bg-red-950/50 border border-red-800/50 px-2 py-0.5 rounded font-mono">
                                {r.gbt}
                              </span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                        </>
                      )}

                      {/* Kualifikasi: Rambahan 1..N + Total + Detail */}
                      {showKual && (
                        <>
                          {[...Array(numRambahanKual)].map((_, kIdx) => {
                            const val = r.kualifikasi?.rambahanTotals?.[kIdx];
                            return (
                              <td
                                key={kIdx}
                                onClick={() => openValidationModal(r, "KUALIFIKASI", kIdx + 1)}
                                className="py-1.5 px-1 text-center border-r border-slate-800/80 text-emerald-400/90 hover:bg-emerald-500/20 cursor-pointer font-bold transition-colors group/cell select-none"
                                title={`Klik untuk validasi / koreksi skor Rambahan ${kIdx + 1} (${r.name})`}
                              >
                                <span className="group-hover/cell:underline decoration-emerald-400">
                                  {val !== undefined && val !== null ? val : "-"}
                                </span>
                              </td>
                            );
                          })}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300 bg-emerald-950/20">
                            {r.kualifikasi?.total !== null && r.kualifikasi?.total !== undefined
                              ? r.kualifikasi.total
                              : "-"}
                          </td>
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-slate-400">
                            {r.kualifikasi?.jml5 ?? "-"}
                          </td>
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-slate-400">
                            {r.kualifikasi?.jml6 ?? "-"}
                          </td>
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-emerald-400">
                            {r.kualifikasi?.jmlPlus ?? "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300 bg-emerald-950/20">
                            {r.kualifikasi?.rank ? `#${r.kualifikasi.rank}` : "-"}
                          </td>
                        </>
                      )}

                      {/* Eliminasi: Rambahan 1..N + Total + Detail */}
                      {showElim && (
                        <>
                          {[...Array(numRambahanElim)].map((_, eIdx) => {
                            const val = r.eliminasi?.rambahanTotals?.[eIdx];
                            return (
                              <td
                                key={eIdx}
                                onClick={() => openValidationModal(r, "ELIMINASI", eIdx + 1)}
                                className="py-1.5 px-1 text-center border-r border-slate-800/80 text-amber-400/90 hover:bg-amber-500/20 cursor-pointer font-bold transition-colors group/cell select-none"
                                title={`Klik untuk validasi / koreksi skor Rambahan ${eIdx + 1} (${r.name})`}
                              >
                                <span className="group-hover/cell:underline decoration-amber-400">
                                  {val !== undefined && val !== null ? val : "-"}
                                </span>
                              </td>
                            );
                          })}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-amber-300 bg-amber-950/20">
                            {r.eliminasi?.total !== null && r.eliminasi?.total !== undefined
                              ? r.eliminasi.total
                              : "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-amber-300 font-bold">
                            {r.eliminasi?.rank ? `#${r.eliminasi.rank}` : "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                            {r.eliminasi?.isPass ? (
                              <span className="text-emerald-400 font-bold">✓ LOLOS</span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                        </>
                      )}

                      {/* Aduan (Bagan) 5 Babak + Seed + Medali */}
                      {showAduan && (
                        <>
                          {/* Seed */}
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-blue-300 font-mono">
                            {r.aduan?.seed ? `#${r.aduan.seed}` : "-"}
                          </td>

                          {/* Babak 1/16 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {renderAduanCell(r, "r16")}
                          </td>

                          {/* Babak 1/8 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {renderAduanCell(r, "r8")}
                          </td>

                          {/* Quarter Final 1/4 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {renderAduanCell(r, "r4")}
                          </td>

                          {/* Semi Final 1/2 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {renderAduanCell(r, "r2")}
                          </td>

                          {/* Final / Juara 3 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-semibold text-blue-200 font-mono text-[10px]">
                            {renderAduanCell(r, "finalJ3")}
                          </td>

                          {/* Hasil / Medali */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold font-sans">
                            {r.aduan?.result && r.aduan.result !== "-" ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] ${
                                  r.aduan.result.includes("Juara 1") || r.aduan.result.includes("🥇")
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                    : r.aduan.result.includes("Juara 2") || r.aduan.result.includes("🥈")
                                    ? "bg-slate-300/20 text-slate-200 border border-slate-300/40"
                                    : r.aduan.result.includes("Juara 3") || r.aduan.result.includes("🥉")
                                    ? "bg-amber-700/20 text-amber-400 border border-amber-700/40"
                                    : "text-blue-300"
                                }`}
                              >
                                {r.aduan.result}
                              </span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                        </>
                      )}

                      {/* Status Tagihan */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isLunas
                              ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/40"
                              : "bg-amber-950/60 text-amber-400 border border-amber-800/40"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>

                      {/* Kehadiran */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                        {r.hadir ? (
                          <span className="text-emerald-400 font-bold flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Hadir</span>
                          </span>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>

                      {/* WhatsApp */}
                      <td className="py-1.5 px-2 text-slate-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                        {r.whatsapp}
                      </td>
                      <td className="py-1.5 px-2 text-amber-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                        {r.certificateNumber || "-"}
                      </td>
                      <td className="py-1.5 px-2 text-emerald-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                        {r.juaraLabel || "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL VALIDASI SKOR DARI SPREADSHEET CATEGORY-SHEET ── */}
      {selectedValidationModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedValidationModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-gradient-to-r from-amber-950/60 to-slate-950">
              <div className="flex items-center gap-2.5">
                <Target className="w-5 h-5 text-amber-500" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-amber-400 tracking-wider uppercase font-bold">
                      Validasi Skor {selectedValidationModal.stage} #{selectedValidationModal.activeRNum}
                    </span>
                    <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-mono">
                      {activeCategory?.name}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-base leading-tight">
                    {selectedValidationModal.participant.name}
                    <span className="text-xs font-normal text-slate-400 ml-2 font-mono">
                      (ID: {selectedValidationModal.participant.uniqueId})
                    </span>
                    {selectedValidationModal.participant.gbt && selectedValidationModal.participant.gbt !== "-" && (
                      <span className="text-xs font-bold text-red-400 ml-2 font-mono bg-red-950/60 border border-red-800/60 px-1.5 py-0.5 rounded">
                        G-BT: {selectedValidationModal.participant.gbt}
                      </span>
                    )}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedValidationModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Sub-Header: Matriks Scorecard Interaktif */}
            <div className="bg-slate-950/90 border-b border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-300">Pilih Rambahan:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[...Array(selectedValidationModal.numRambahans)].map((_, idx) => {
                    const rNum = idx + 1;
                    const isActive = selectedValidationModal.activeRNum === rNum;
                    const disp = getModalRambahanDisplay(rNum);

                    return (
                      <button
                        key={rNum}
                        type="button"
                        onClick={() => switchModalRambahan(rNum)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                          isActive
                            ? "bg-amber-500 text-slate-950 shadow-md font-bold scale-105"
                            : disp.isModified
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                            : disp.hasOriginal
                            ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                            : "bg-slate-900/60 text-slate-500 hover:text-slate-300 border border-slate-800"
                        }`}
                      >
                        <span>R{rNum}</span>
                        {disp.isModified ? (
                          <span
                            className={`text-[10px] px-1 py-0.2 rounded font-mono font-bold ${
                              isActive ? "bg-slate-950 text-amber-400" : "bg-amber-500/30 text-amber-300"
                            }`}
                          >
                            {disp.total}*
                          </span>
                        ) : disp.hasOriginal ? (
                          <span
                            className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                              isActive ? "bg-slate-950 text-slate-200" : "bg-slate-900 text-slate-400"
                            }`}
                          >
                            {disp.total}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Total Kumulatif Modal */}
              <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1 rounded-lg">
                <span className="text-[11px] uppercase font-bold text-slate-400">Total Kumulatif:</span>
                <span className="text-base font-bold font-mono text-amber-400">
                  {modalCumulativeScore} <span className="text-[10px] text-slate-400 font-normal">pts</span>
                </span>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Kolom Kiri: Foto Lembar Fisik Scorecard jika ada */}
                <div className="md:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">Foto Lembar Scorecard:</span>
                    {selectedValidationModal.photoUrl && (
                      <a
                        href={selectedValidationModal.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium"
                      >
                        <span>Buka Tab Baru</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {selectedValidationModal.photoUrl ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group flex flex-col items-center">
                      <img
                        src={selectedValidationModal.photoUrl}
                        alt="Foto Scorecard"
                        className="w-full max-h-[380px] object-contain rounded-lg"
                      />
                      <a
                        href={selectedValidationModal.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-medium flex items-center gap-1 border border-slate-700"
                      >
                        <span>Buka Foto Penuh</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <div className="p-6 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <AlertCircle className="w-8 h-8 text-amber-500/70 mx-auto" />
                      <p className="text-xs text-slate-300 font-semibold">
                        Foto fisik lembar skor tidak ditemukan di sistem.
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Verifikasi nilai anak panah dapat dilakukan langsung dari lembar kertas fisik yang diserahkan wasit / runner.
                      </p>
                    </div>
                  )}

                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1 font-sans">
                    <div className="flex justify-between text-slate-400">
                      <span>Klub / Kontingen:</span>
                      <span className="font-semibold text-slate-200 truncate ml-2">
                        {selectedValidationModal.participant.kontingen || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Asal Sekolah:</span>
                      <span className="font-semibold text-slate-200 truncate ml-2">
                        {selectedValidationModal.participant.sekolah || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Kabupaten / Kota:</span>
                      <span className="font-semibold text-slate-200 truncate ml-2">
                        {selectedValidationModal.participant.kabupatenKota || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Keypad FESPATI & Kotak Arrow Interaktif */}
                <div className="md:col-span-7 space-y-4">
                  {/* Kotak-kotak Arrow Interaktif */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-300">
                        Kotak Nilai Panah Rambahan #{selectedValidationModal.activeRNum}:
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
                    const calc = calculateLocalScores(editArrowValues);
                    return (
                      <div className="grid grid-cols-4 gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-center font-mono">
                        <div>
                          <span className="text-[10px] text-slate-500 uppercase font-sans font-bold block">Total</span>
                          <span className="text-xl font-bold text-white">{calc.total}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-red-400 uppercase font-sans font-bold block">Jml (+)</span>
                          <span className="text-xl font-bold text-red-400">{calc.jmlPlus}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-blue-400 uppercase font-sans font-bold block">Jml (6)</span>
                          <span className="text-xl font-bold text-blue-400">{calc.jml6}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-emerald-400 uppercase font-sans font-bold block">Jml (5)</span>
                          <span className="text-xl font-bold text-emerald-400">{calc.jml5}</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Keypad FESPATI On-screen */}
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("+")}
                        className="h-12 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xl flex items-center justify-center shadow transition-colors active:scale-95"
                        title="Inner Ten (+ / X) bernilai 6 poin"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("6")}
                        className="h-12 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        6
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("5")}
                        className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-lg flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("4")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        4
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("3")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        3
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("2")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        2
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("1")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("M")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                        title="Miss (0 Poin)"
                      >
                        M
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadEdit("DEL")}
                        className="h-12 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800/80 text-red-300 font-bold text-xs flex items-center justify-center shadow transition-colors active:scale-95 uppercase tracking-wider"
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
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
                      onClick={() => setSelectedValidationModal(null)}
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
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL VALIDASI SKOR BABAK ADUAN DARI CATEGORY-SHEET ── */}
      {selectedAduanModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedAduanModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-gradient-to-r from-blue-950/80 via-slate-900 to-slate-950">
              <div className="flex items-center gap-2.5">
                <Swords className="w-5 h-5 text-blue-400" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-blue-400 tracking-wider uppercase font-bold">
                      Validasi Skor Aduan — {selectedAduanModal.detail.roundTitle}
                    </span>
                    <span className="text-[10px] bg-blue-950 border border-blue-800 text-blue-300 px-2 py-0.5 rounded font-mono font-bold">
                      Match #{selectedAduanModal.detail.matchNumber}
                    </span>
                    <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-mono">
                      {activeCategory?.name}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-base leading-tight mt-0.5 flex items-center gap-2">
                    <span>
                      {selectedAduanModal.athleteA.name} vs{" "}
                      {selectedAduanModal.athleteB?.name || "BYE"}
                    </span>
                    {selectedAduanModal.detail.bantalan && (
                      <span className="text-xs font-bold text-amber-400 font-mono bg-amber-950/60 border border-amber-800/60 px-1.5 py-0.5 rounded">
                        {selectedAduanModal.detail.slotLabel ||
                          `Bantalan ${selectedAduanModal.detail.bantalan}`}
                      </span>
                    )}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAduanModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-Header: Switcher Atlet (Atlet A vs Atlet B) */}
            <div className="bg-slate-950 px-5 py-2.5 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                  Pilih Atlet:
                </span>
                <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                  {/* Tab Atlet A */}
                  <button
                    type="button"
                    onClick={() =>
                      switchAduanModalAthleteOrRambahan(
                        "A",
                        selectedAduanModal.activeRNum
                      )
                    }
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      selectedAduanModal.activeAthlete === "A"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-400"
                        : "bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700"
                    }`}
                  >
                    <span>🎯 {selectedAduanModal.athleteA.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                        selectedAduanModal.activeAthlete === "A"
                          ? "bg-blue-950 text-blue-200"
                          : "bg-slate-900 text-slate-400"
                      }`}
                    >
                      {getAduanAthleteCumulativeScore("A")} pts
                    </span>
                  </button>

                  <span className="text-slate-500 font-bold text-xs font-mono">VS</span>

                  {/* Tab Atlet B */}
                  {selectedAduanModal.athleteB ? (
                    <button
                      type="button"
                      onClick={() =>
                        switchAduanModalAthleteOrRambahan(
                          "B",
                          selectedAduanModal.activeRNum
                        )
                      }
                      className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                        selectedAduanModal.activeAthlete === "B"
                          ? "bg-amber-600 text-white shadow-md shadow-amber-600/30 ring-2 ring-amber-400"
                          : "bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700"
                      }`}
                    >
                      <span>🎯 {selectedAduanModal.athleteB.name}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                          selectedAduanModal.activeAthlete === "B"
                            ? "bg-amber-950 text-amber-200"
                            : "bg-slate-900 text-slate-400"
                        }`}
                      >
                        {getAduanAthleteCumulativeScore("B")} pts
                      </span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 italic px-2 py-1 bg-slate-900 border border-slate-800 rounded">
                      BYE (Tanpa Lawan)
                    </span>
                  )}
                </div>
              </div>

              {/* Status Match & Winner Indicator */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Status:
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-bold font-mono ${
                    selectedAduanModal.detail.status === "DONE"
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                      : selectedAduanModal.detail.status === "ONGOING"
                      ? "bg-blue-950 text-blue-300 border border-blue-800"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {selectedAduanModal.detail.status}
                </span>
              </div>
            </div>

            {/* Sub-Header 2: Rambahan Selector for Active Athlete */}
            <div className="bg-slate-950/70 border-b border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-300">
                  Rambahan (
                  {selectedAduanModal.activeAthlete === "A"
                    ? selectedAduanModal.athleteA.name
                    : selectedAduanModal.athleteB?.name}
                  ):
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[...Array(selectedAduanModal.numRambahans)].map((_, idx) => {
                    const rNum = idx + 1;
                    const isActive = selectedAduanModal.activeRNum === rNum;
                    const disp = getAduanModalRambahanDisplay(
                      selectedAduanModal.activeAthlete,
                      rNum
                    );

                    return (
                      <button
                        key={rNum}
                        type="button"
                        onClick={() =>
                          switchAduanModalAthleteOrRambahan(
                            selectedAduanModal.activeAthlete,
                            rNum
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                          isActive
                            ? selectedAduanModal.activeAthlete === "A"
                              ? "bg-blue-500 text-white shadow-md font-bold scale-105"
                              : "bg-amber-500 text-slate-950 shadow-md font-bold scale-105"
                            : disp.isModified
                            ? "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                            : disp.hasOriginal
                            ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                            : "bg-slate-900/60 text-slate-500 hover:text-slate-300 border border-slate-800"
                        }`}
                      >
                        <span>R{rNum}</span>
                        {disp.isModified ? (
                          <span
                            className={`text-[10px] px-1 py-0.2 rounded font-mono font-bold ${
                              isActive
                                ? "bg-slate-950 text-blue-400"
                                : "bg-blue-500/30 text-blue-300"
                            }`}
                          >
                            {disp.total}*
                          </span>
                        ) : disp.hasOriginal ? (
                          <span
                            className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                              isActive
                                ? "bg-slate-950 text-slate-200"
                                : "bg-slate-900 text-slate-400"
                            }`}
                          >
                            {disp.total}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Total Kumulatif Atlet Aktif */}
              <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1 rounded-lg">
                <span className="text-[11px] uppercase font-bold text-slate-400">
                  Total Kumulatif:
                </span>
                <span className="text-base font-bold font-mono text-blue-400">
                  {getAduanAthleteCumulativeScore(
                    selectedAduanModal.activeAthlete
                  )}{" "}
                  <span className="text-[10px] text-slate-400 font-normal">pts</span>
                </span>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Kolom Kiri: Foto / Info Tanding / Shoot-Off Option */}
                <div className="md:col-span-5 space-y-3">
                  {/* Detail Atlet Aktif */}
                  {(() => {
                    const activeObj =
                      selectedAduanModal.activeAthlete === "A"
                        ? selectedAduanModal.athleteA
                        : selectedAduanModal.athleteB;

                    return (
                      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1 font-sans">
                        <div className="flex justify-between items-center pb-1 border-b border-slate-800/80 mb-1">
                          <span className="font-bold text-white text-xs">
                            {activeObj?.name}
                          </span>
                          <span className="font-mono text-[10px] text-blue-400 bg-blue-950/60 border border-blue-800/60 px-1.5 py-0.2 rounded">
                            {activeObj?.uniqueId}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Klub / Kontingen:</span>
                          <span className="font-semibold text-slate-200 truncate ml-2">
                            {activeObj?.kontingen || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>G-BT / Seed:</span>
                          <span className="font-semibold text-slate-200 truncate ml-2 font-mono">
                            {activeObj?.gbt || "—"}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Foto Lembar Fisik jika ada */}
                  {(() => {
                    const activeObj =
                      selectedAduanModal.activeAthlete === "A"
                        ? selectedAduanModal.athleteA
                        : selectedAduanModal.athleteB;
                    const pUrl = activeObj?.photoUrl
                      ? getPhotoUrl(activeObj.photoUrl)
                      : undefined;

                    return pUrl ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group flex flex-col items-center">
                        <img
                          src={pUrl}
                          alt="Foto Scorecard"
                          className="w-full max-h-[260px] object-contain rounded-lg"
                        />
                        <a
                          href={pUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-medium flex items-center gap-1 border border-slate-700"
                        >
                          <span>Buka Foto Penuh</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <div className="p-4 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                        <AlertCircle className="w-6 h-6 text-blue-500/70 mx-auto" />
                        <p className="text-xs text-slate-300 font-semibold">
                          Foto fisik lembar skor tidak diunggah.
                        </p>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          Verifikasi nilai anak panah dapat dilakukan langsung dari lembar kertas wasit.
                        </p>
                      </div>
                    );
                  })()}

                  {/* Panel Shoot-Off (1 Panah Penentu jika Seri) */}
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                    <button
                      type="button"
                      onClick={() => setShowShootoffSection(!showShootoffSection)}
                      className="w-full px-3 py-2 text-xs font-bold text-slate-300 hover:text-white flex items-center justify-between bg-slate-900/80 hover:bg-slate-900 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        <span>Penetapan Shoot-Off (SO)</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {showShootoffSection ? "▲ Tutup" : "▼ Buka"}
                      </span>
                    </button>

                    {showShootoffSection && (
                      <div className="p-3 space-y-3 border-t border-slate-800 text-xs">
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          Jika skor imbang setelah 2 rambahan, masukkan nilai 1 panah Shoot-Off dan tetapkan pemenang:
                        </p>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] text-blue-300 font-bold block truncate">
                              SO: {selectedAduanModal.athleteA.name.split(" ")[0]}
                            </label>
                            <input
                              type="text"
                              value={aduanShootoffScoreA}
                              onChange={(e) => setAduanShootoffScoreA(e.target.value.toUpperCase())}
                              placeholder="Misal: 6 / +"
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-center font-mono font-bold text-white uppercase text-xs focus:ring-1 focus:ring-blue-400 outline-none"
                            />
                          </div>

                          {selectedAduanModal.athleteB && (
                            <div className="space-y-1">
                              <label className="text-[10px] text-amber-300 font-bold block truncate">
                                SO: {selectedAduanModal.athleteB.name.split(" ")[0]}
                              </label>
                              <input
                                type="text"
                                value={aduanShootoffScoreB}
                                onChange={(e) => setAduanShootoffScoreB(e.target.value.toUpperCase())}
                                placeholder="Misal: 5"
                                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-center font-mono font-bold text-white uppercase text-xs focus:ring-1 focus:ring-amber-400 outline-none"
                              />
                            </div>
                          )}
                        </div>

                        {/* Pilihan Pemenang Shoot-Off */}
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] text-slate-400 font-bold block">
                            Pemenang Shoot-Off:
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setAduanShootoffWinner("A")}
                              className={`py-1.5 px-2 rounded text-xs font-semibold truncate border ${
                                aduanShootoffWinner === "A"
                                  ? "bg-blue-600 border-blue-400 text-white"
                                  : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                              }`}
                            >
                              ✓ {selectedAduanModal.athleteA.name.split(" ")[0]}
                            </button>
                            {selectedAduanModal.athleteB && (
                              <button
                                type="button"
                                onClick={() => setAduanShootoffWinner("B")}
                                className={`py-1.5 px-2 rounded text-xs font-semibold truncate border ${
                                  aduanShootoffWinner === "B"
                                    ? "bg-amber-600 border-amber-400 text-white"
                                    : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                                }`}
                              >
                                ✓ {selectedAduanModal.athleteB.name.split(" ")[0]}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Tombol Simpan Shoot-Off */}
                        <button
                          type="button"
                          onClick={handleSaveAduanShootoff}
                          disabled={isSavingShootoff}
                          className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow transition-colors"
                        >
                          {isSavingShootoff ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Menyimpan Shoot-Off...</span>
                            </>
                          ) : (
                            <>
                              <Trophy className="w-3.5 h-3.5" />
                              <span>Simpan Hasil Shoot-Off</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Kolom Kanan: Kotak Arrow & Keypad On-screen */}
                <div className="md:col-span-7 space-y-4">
                  {/* Kotak-kotak Arrow Interaktif */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-300">
                        Kotak Nilai Panah R#{selectedAduanModal.activeRNum} (
                        {selectedAduanModal.activeAthlete === "A"
                          ? selectedAduanModal.athleteA.name
                          : selectedAduanModal.athleteB?.name}
                        ):
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("CLR")}
                        className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 font-medium transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Semua</span>
                      </button>
                    </div>

                    <div
                      className={`grid gap-2 ${
                        aduanEditArrows.length === 6
                          ? "grid-cols-6"
                          : aduanEditArrows.length === 5
                          ? "grid-cols-5"
                          : aduanEditArrows.length === 4
                          ? "grid-cols-4"
                          : aduanEditArrows.length === 3
                          ? "grid-cols-3"
                          : "grid-cols-6"
                      }`}
                    >
                      {aduanEditArrows.map((arrVal, aIdx) => {
                        const str = String(arrVal || "").trim();
                        const isActive = aduanActiveArrowIndex === aIdx;
                        const isPlus = str === "+" || str.toUpperCase() === "X";
                        const is6 = str === "6";
                        const is5 = str === "5";
                        const isMiss = str.toUpperCase() === "M";

                        return (
                          <button
                            key={aIdx}
                            type="button"
                            onClick={() => setAduanActiveArrowIndex(aIdx)}
                            className={`h-14 rounded-xl flex flex-col items-center justify-center font-mono font-bold text-base transition-all ${
                              isActive
                                ? "ring-2 ring-blue-400 bg-blue-500/20 border-2 border-blue-400 scale-105 shadow-lg shadow-blue-500/10 text-white"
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
                            <span className="text-[9px] font-sans text-slate-500 -mt-1 font-normal">
                              A{aIdx + 1}
                            </span>
                            <span className="text-lg leading-tight">{str || "·"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Summary Kalkulasi Skor */}
                  {(() => {
                    const calc = calculateLocalScores(aduanEditArrows);
                    return (
                      <div className="grid grid-cols-4 gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-center font-mono">
                        <div>
                          <span className="text-[10px] text-slate-500 uppercase font-sans font-bold block">
                            Total
                          </span>
                          <span className="text-xl font-bold text-white">
                            {calc.total}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-red-400 uppercase font-sans font-bold block">
                            Jml (+)
                          </span>
                          <span className="text-xl font-bold text-red-400">
                            {calc.jmlPlus}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-blue-400 uppercase font-sans font-bold block">
                            Jml (6)
                          </span>
                          <span className="text-xl font-bold text-blue-400">
                            {calc.jml6}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-emerald-400 uppercase font-sans font-bold block">
                            Jml (5)
                          </span>
                          <span className="text-xl font-bold text-emerald-400">
                            {calc.jml5}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Keypad FESPATI On-screen */}
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("+")}
                        className="h-12 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xl flex items-center justify-center shadow transition-colors active:scale-95"
                        title="Inner Ten (+ / X) bernilai 6 poin"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("6")}
                        className="h-12 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        6
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("5")}
                        className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-lg flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("4")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        4
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("3")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        3
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("2")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        2
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("1")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                      >
                        1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("M")}
                        className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold text-base flex items-center justify-center shadow transition-colors active:scale-95"
                        title="Miss (0 Poin)"
                      >
                        M
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAduanKeypadEdit("DEL")}
                        className="h-12 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800/80 text-red-300 font-bold text-xs flex items-center justify-center shadow transition-colors active:scale-95 uppercase tracking-wider"
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setAduanActiveArrowIndex((idx) => Math.max(0, idx - 1))
                        }
                        disabled={aduanActiveArrowIndex === 0}
                        className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                      >
                        ◀ Panah Sebelumnya
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAduanActiveArrowIndex((idx) =>
                            Math.min(aduanEditArrows.length - 1, idx + 1)
                          )
                        }
                        disabled={
                          aduanActiveArrowIndex === aduanEditArrows.length - 1
                        }
                        className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                      >
                        Panah Berikutnya ▶
                      </button>
                    </div>

                    <p className="text-[10px] text-slate-500 text-center italic pt-1">
                      Tip: Anda juga dapat menggunakan keyboard fisik (angka 1-6, +, x, m, Backspace, panah kiri/kanan, ESC untuk keluar).
                    </p>
                  </div>

                  {/* Tombol Aksi Simpan & Batal */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedAduanModal(null)}
                      disabled={isSavingAduanScore}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAduanScore}
                      disabled={isSavingAduanScore}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 active:scale-95"
                    >
                      {isSavingAduanScore ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>
                            Simpan Skor (
                            {selectedAduanModal.activeAthlete === "A"
                              ? selectedAduanModal.athleteA.name.split(" ")[0]
                              : selectedAduanModal.athleteB?.name.split(" ")[0]}
                            )
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
