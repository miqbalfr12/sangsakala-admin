"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { fetchApi } from "@/lib/api";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import { ValidationModalState, AduanModalState } from "./_components/types";
import { handleExportExcel, handleExportCSV } from "./_components/exportUtils";
import { CategorySheetToolbar } from "./_components/CategorySheetToolbar";
import { CategorySheetTable } from "./_components/CategorySheetTable";
import { ScoreValidationModal } from "./_components/ScoreValidationModal";
import { AduanValidationModal } from "./_components/AduanValidationModal";
import CategoryFormModal from "@/components/CategoryFormModal";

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

  // State Modal Validasi Skor (Kualifikasi & Eliminasi)
  const [selectedValidationModal, setSelectedValidationModal] = useState<ValidationModalState | null>(null);

  // State Modal Validasi Skor Babak Aduan 1v1
  const [selectedAduanModal, setSelectedAduanModal] = useState<AduanModalState | null>(null);

  // State Modal Tambah/Edit Kategori
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalData, setCategoryModalData] = useState<any | null>(null);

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

  // Open validation modal for Kualifikasi / Eliminasi
  const openValidationModal = (row: any, stage: "KUALIFIKASI" | "ELIMINASI", rNum: number) => {
    const arrowCount =
      (stage === "ELIMINASI" ? activeCategory?.arrowEliminasi : activeCategory?.arrowKualifikasi) || 6;
    const numR = (stage === "ELIMINASI" ? numRambahanElim : numRambahanKual) || 6;
    const allRambahans = (stage === "ELIMINASI" ? row.eliminasi?.rambahans : row.kualifikasi?.rambahans) || [];
    const targetRb = allRambahans.find((rb: any) => Number(rb.nomor) === rNum);
    const photo = targetRb?.photoUrl || row.photoUrl || undefined;

    setSelectedValidationModal({
      participant: row,
      stage,
      activeRNum: rNum,
      arrowCount,
      numRambahans: numR,
      allRambahans,
      photoUrl: photo,
    });
  };

  // Open Aduan validation modal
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
  };

  // Filtered & Sorted rows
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

  // Visibility Flags
  const showGBT = viewStage === "all" || viewStage === "kualifikasi";
  const showKual = viewStage === "all" || viewStage === "kualifikasi";
  const showElim = viewStage === "all" || viewStage === "eliminasi";
  const showAduan = viewStage === "all" || viewStage === "aduan";

  // Hitung total kolom untuk Header Huruf Excel (A, B, C...)
  const totalColsCount =
    11 +
    (showGBT ? 4 : 0) +
    (showKual ? numRambahanKual + 5 : 0) +
    (showElim ? numRambahanElim + 3 : 0) +
    (showAduan ? 7 : 0) +
    5;

  const totalAthletes = sheetData?.rows?.length || 0;
  const lunasCount = sheetData?.rows?.filter((r: any) => r.status === "LUNAS").length || 0;
  const hadirCount = sheetData?.rows?.filter((r: any) => r.hadir).length || 0;

  return (
    <div className="space-y-4">
      {/* Toolbar & Filter Bar */}
      <CategorySheetToolbar
        categories={categories}
        selectedCatId={selectedCatId}
        onSelectCategory={setSelectedCatId}
        loading={loading}
        onRefresh={() => selectedCatId && loadSheetData(selectedCatId)}
        isSocketConnected={isSocketConnected}
        onExportExcel={() => handleExportExcel(sheetData, filteredRows, numRambahanKual, numRambahanElim)}
        onExportCSV={() => handleExportCSV(sheetData, filteredRows, numRambahanKual, numRambahanElim)}
        hasRows={filteredRows.length > 0}
        search={search}
        onSearchChange={setSearch}
        filterStatus={filterStatus}
        onFilterStatusChange={setFilterStatus}
        viewStage={viewStage}
        onViewStageChange={setViewStage}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        totalAthletes={totalAthletes}
        filteredCount={filteredRows.length}
        lunasCount={lunasCount}
        hadirCount={hadirCount}
        onAddCategory={() => {
          setCategoryModalData(null);
          setCategoryModalOpen(true);
        }}
        onEditCategory={() => {
          if (activeCategory) {
            setCategoryModalData(activeCategory);
            setCategoryModalOpen(true);
          }
        }}
      />

      {/* Main Spreadsheet Table */}
      <CategorySheetTable
        loading={loading}
        filteredRows={filteredRows}
        numRambahanKual={numRambahanKual}
        numRambahanElim={numRambahanElim}
        showGBT={showGBT}
        showKual={showKual}
        showElim={showElim}
        showAduan={showAduan}
        totalColsCount={totalColsCount}
        onOpenValidationModal={openValidationModal}
        onOpenAduanModal={openAduanValidationModal}
      />

      {/* Modal Validasi Skor Kualifikasi / Eliminasi */}
      {selectedValidationModal && (
        <ScoreValidationModal
          modalData={selectedValidationModal}
          activeCategory={activeCategory}
          selectedCatId={selectedCatId}
          onClose={() => setSelectedValidationModal(null)}
          onSuccess={async () => {
            if (selectedCatId) await loadSheetData(selectedCatId, true);
          }}
        />
      )}

      {/* Modal Validasi Skor Babak Aduan 1v1 */}
      {selectedAduanModal && (
        <AduanValidationModal
          modalData={selectedAduanModal}
          activeCategory={activeCategory}
          selectedCatId={selectedCatId}
          onClose={() => setSelectedAduanModal(null)}
          onSuccess={async () => {
            if (selectedCatId) await loadSheetData(selectedCatId, true);
          }}
        />
      )}

      {/* Modal Tambah / Edit Kategori */}
      <CategoryFormModal
        isOpen={categoryModalOpen}
        category={categoryModalData}
        onClose={() => {
          setCategoryModalOpen(false);
          setCategoryModalData(null);
        }}
        onSuccess={async () => {
          await loadCategories();
          if (selectedCatId) {
            await loadSheetData(selectedCatId, true);
          }
        }}
      />
    </div>
  );
}
