"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

import {
  DocType,
  SelectedTahap,
  AttendanceFilter,
  PhotoFilter,
  SelectedAduanRound,
  SlotItem,
  AduanMatch,
} from "./_components/types";
import { PrintToolbar } from "./_components/PrintToolbar";
import { ScoringSheetView } from "./_components/ScoringSheetView";
import { CertificateView } from "./_components/CertificateView";
import { EtiketView } from "./_components/EtiketView";

export default function PrintCenterPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [docType, setDocType] = useState<DocType>("scoring");
  const [selectedTahap, setSelectedTahap] = useState<SelectedTahap>("kualifikasi");
  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceFilter>("hadir");
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>("all");
  const [selectedEtiketIds, setSelectedEtiketIds] = useState<Set<string>>(new Set());
  const [selectedGelombang, setSelectedGelombang] = useState("all");
  const [selectedAduanRound, setSelectedAduanRound] = useState<SelectedAduanRound>("all");
  const [aduanMatches, setAduanMatches] = useState<AduanMatch[]>([]);

  const filteredAduanMatches = useMemo(() => {
    if (selectedAduanRound === "all") return aduanMatches;
    if (selectedAduanRound === "final") {
      return aduanMatches.filter((m) => m.roundKey === "final" || m.roundKey === "j3");
    }
    return aduanMatches.filter((m) => m.roundKey === selectedAduanRound);
  }, [aduanMatches, selectedAduanRound]);

  const [namaWasit, setNamaWasit] = useState("");
  const [showCertBg, setShowCertBg] = useState(true);
  const [certificateConfig, setCertificateConfig] = useState<any>(null);
  const [isCertSettingsOpen, setIsCertSettingsOpen] = useState(false);
  const [activeEventSlug, setActiveEventSlug] = useState("");
  const [activeEventName, setActiveEventName] = useState("");
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [editedJuara, setEditedJuara] = useState<Record<string, string>>({});
  const [isSavingJuara, setIsSavingJuara] = useState<Record<string, boolean>>({});
  const [, setCategoryOffsets] = useState<{ [catId: string]: number }>({});

  const loadCategoryOffsets = async (sortedCategories: any[]) => {
    try {
      const offsetMap: { [catId: string]: number } = {};
      let currentOffset = 0;

      const results = await Promise.all(
        sortedCategories.map((cat) => fetchApi(`/admin/gbt/${cat.id}`)),
      );

      sortedCategories.forEach((cat, index) => {
        const res = results[index];
        const catSlots = res?.success && Array.isArray(res.slots) ? res.slots : [];
        offsetMap[cat.id] = currentOffset;
        currentOffset += catSlots.length;
      });

      setCategoryOffsets(offsetMap);
    } catch (err: any) {
      console.error("Gagal menghitung offset sertifikat:", err);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        const sorted = sortCategoriesCanonical(res.categories);
        setCategories(sorted);
        if (sorted.length > 0) setSelectedCatId(sorted[0].id);

        // Pre-calculate cumulative offsets for continuous certificate numbering
        loadCategoryOffsets(sorted);
      }
    } catch (err: any) {
      toast.error("Gagal memuat kategori");
    }
  };

  const loadSlots = async (
    catId = selectedCatId,
    tahap = selectedTahap,
    type = docType,
  ) => {
    if (!catId) return;
    setLoading(true);
    try {
      if (type === "scoring" && tahap === "aduan") {
        const res = await fetchApi(
          `/admin/gbt/aduan/preview/${catId}?targetRound=${selectedAduanRound === "all" ? "" : selectedAduanRound}`,
        );
        if (res.success) {
          const matches = res.matches || [];
          setAduanMatches(matches);
          setSlots([]);
        }
      } else {
        const queryTahap = type === "scoring" ? tahap : "kualifikasi";
        const res = await fetchApi(`/admin/gbt/${catId}?tahap=${queryTahap}`);
        if (res.success) {
          const fetchedSlots = res.slots || [];
          if (type === "certificate") {
            fetchedSlots.sort((a: any, b: any) =>
              (a.certificateNumber || "").localeCompare(b.certificateNumber || ""),
            );
          }
          setSlots(fetchedSlots);
          const initialPick = new Set<string>();
          fetchedSlots.forEach((s: any, idx: number) => {
            initialPick.add(s.pCatId || s.uniqueId || String(idx));
          });
          setSelectedEtiketIds(initialPick);
          setAduanMatches([]);
        }
      }
    } catch (err: any) {
      toast.error("Gagal memuat data atlet");
    } finally {
      setLoading(false);
    }
  };

  const loadCertificateConfig = async () => {
    try {
      const res = await fetchApi("/admin/certificate-config");
      if (res.success && res.certificate) {
        setCertificateConfig(res.certificate);
        if (res.eventSlug) setActiveEventSlug(res.eventSlug);
        if (res.eventName) setActiveEventName(res.eventName);
      }
    } catch (err: any) {
      console.error("Gagal memuat konfigurasi e-sertifikat:", err);
    }
  };

  useEffect(() => {
    loadCategories();
    loadCertificateConfig();
  }, []);

  useEffect(() => {
    if (selectedCatId) {
      loadSlots(selectedCatId, selectedTahap, docType);
    }
  }, [selectedCatId, selectedTahap, docType, selectedAduanRound]);

  const handleSyncCert = async (syncAllEvent = false) => {
    const confirmMsg = syncAllEvent
      ? "Yakin ingin mensinkronkan Nomor Surat untuk SELURUH KATEGORI di event ini secara urut dan berkelanjutan (001 s/d selesai)? Proses ini memakan waktu beberapa detik."
      : "Yakin ingin mensinkronkan Nomor Surat untuk kategori ini ke Database? Nomor akan otomatis melanjutkan dari nomor urut tertinggi di event ini.";
    
    if (!confirm(confirmMsg)) return;

    try {
      const activeEventId =
        categories.find((c: any) => c.id === selectedCatId)?.eventId ||
        (categories[0] as any)?.eventId;
      const data = await fetchApi("/admin/gbt/aduan/sync-certificates", {
        method: "POST",
        body: JSON.stringify({
          eventId: activeEventId,
          categoryId: syncAllEvent ? undefined : (selectedCatId || undefined),
        }),
      });
      if (data.success) {
        alert(`Berhasil mensinkronkan ${data.totalSynced} Sertifikat!`);
        if (selectedCatId) {
          loadSlots(selectedCatId, selectedTahap, docType);
        }
      } else {
        alert("Gagal: " + data.message);
      }
    } catch (err) {
      alert("Terjadi kesalahan jaringan.");
    }
  };

  const handleUpdateJuaraLabel = async (pCatId: string) => {
    const newLabel = editedJuara[pCatId];
    if (newLabel === undefined) return;
    setIsSavingJuara((prev) => ({ ...prev, [pCatId]: true }));
    try {
      const data = await fetchApi("/admin/gbt/aduan/update-juara", {
        method: "POST",
        body: JSON.stringify({ pCatId, juaraLabel: newLabel }),
      });
      if (data.success) {
        setSlots((prev) =>
          prev.map((s) => (s.pCatId === pCatId ? { ...s, juaraLabel: newLabel } : s)),
        );
        alert("Berhasil disimpan & disinkronkan ke Dasbor!");
      } else {
        alert("Gagal: " + data.message);
      }
    } catch (err) {
      alert("Terjadi kesalahan jaringan.");
    } finally {
      setIsSavingJuara((prev) => ({ ...prev, [pCatId]: false }));
    }
  };

  const handleClearJuara = async () => {
    if (!selectedCatId || selectedCatId === "all") {
      alert("Pilih satu kategori spesifik (bukan Semua Kategori).");
      return;
    }
    if (
      !confirm(
        "Yakin ingin membersihkan semua status juara untuk kategori ini?",
      )
    )
      return;
    try {
      const data = await fetchApi(`/admin/gbt/aduan/clear-juara/${selectedCatId}`, {
        method: "POST",
      });
      if (data.success) {
        alert("Berhasil membersihkan status juara!");
        loadSlots(selectedCatId, selectedTahap, docType);
      } else {
        alert("Gagal: " + data.message);
      }
    } catch (err) {
      alert("Error: " + (err as Error).message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handlePickAllEtiket = (currentList: any[]) => {
    const next = new Set(selectedEtiketIds);
    currentList.forEach((s, idx) => {
      next.add(s.pCatId || s.uniqueId || String(idx));
    });
    setSelectedEtiketIds(next);
  };

  const handleUnpickAllEtiket = (currentList: any[]) => {
    const next = new Set(selectedEtiketIds);
    currentList.forEach((s, idx) => {
      next.delete(s.pCatId || s.uniqueId || String(idx));
    });
    setSelectedEtiketIds(next);
  };

  const togglePickEtiket = (id: string) => {
    const next = new Set(selectedEtiketIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedEtiketIds(next);
  };

  // Available gelombang list
  const availableGelombang = Array.from(
    new Set(
      slots
        .map((s) => s.gelombang)
        .filter((g) => g !== undefined && g !== null),
    ),
  ).sort((a, b) => Number(a) - Number(b));

  // 1. Filter Gelombang
  const gelombangFilteredSlots =
    selectedGelombang === "all"
      ? slots
      : slots.filter((s) => String(s.gelombang) === selectedGelombang);

  // 2. Filter Kehadiran (Scoring) & Filter Foto (E-Tiket)
  const filteredSlots = gelombangFilteredSlots.filter((s) => {
    if (docType === "scoring" && selectedTahap === "kualifikasi") {
      if (attendanceFilter === "hadir") {
        return Boolean(s.hadir);
      }
    }
    if (docType === "etiket") {
      if (photoFilter === "has_photo" && !s.fotoUrl) {
        return false;
      }
    }
    return true;
  });

  const totalInScope = gelombangFilteredSlots.length;
  const totalHadir = gelombangFilteredSlots.filter((s) => Boolean(s.hadir)).length;
  const totalTidakHadir = totalInScope - totalHadir;
  const totalWithPhoto = gelombangFilteredSlots.filter((s) => Boolean(s.fotoUrl)).length;
  const totalNoPhoto = totalInScope - totalWithPhoto;

  const currentCategory = categories.find((c) => c.id === selectedCatId);

  return (
    <div className="space-y-6">
      {/* Header & Configuration Bar */}
      <PrintToolbar
        docType={docType}
        setDocType={setDocType}
        selectedCatId={selectedCatId}
        setSelectedCatId={setSelectedCatId}
        categories={categories}
        currentCategory={currentCategory}
        selectedGelombang={selectedGelombang}
        setSelectedGelombang={setSelectedGelombang}
        availableGelombang={availableGelombang}
        slots={slots}
        selectedTahap={selectedTahap}
        setSelectedTahap={setSelectedTahap}
        attendanceFilter={attendanceFilter}
        setAttendanceFilter={setAttendanceFilter}
        selectedAduanRound={selectedAduanRound}
        setSelectedAduanRound={setSelectedAduanRound}
        namaWasit={namaWasit}
        setNamaWasit={setNamaWasit}
        showCertBg={showCertBg}
        setShowCertBg={setShowCertBg}
        setIsCertSettingsOpen={setIsCertSettingsOpen}
        photoFilter={photoFilter}
        setPhotoFilter={setPhotoFilter}
        selectedEtiketIds={selectedEtiketIds}
        handlePickAllEtiket={handlePickAllEtiket}
        handleUnpickAllEtiket={handleUnpickAllEtiket}
        handlePrint={handlePrint}
        handleSyncCert={handleSyncCert}
        handleClearJuara={handleClearJuara}
        totalInScope={totalInScope}
        totalHadir={totalHadir}
        totalTidakHadir={totalTidakHadir}
        totalWithPhoto={totalWithPhoto}
        totalNoPhoto={totalNoPhoto}
        filteredSlotsLength={filteredSlots.length}
        gelombangFilteredSlots={gelombangFilteredSlots}
      />

      {/* Printable Sheet View */}
      <div className="print:m-0 space-y-8">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-500">
            Menyiapkan lembar cetak...
          </div>
        ) : filteredSlots.length === 0 && filteredAduanMatches.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-400 space-y-2">
            <p className="text-base font-semibold text-white">
              Tidak ada lembar cetak untuk filter ini
            </p>
            {docType === "scoring" &&
            selectedTahap === "kualifikasi" &&
            attendanceFilter === "hadir" ? (
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Belum ada atlet yang berstatus{" "}
                <span className="text-emerald-400 font-semibold">
                  HADIR (Daftar Ulang)
                </span>{" "}
                pada kategori atau gelombang ini ({totalTidakHadir} atlet belum
                hadir). Ubah pilihan filter kehadiran ke{" "}
                <span className="text-slate-300 font-semibold">
                  "Semua ({totalInScope})"
                </span>{" "}
                jika ingin tetap mencetak lembar scoring kosong.
              </p>
            ) : docType === "scoring" &&
              selectedTahap !== "kualifikasi" &&
              (currentCategory?.slug?.includes("u9") ||
                currentCategory?.name?.toLowerCase().includes("u9")) ? (
              <p className="text-xs text-amber-400 max-w-md mx-auto">
                Kategori U9 hanya memainkan babak Kualifikasi. Juara ditentukan
                langsung dari hasil Kualifikasi tanpa babak{" "}
                {selectedTahap.toUpperCase()}.
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Tidak ada data atlet yang sesuai dengan pilihan
                kategori/gelombang/tahap saat ini.
              </p>
            )}
          </div>
        ) : docType === "scoring" ? (
          <ScoringSheetView
            selectedTahap={selectedTahap}
            currentCategory={currentCategory}
            filteredAduanMatches={filteredAduanMatches}
            filteredSlots={filteredSlots}
            namaWasit={namaWasit}
          />
        ) : docType === "certificate" ? (
          <CertificateView
            filteredSlots={filteredSlots}
            currentCategory={currentCategory}
            certificateConfig={certificateConfig}
            showCertBg={showCertBg}
            editedJuara={editedJuara}
            setEditedJuara={setEditedJuara}
            handleUpdateJuaraLabel={handleUpdateJuaraLabel}
            isSavingJuara={isSavingJuara}
            isCertSettingsOpen={isCertSettingsOpen}
            setIsCertSettingsOpen={setIsCertSettingsOpen}
            loadCertificateConfig={loadCertificateConfig}
            activeEventSlug={activeEventSlug}
            activeEventName={activeEventName}
          />
        ) : (
          <EtiketView
            filteredSlots={filteredSlots}
            currentCategory={currentCategory}
            selectedEtiketIds={selectedEtiketIds}
            togglePickEtiket={togglePickEtiket}
          />
        )}
      </div>
    </div>
  );
}
