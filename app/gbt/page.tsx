"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Target,
  Layers,
  Wand2,
  RefreshCw,
  Edit3,
  X,
  UserCheck,
  ShieldAlert,
  Settings,
  RotateCcw,
  MessageSquare,
  Swords,
} from "lucide-react";
import { toast } from "sonner";
import ShootoffModal from "./components/ShootoffModal";
import GbtEliminasi from "./components/GbtEliminasi";
import GbtAduan from "./components/GbtAduan";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import BroadcastConfirmModal from "@/components/BroadcastConfirmModal";

export default function GbtManagerPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [categoryData, setCategoryData] = useState<any>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [packing, setPacking] = useState(false);
  const [stageTab, setStageTab] = useState<"KUALIFIKASI" | "ELIMINASI" | "ADUAN">("KUALIFIKASI");
  const [shootoffModalOpen, setShootoffModalOpen] = useState(false);
  const [shootoffTahap, setShootoffTahap] = useState<"KUALIFIKASI" | "ELIMINASI" | "ADUAN">("KUALIFIKASI");

  // WhatsApp Broadcast Modal State
  const [broadcastModal, setBroadcastModal] = useState<{
    isOpen: boolean;
    categoryId?: string;
    categoryName?: string;
    categorySlug?: string;
    stage?: "KUALIFIKASI" | "ELIMINASI" | "ADUAN";
    actionType: string;
    actionTitle?: string;
  } | null>(null);

  // 3-Stage Format Configuration Modal State
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configForm, setConfigForm] = useState({
    // Target Face Profile
    targetFaceType: "RING_6",

    // Kualifikasi
    rambahanKualifikasi: 5,
    arrowKualifikasi: 9,
    maxBantalan: 50,
    targetPerBantalan: 3,
    startBantalan: 1,
    startGelombang: 1,

    // Eliminasi
    quotaEliminasi: 32,
    rambahanEliminasi: 2,
    arrowEliminasi: 6,
    maxBantalanEliminasi: 50,
    targetPerBantalanEliminasi: 2,
    startBantalanEliminasi: 1,
    isEliminasiDirect: false,

    // Aduan
    quotaAduan: 8,
    penilaianAduan: "Akumulasi Total Skor",
    rambahanAduan: 2,
    arrowAduan: 6,
    targetPerBantalanAduan: 2,
    maxBantalanAduan: 50,
    startBantalanAduan: 1,
    isAduanDirect: false,

    autoRepack: true,
  });
  const [savingConfig, setSavingConfig] = useState(false);

  const openConfigModal = async () => {
    if (!selectedCatId) return;
    try {
      const res = await fetchApi(`/admin/categories/${selectedCatId}/settings`);
      const cat = res.success && res.category ? res.category : categoryData;
      setConfigForm({
        targetFaceType: (cat?.targetFaceType as any) || "RING_6",
        rambahanKualifikasi: cat?.rambahanKualifikasi ?? 5,
        arrowKualifikasi: cat?.arrowKualifikasi ?? 9,
        maxBantalan: cat?.maxBantalan ?? 50,
        targetPerBantalan: cat?.targetPerBantalan ?? 3,
        startBantalan: cat?.startBantalan ?? 1,
        startGelombang: cat?.startGelombang ?? 1,

        quotaEliminasi: cat?.quotaEliminasi ?? 32,
        rambahanEliminasi: cat?.rambahanEliminasi ?? 2,
        arrowEliminasi: cat?.arrowEliminasi ?? 6,
        maxBantalanEliminasi: cat?.maxBantalanEliminasi ?? 50,
        targetPerBantalanEliminasi: cat?.targetPerBantalanEliminasi ?? 2,
        startBantalanEliminasi: cat?.startBantalanEliminasi ?? 1,
        isEliminasiDirect: Boolean(cat?.isEliminasiDirect),

        quotaAduan: cat?.quotaAduan ?? 8,
        penilaianAduan: cat?.penilaianAduan ?? "Akumulasi Total Skor",
        rambahanAduan: cat?.rambahanAduan ?? 2,
        arrowAduan: cat?.arrowAduan ?? 6,
        targetPerBantalanAduan: cat?.targetPerBantalanAduan ?? 2,
        maxBantalanAduan: cat?.maxBantalanAduan ?? 50,
        startBantalanAduan: cat?.startBantalanAduan ?? 1,
        isAduanDirect: Boolean(cat?.isAduanDirect),

        autoRepack: true,
      });
      setConfigModalOpen(true);
    } catch {
      setConfigModalOpen(true);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCatId) return;

    setSavingConfig(true);
    try {
      const res = await fetchApi(`/admin/categories/${selectedCatId}/settings`, {
        method: "PATCH",
        body: JSON.stringify(configForm),
      });

      if (res.success) {
        toast.success(res.message);
        setConfigModalOpen(false);
        loadCategories();
        loadGbtData();
        setRefreshKey((prev) => prev + 1);
      } else {
        toast.error(res.message || "Gagal menyimpan konfigurasi");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSavingConfig(false);
    }
  };

  // Manual Override Modal
  const [overrideModal, setOverrideModal] = useState<any | null>(null);
  const [overrideForm, setOverrideForm] = useState({
    gelombang: 1,
    bantalan: 1,
    target: "A",
  });
  const [savingOverride, setSavingOverride] = useState(false);
  const [cancelingOverride, setCancelingOverride] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleCancelOverride = async () => {
    if (!overrideModal?.pCatId) return;
    setCancelingOverride(true);
    try {
      const res = await fetchApi("/admin/gbt/override/cancel", {
        method: "POST",
        body: JSON.stringify({ pCatId: overrideModal.pCatId }),
      });
      if (res.success) {
        toast.success(res.message);
        setOverrideModal(null);
        loadGbtData();
      } else {
        toast.error(res.message || "Gagal membatalkan override manual");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setCancelingOverride(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        // Filter out official categories from G-BT Manager (Official tidak bertanding / tidak memiliki G-BT)
        const isOfficialCategory = (c: any) =>
          Boolean(c.isOfficial) ||
          c.slug === "official" ||
          c.name?.toLowerCase().includes("official");

        const compCats = sortCategoriesCanonical(
          res.categories.filter((c: any) => !isOfficialCategory(c))
        );
        setCategories(compCats);
        if ((!selectedCatId || !compCats.some((c: any) => c.id === selectedCatId)) && compCats.length > 0) {
          setSelectedCatId(compCats[0].id);
        }
      }
    } catch (err: any) {
      toast.error("Gagal memuat kategori");
    }
  };

  const loadGbtData = async () => {
    if (!selectedCatId) return;
    setLoading(true);
    try {
      const res = await fetchApi(`/admin/gbt/${selectedCatId}`);
      if (res.success) {
        setCategoryData(res.category);
        setSlots(res.slots || []);
      }
    } catch (err: any) {
      toast.error("Gagal memuat visualisasi G-BT");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedCatId) {
      loadGbtData();
    }
  }, [selectedCatId]);

  const handleAutoPack = async () => {
    if (!selectedCatId) return;
    setPacking(true);
    try {
      const res = await fetchApi(`/admin/gbt/autopack/${selectedCatId}`, {
        method: "POST",
      });
      if (res.success) {
        toast.success(res.message);
        loadGbtData();
      } else {
        toast.error(res.message || "Gagal menyusun slot G-BT");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setPacking(false);
    }
  };

  const openOverrideModal = (slot: any) => {
    setOverrideModal(slot);
    setOverrideForm({
      gelombang: slot.gelombang,
      bantalan: slot.bantalan,
      target: slot.target,
    });
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideModal) return;

    setSavingOverride(true);
    try {
      const res = await fetchApi("/admin/gbt/override", {
        method: "POST",
        body: JSON.stringify({
          pCatId: overrideModal.pCatId,
          ...overrideForm,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        setOverrideModal(null);
        loadGbtData();
      } else {
        toast.error(res.message || "Gagal mengubah posisi bantalan");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan");
    } finally {
      setSavingOverride(false);
    }
  };

  // Group slots by Gelombang & Bantalan
  const gelombangMap = new Map<number, Map<number, any[]>>();
  for (const slot of slots) {
    const g = slot.gelombang || 1;
    const b = slot.bantalan || 1;

    if (!gelombangMap.has(g)) {
      gelombangMap.set(g, new Map<number, any[]>());
    }
    const bMap = gelombangMap.get(g)!;
    if (!bMap.has(b)) {
      bMap.set(b, []);
    }
    bMap.get(b)!.push(slot);
  }

  const sortedGelombangs = Array.from(gelombangMap.keys()).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">G-BT Manager</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Pusat konfigurasi, visualisasi bantalan, dan susun padat otomatis kualifikasi FESPATI
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stageTab === "KUALIFIKASI" && (
            <>
              <button
                onClick={() =>
                  setBroadcastModal({
                    isOpen: true,
                    categoryId: selectedCatId,
                    categoryName: categoryData?.name,
                    categorySlug: categoryData?.slug,
                    stage: "KUALIFIKASI",
                    actionType: "gbt_kualifikasi",
                    actionTitle: "🎯 Broadcast G-BT Kualifikasi",
                  })
                }
                disabled={!categoryData}
                className="flex items-center gap-1.5 sm:gap-2 bg-emerald-700/80 hover:bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-semibold shadow-md shadow-emerald-700/20 transition-all border border-emerald-600/50 disabled:opacity-50 flex-1 sm:flex-none justify-center cursor-pointer"
                title="Kirim pengumuman alokasi gelombang & bantalan kualifikasi ke WhatsApp"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
                <span>Broadcast G-BT</span>
              </button>

              <button
                onClick={handleAutoPack}
                disabled={packing || loading}
                className="flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 flex-1 sm:flex-none justify-center cursor-pointer"
              >
                <Wand2 className={`w-3.5 h-3.5 ${packing ? "animate-spin" : ""}`} />
                <span>{packing ? "Menyusun..." : "Auto-Pack"}</span>
              </button>
            </>
          )}

          <button
            onClick={loadGbtData}
            disabled={loading}
            className="flex items-center gap-1.5 sm:gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all flex-1 sm:flex-none justify-center cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Top Stage Switcher (Kualifikasi vs Eliminasi vs Aduan) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-900/90 p-2 sm:p-2.5 rounded-2xl border border-slate-800 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setStageTab("KUALIFIKASI")}
            className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              stageTab === "KUALIFIKASI"
                ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Target className="w-4 h-4" />
            <span>1. Kualifikasi</span>
          </button>

          <button
            type="button"
            onClick={() => setStageTab("ELIMINASI")}
            className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              stageTab === "ELIMINASI"
                ? "bg-amber-600 text-white shadow-lg shadow-amber-600/30"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>2. Eliminasi</span>
          </button>

          <button
            type="button"
            onClick={() => setStageTab("ADUAN")}
            className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              stageTab === "ADUAN"
                ? "bg-rose-600 text-white shadow-lg shadow-rose-600/30"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>3. Aduan (1v1)</span>
          </button>
        </div>

        {/* Global Shoot-off Button */}
        <button
          type="button"
          onClick={() => {
            setShootoffTahap(stageTab === "ELIMINASI" ? "ELIMINASI" : stageTab === "ADUAN" ? "ADUAN" : "KUALIFIKASI");
            setShootoffModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 transition-all w-full md:w-auto"
        >
          <Target className="w-4 h-4" />
          <span>🎯 Shoot-Off {stageTab === "ELIMINASI" ? "Eliminasi" : stageTab === "ADUAN" ? "Aduan" : "Kualifikasi"}</span>
        </button>
      </div>

      {/* Stage Tab Content */}
      {stageTab === "KUALIFIKASI" && (
        <>
          {/* Category Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCatId(c.id)}
                className={`px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 flex-shrink-0 cursor-pointer ${
                  selectedCatId === c.id
                    ? "bg-red-600 text-white shadow-md shadow-red-600/30"
                    : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                <span>{c.name}</span>
              </button>
            ))}
          </div>

          {/* Category Info Banner */}
          {categoryData && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="text-slate-400">Total Atlet Lunas:</span>
                <strong className="text-white text-sm font-mono">{slots.length} Atlet</strong>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-4 text-slate-400">
                <span>Gel Awal: <strong className="text-slate-200">{categoryData.startGelombang}</strong></span>
                <span>Bantalan Awal: <strong className="text-slate-200">{categoryData.startBantalan}</strong></span>
                <span>Bantalan Max: <strong className="text-slate-200">{categoryData.maxBantalan}</strong></span>
                <span>Target: <strong className="text-slate-200">{categoryData.targetPerBantalan} ({categoryData.targetPerBantalan === 2 ? "A, B" : categoryData.targetPerBantalan === 4 ? "A, B, C, D" : "A, B, C"})</strong></span>
              </div>
              <button
                onClick={openConfigModal}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600/20 hover:bg-blue-600 border border-blue-500/40 text-blue-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm w-full md:w-auto cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Ubah Konfigurasi G-BT</span>
              </button>
            </div>
          )}

      {/* Visual Bantalan Grid per Gelombang */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-500">
          Memuat visualisasi bantalan...
        </div>
      ) : sortedGelombangs.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-500">
          Belum ada atlet berstatus LUNAS di kategori ini.
        </div>
      ) : (
        <div className="space-y-8">
          {sortedGelombangs.map((gel) => {
            const bMap = gelombangMap.get(gel)!;
            const sortedBantalans = Array.from(bMap.keys()).sort((a, b) => a - b);

            return (
              <div key={gel} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-red-500" />
                    <h2 className="font-bold text-white text-base">Gelombang {gel}</h2>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    {sortedBantalans.length} Bantalan Terisi
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {sortedBantalans.map((bantalanNum) => {
                    const targetSlots = bMap.get(bantalanNum) || [];

                    return (
                      <div
                        key={bantalanNum}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-inner"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                            Bantalan {bantalanNum}
                          </span>
                          <span className="text-xs font-mono text-slate-500">{gel}-{bantalanNum}</span>
                        </div>

                        {/* Slot Target A, B, C */}
                        <div className="space-y-2">
                          {["A", "B", "C"].map((letter) => {
                            const athlete = targetSlots.find((s) => s.target === letter);

                            if (!athlete) {
                              return (
                                <div
                                  key={letter}
                                  className="h-14 border border-dashed border-slate-800/80 rounded-lg flex items-center justify-center text-xs text-slate-600"
                                >
                                  Slot {letter} Kosong
                                </div>
                              );
                            }

                            return (
                              <div
                                key={letter}
                                className="bg-slate-900/90 hover:bg-slate-800/80 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between group transition-all"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-6 h-6 rounded-md bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold font-mono text-xs flex-shrink-0">
                                    {letter}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-white truncate">
                                      {athlete.name}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {athlete.kontingen}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1">
                                  {athlete.isManual && (
                                    <span
                                      className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1 py-0.5 rounded"
                                      title="Manual Override"
                                    >
                                      Manual
                                    </span>
                                  )}
                                  <button
                                    onClick={() => openOverrideModal(athlete)}
                                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                                    title="Tukar Bantalan"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Tab 2: Eliminasi */}
      {stageTab === "ELIMINASI" && (
        <GbtEliminasi
          categories={categories}
          selectedCatId={selectedCatId}
          onSelectCategory={setSelectedCatId}
          onOpenShootoff={() => {
            setShootoffTahap("ELIMINASI");
            setShootoffModalOpen(true);
          }}
          onDraftSaved={() => {
            loadCategories();
            setRefreshKey((prev) => prev + 1);
          }}
          refreshKey={refreshKey}
        />
      )}

      {/* Tab 3: Aduan */}
      {stageTab === "ADUAN" && (
        <GbtAduan
          categories={categories}
          selectedCatId={selectedCatId}
          onSelectCategory={setSelectedCatId}
          onOpenShootoff={() => {
            setShootoffTahap("ADUAN");
            setShootoffModalOpen(true);
          }}
          onDraftSaved={() => {
            loadCategories();
            setRefreshKey((prev) => prev + 1);
          }}
          refreshKey={refreshKey}
        />
      )}

      {/* Global Shoot-off Modal */}
      <ShootoffModal
        isOpen={shootoffModalOpen}
        onClose={() => setShootoffModalOpen(false)}
        categoryId={selectedCatId}
        categoryName={categories.find((c) => c.id === selectedCatId)?.name || "Kategori"}
        targetFaceType={categories.find((c) => c.id === selectedCatId)?.targetFaceType}
        defaultTahap={shootoffTahap}
        onSaved={() => {
          loadGbtData();
          setRefreshKey((prev) => prev + 1);
        }}
      />

      {/* Manual Override Modal */}
      {overrideModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-4 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setOverrideModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-base sm:text-lg font-bold text-white mb-1">Manual Override Bantalan</h2>
            <p className="text-xs text-slate-400 mb-5">
              Pindahkan atlet <strong className="text-white">{overrideModal.name}</strong> ke posisi bantalan lain
            </p>

            <form onSubmit={handleSaveOverride} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Gelombang</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  required
                  value={overrideForm.gelombang}
                  onChange={(e) =>
                    setOverrideForm({ ...overrideForm, gelombang: parseInt(e.target.value) || 1 })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nomor Bantalan</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={overrideForm.bantalan}
                  onChange={(e) =>
                    setOverrideForm({ ...overrideForm, bantalan: parseInt(e.target.value) || 1 })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Face</label>
                <select
                  value={overrideForm.target}
                  onChange={(e) => setOverrideForm({ ...overrideForm, target: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                </select>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-800">
                {overrideModal.isManual ? (
                  <button
                    type="button"
                    onClick={handleCancelOverride}
                    disabled={cancelingOverride}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold text-amber-300 hover:text-white bg-amber-600/20 hover:bg-amber-600 border border-amber-500/30 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${cancelingOverride ? "animate-spin" : ""}`} />
                    <span>{cancelingOverride ? "Mereset..." : "Batal Manual Override"}</span>
                  </button>
                ) : (
                  <div></div>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOverrideModal(null)}
                    className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingOverride}
                    className="flex-1 sm:flex-none px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50"
                  >
                    {savingOverride ? "Menyimpan..." : "Terapkan"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3-Stage Format Configuration Modal */}
      {configModalOpen && categoryData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
                <Settings className="w-4 sm:w-5 h-4 sm:h-5 text-blue-400 flex-shrink-0" />
                <span className="truncate">FORMAT: {categoryData.name}</span>
              </div>
              <button
                onClick={() => setConfigModalOpen(false)}
                className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-5 text-xs">
              {/* TARGET FACE PROFILE SELECTOR */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-inner">
                <div>
                  <label className="block text-xs font-bold text-white mb-0.5 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-red-500" />
                    <span>Tipe Target Face (Bantalan Sasaran Kategori)</span>
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Menentukan keypad wasit, hierarki tie-breaker klasemen & aduan, serta opsi skor shoot-off.
                  </p>
                </div>
                <div className="w-full sm:w-80">
                  <select
                    value={configForm.targetFaceType || "RING_6"}
                    onChange={(e) => setConfigForm({ ...configForm, targetFaceType: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-red-500 shadow-sm"
                  >
                    <option value="RING_6">RING 6 — FESPATI (+, 6, 5, 4, 3, 2, 1, M)</option>
                    <option value="RING_5">RING 5 — Tradisional (+, 5, 4, 3, 2, 1, M)</option>
                    <option value="MEGA_MENDUNG">MEGA MENDUNG — 10 Poin (10..1, M)</option>
                    <option value="RING_PUTA">RING PUTA — 2 Poin (2, 1, M)</option>
                    <option value="PUTA">PUTA — Hit/Miss 1 Poin (1, M)</option>
                  </select>
                </div>
              </div>

              {/* 3-COLUMN GRID: KUALIFIKASI | ELIMINASI | ADUAN */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* KOLOM 1: KUALIFIKASI */}
                <div className="bg-slate-950/70 border border-emerald-500/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                    <span className="font-black text-emerald-400 text-xs uppercase tracking-wider">Kualifikasi</span>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded font-semibold">Tahap 1</span>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Rambahan</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={configForm.rambahanKualifikasi}
                      onChange={(e) => setConfigForm({ ...configForm, rambahanKualifikasi: parseInt(e.target.value) || 5 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Arrow</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={configForm.arrowKualifikasi}
                      onChange={(e) => setConfigForm({ ...configForm, arrowKualifikasi: parseInt(e.target.value) || 9 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Bantalan (Kapasitas)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={configForm.maxBantalan}
                      onChange={(e) => setConfigForm({ ...configForm, maxBantalan: parseInt(e.target.value) || 50 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Face Target</label>
                    <select
                      value={configForm.targetPerBantalan}
                      onChange={(e) => setConfigForm({ ...configForm, targetPerBantalan: parseInt(e.target.value) || 3 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value={2}>2 Target (A, B)</option>
                      <option value={3}>3 Target (A, B, C)</option>
                      <option value={4}>4 Target (A, B, C, D)</option>
                    </select>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Kapasitas Gelon:</span>
                    <strong className="text-sm font-mono font-bold text-emerald-400">
                      {configForm.maxBantalan * configForm.targetPerBantalan} Atlet
                    </strong>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Start Bantalan</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={configForm.startBantalan}
                      onChange={(e) => setConfigForm({ ...configForm, startBantalan: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* KOLOM 2: ELIMINASI */}
                <div className="bg-slate-950/70 border border-amber-500/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
                    <span className="font-black text-amber-400 text-xs uppercase tracking-wider">Eliminasi</span>
                    <span className="text-[10px] bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded font-semibold">Tahap 2</span>
                  </div>

                  {/* Toggle Eliminasi Direct */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={configForm.isEliminasiDirect}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, isEliminasiDirect: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 bg-slate-950 border-slate-700"
                      />
                      <div>
                        <span className="font-bold text-amber-400 text-xs block">
                          Eliminasi Direct
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-tight">
                          Kualifikasi langsung menentukan hasil / tanpa eliminasi
                        </span>
                      </div>
                    </label>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Rank Terbesar (Kuota)</label>
                    <input
                      type="number"
                      min="1"
                      max="256"
                      required
                      value={configForm.quotaEliminasi}
                      onChange={(e) => setConfigForm({ ...configForm, quotaEliminasi: parseInt(e.target.value) || 32 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Rambahan</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={configForm.rambahanEliminasi}
                      onChange={(e) => setConfigForm({ ...configForm, rambahanEliminasi: parseInt(e.target.value) || 2 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Arrow</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={configForm.arrowEliminasi}
                      onChange={(e) => setConfigForm({ ...configForm, arrowEliminasi: parseInt(e.target.value) || 6 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Bantalan (Kapasitas)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={configForm.maxBantalanEliminasi}
                      onChange={(e) => setConfigForm({ ...configForm, maxBantalanEliminasi: parseInt(e.target.value) || 50 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Face Target</label>
                    <select
                      value={configForm.targetPerBantalanEliminasi}
                      onChange={(e) => setConfigForm({ ...configForm, targetPerBantalanEliminasi: parseInt(e.target.value) || 2 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value={2}>2 Target (A, B)</option>
                      <option value={3}>3 Target (A, B, C)</option>
                      <option value={4}>4 Target (A, B, C, D)</option>
                    </select>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Kapasitas Gelon:</span>
                    <strong className="text-sm font-mono font-bold text-amber-400">
                      {configForm.maxBantalanEliminasi * configForm.targetPerBantalanEliminasi} Atlet
                    </strong>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Start Bantalan</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={configForm.startBantalanEliminasi}
                      onChange={(e) => setConfigForm({ ...configForm, startBantalanEliminasi: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* KOLOM 3: ADUAN */}
                <div className="bg-slate-950/70 border border-blue-500/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-blue-500/20 pb-2">
                    <span className="font-black text-blue-400 text-xs uppercase tracking-wider">Aduan</span>
                    <span className="text-[10px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded font-semibold">Tahap 3</span>
                  </div>

                  {/* Toggle Aduan Direct */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={configForm.isAduanDirect}
                        onChange={(e) =>
                          setConfigForm({ ...configForm, isAduanDirect: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-blue-500 focus:ring-blue-400 bg-slate-950 border-slate-700"
                      />
                      <div>
                        <span className="font-bold text-blue-400 text-xs block">
                          Aduan Direct
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-tight">
                          Tanpa bagan aduan gugur / langsung penetapan juara
                        </span>
                      </div>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">Bagan</label>
                      <select
                        value={configForm.quotaAduan}
                        onChange={(e) => setConfigForm({ ...configForm, quotaAduan: parseInt(e.target.value) || 8 })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value={2}>2 (Final Langsung)</option>
                        <option value={4}>4 (SF)</option>
                        <option value={8}>8 (QF)</option>
                        <option value={16}>16 (1/8)</option>
                        <option value={32}>32 (1/16)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Sistem Penilaian</label>
                      <select
                        value={configForm.penilaianAduan || "Akumulasi Total Skor"}
                        onChange={(e) => setConfigForm({ ...configForm, penilaianAduan: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="Akumulasi Total Skor">Akumulasi Total Skor</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Rambahan</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={configForm.rambahanAduan}
                      onChange={(e) => setConfigForm({ ...configForm, rambahanAduan: parseInt(e.target.value) || 2 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Arrow</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={configForm.arrowAduan}
                      onChange={(e) => setConfigForm({ ...configForm, arrowAduan: parseInt(e.target.value) || 6 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Face Target</label>
                    <select
                      value={configForm.targetPerBantalanAduan}
                      onChange={(e) => setConfigForm({ ...configForm, targetPerBantalanAduan: parseInt(e.target.value) || 2 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value={2}>2 Target (A, B)</option>
                      <option value={3}>3 Target (A, B, C)</option>
                      <option value={4}>4 Target (A, B, C, D)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Bantalan (Kapasitas)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={configForm.maxBantalanAduan}
                      onChange={(e) => setConfigForm({ ...configForm, maxBantalanAduan: parseInt(e.target.value) || 50 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Kapasitas Gelon:</span>
                    <strong className="text-sm font-mono font-bold text-blue-400">
                      {configForm.maxBantalanAduan * configForm.targetPerBantalanAduan} Atlet
                    </strong>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Start Bantalan</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={configForm.startBantalanAduan}
                      onChange={(e) => setConfigForm({ ...configForm, startBantalanAduan: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Auto-Repack Checkbox */}
              <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="autoRepack"
                  checked={configForm.autoRepack}
                  onChange={(e) => setConfigForm({ ...configForm, autoRepack: e.target.checked })}
                  className="mt-0.5 rounded border-slate-700 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="autoRepack" className="text-xs text-slate-300 cursor-pointer">
                  <span className="font-semibold text-white block">Auto-Pack Susun Ulang Slot Kualifikasi</span>
                  Susun padat ulang atlet lunas tanpa celah sesuai konfigurasi lapangan baru di atas.
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="px-6 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/30 transition-all disabled:opacity-50"
                >
                  {savingConfig ? "Menyimpan..." : "Simpan Seluruh Format Pertandingan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WhatsApp Broadcast Preview & Confirmation Modal */}
      {broadcastModal && (
        <BroadcastConfirmModal
          isOpen={broadcastModal.isOpen}
          onClose={() => setBroadcastModal(null)}
          categoryId={broadcastModal.categoryId}
          categoryName={broadcastModal.categoryName}
          categorySlug={broadcastModal.categorySlug}
          stage={broadcastModal.stage}
          actionType={broadcastModal.actionType}
          actionTitle={broadcastModal.actionTitle}
        />
      )}
    </div>
  );
}
