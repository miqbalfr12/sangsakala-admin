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
} from "lucide-react";
import { toast } from "sonner";

export default function GbtManagerPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [categoryData, setCategoryData] = useState<any>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [packing, setPacking] = useState(false);

  // G-BT Configuration Modal State
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configForm, setConfigForm] = useState({
    startGelombang: 1,
    startBantalan: 1,
    maxBantalan: 10,
    targetPerBantalan: 3,
    autoRepack: true,
  });
  const [savingConfig, setSavingConfig] = useState(false);

  const openConfigModal = () => {
    if (!categoryData) return;
    setConfigForm({
      startGelombang: categoryData.startGelombang ?? 1,
      startBantalan: categoryData.startBantalan ?? 1,
      maxBantalan: categoryData.maxBantalan ?? 10,
      targetPerBantalan: categoryData.targetPerBantalan ?? 3,
      autoRepack: true,
    });
    setConfigModalOpen(true);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCatId) return;

    setSavingConfig(true);
    try {
      const res = await fetchApi(`/admin/gbt/config/${selectedCatId}`, {
        method: "PATCH",
        body: JSON.stringify(configForm),
      });

      if (res.success) {
        toast.success(res.message);
        setConfigModalOpen(false);
        loadGbtData();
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
      toast.error("Gagal memuat kategori turnamen");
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">G-BT Manager</h1>
          <p className="text-sm text-slate-400">
            Pusat konfigurasi, visualisasi bantalan, dan susun padat otomatis kualifikasi FESPATI
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleAutoPack}
            disabled={packing || loading}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
          >
            <Wand2 className={`w-3.5 h-3.5 ${packing ? "animate-spin" : ""}`} />
            <span>{packing ? "Menyusun..." : "Auto-Pack Padat 1-Klik"}</span>
          </button>

          <button
            onClick={loadGbtData}
            disabled={loading}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCatId(c.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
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
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-slate-400">Total Atlet Lunas:</span>
            <strong className="text-white text-sm font-mono">{slots.length} Atlet</strong>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            <span>Gelombang Awal: <strong className="text-slate-200">{categoryData.startGelombang}</strong></span>
            <span>Bantalan Awal: <strong className="text-slate-200">{categoryData.startBantalan}</strong></span>
            <span>Bantalan Max: <strong className="text-slate-200">{categoryData.maxBantalan}</strong></span>
            <span>Target/Bantalan: <strong className="text-slate-200">{categoryData.targetPerBantalan} ({categoryData.targetPerBantalan === 2 ? "A, B" : categoryData.targetPerBantalan === 4 ? "A, B, C, D" : "A, B, C"})</strong></span>
          </div>
          <button
            onClick={openConfigModal}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600 border border-blue-500/40 text-blue-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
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

      {/* Manual Override Modal */}
      {overrideModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setOverrideModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-white mb-1">Manual Override Bantalan</h2>
            <p className="text-xs text-slate-400 mb-6">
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

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setOverrideModal(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingOverride}
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50"
                >
                  {savingOverride ? "Menyimpan..." : "Terapkan Posisi Baru"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* G-BT Configuration Modal */}
      {configModalOpen && categoryData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Settings className="w-4 h-4 text-blue-400" />
                <span>Konfigurasi Lapangan: {categoryData.name}</span>
              </div>
              <button
                onClick={() => setConfigModalOpen(false)}
                className="text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Gelombang Awal</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={configForm.startGelombang}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, startGelombang: parseInt(e.target.value) || 1 })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Sesi gelombang mulai</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Bantalan Awal</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={configForm.startBantalan}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, startBantalan: parseInt(e.target.value) || 1 })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Nomor bantalan start</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Bantalan Max</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={configForm.maxBantalan}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, maxBantalan: parseInt(e.target.value) || 10 })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Kapasitas max bantalan</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Target / Bantalan</label>
                  <select
                    value={configForm.targetPerBantalan}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, targetPerBantalan: parseInt(e.target.value) || 3 })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value={2}>2 Atlet (A, B)</option>
                    <option value={3}>3 Atlet (A, B, C)</option>
                    <option value={4}>4 Atlet (A, B, C, D)</option>
                  </select>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Atlet per bantalan</span>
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
                  <span className="font-semibold text-white block">Langsung Auto-Pack Susun Ulang</span>
                  Susun padat ulang atlet lunas tanpa celah sesuai konfigurasi baru di atas.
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
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-600/30 transition-all disabled:opacity-50"
                >
                  {savingConfig ? "Menyimpan..." : "Simpan Konfigurasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
