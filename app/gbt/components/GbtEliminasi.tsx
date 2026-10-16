"use client";

import React, { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Lock,
  Unlock,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Users,
  Target,
  Save,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import FieldMinimap50 from "./FieldMinimap50";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import BroadcastConfirmModal from "@/components/BroadcastConfirmModal";

interface GbtEliminasiProps {
  categories: any[];
  selectedCatId: string;
  onSelectCategory: (id: string) => void;
  onOpenShootoff?: () => void;
  onDraftSaved?: () => void;
  refreshKey?: number;
}

export default function GbtEliminasi({
  categories,
  selectedCatId,
  onSelectCategory,
  onOpenShootoff,
  onDraftSaved,
  refreshKey = 0,
}: GbtEliminasiProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [presets, setPresets] = useState<any[]>([]);

  // Local Form Controls
  const [kuota, setKuota] = useState<number>(32);
  const [gelombang, setGelombang] = useState<number>(1);
  const [startBantalan, setStartBantalan] = useState<number>(5);

  // Action states
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [locking, setLocking] = useState(false);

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

  // Load target.pdf presets once
  useEffect(() => {
    fetchApi("/admin/gbt/preset/target-pdf")
      .then((res) => {
        if (res.success && res.presets) {
          setPresets(res.presets);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch Preview whenever category, kuota, gelombang, or startBantalan changes
  const loadPreview = async (
    catId = selectedCatId,
    k?: number,
    g?: number,
    sb?: number
  ) => {
    if (!catId) return;
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (k !== undefined) queryParams.set("kuota", k.toString());
      if (g !== undefined) queryParams.set("gelombang", g.toString());
      if (sb !== undefined) queryParams.set("startBantalan", sb.toString());
      const queryString = queryParams.toString() ? `?${queryParams.toString()}` : "";

      const res = await fetchApi(
        `/admin/gbt/eliminasi/preview/${catId}${queryString}`
      );
      if (res.success) {
        setData(res);
        if (res.category) {
          setKuota(res.category.kuotaEliminasi ?? 32);
          setGelombang(res.category.gelombangEliminasi ?? 1);
          setStartBantalan(res.category.startBantalanEliminasi ?? 1);
        }
      } else {
        toast.error(res.message || "Gagal memuat preview G-BT Eliminasi");
      }
    } catch {
      toast.error("Terjadi kesalahan memuat preview Eliminasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCatId) {
      loadPreview(selectedCatId);
    }
  }, [selectedCatId, refreshKey]);

  // Apply Target.pdf Blueprint preset for the active category
  const handleApplyPreset = () => {
    const activeCat = categories.find((c) => c.id === selectedCatId);
    if (!activeCat) return;

    const slug = (activeCat.slug || activeCat.name || "").toLowerCase();
    let matchedPreset: any = null;
    let matchedCategory: any = null;

    for (const p of presets) {
      for (const c of p.categories) {
        if (
          slug.includes(c.slug.toLowerCase()) ||
          (slug.includes("u12") && c.slug.includes("u12") && slug.includes("pa") && c.slug.includes("pa")) ||
          (slug.includes("u12") && c.slug.includes("u12") && slug.includes("pi") && c.slug.includes("pi")) ||
          (slug.includes("u15") && c.slug.includes("u15") && slug.includes("pa") && c.slug.includes("pa")) ||
          (slug.includes("u15") && c.slug.includes("u15") && slug.includes("pi") && c.slug.includes("pi")) ||
          (slug.includes("dewasa") && c.slug.includes("dewasa") && slug.includes("pa") && c.slug.includes("pa")) ||
          (slug.includes("dewasa") && c.slug.includes("dewasa") && slug.includes("pi") && c.slug.includes("pi"))
        ) {
          matchedPreset = p;
          matchedCategory = c;
          break;
        }
      }
      if (matchedCategory) break;
    }

    if (matchedCategory && matchedPreset) {
      setGelombang(matchedPreset.gelombang);
      setStartBantalan(matchedCategory.startBantalan);
      setKuota(matchedCategory.quota || 32);
      toast.success(
        `Formasi Blueprint (${matchedPreset.name}) diterapkan: Gelombang ${matchedPreset.gelombang}, Bantalan ${matchedCategory.startBantalan}-${matchedCategory.endBantalan}`
      );
      loadPreview(selectedCatId, matchedCategory.quota || 32, matchedPreset.gelombang, matchedCategory.startBantalan);
    } else {
      const isPi = slug.includes("pi") || slug.includes("putri");
      const defaultStart = isPi ? 27 : 1;
      setStartBantalan(defaultStart);
      setKuota(32);
      toast.info(`Preset otomatis: Bantalan ${defaultStart} (Formasi Standar 32 Besar)`);
      loadPreview(selectedCatId, 32, gelombang, defaultStart);
    }
  };

  // Publish / Buka Gembok
  const handlePublish = async () => {
    if (!selectedCatId) return;

    if (data?.collisions?.hasAthleteCollision) {
      toast.error(
        "🚨 DIBLOKIR: Bentrok Atlet Ganda terdeteksi! Gembok tidak dapat dibuka sebelum bentrok diatasi."
      );
      return;
    }

    if (!window.confirm("Buka Gembok Eliminasi? Peserta yang lolos akan resmi ditetapkan posisi bantalannya dan skor live eliminasi akan terlihat di score-viewer.")) {
      return;
    }

    setPublishing(true);
    try {
      const res = await fetchApi("/admin/gbt/eliminasi/publish", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          kuota,
          gelombang,
          startBantalan,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        loadPreview(selectedCatId, kuota, gelombang, startBantalan);
      } else {
        toast.error(res.message || "Gagal membuka gembok eliminasi");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setPublishing(false);
    }
  };

  // Lock / Kunci Kembali (Draft)
  const handleLock = async () => {
    if (!selectedCatId) return;
    if (!window.confirm("Kunci kembali Eliminasi? Status akan kembali menjadi DRAFT dan tampilan publik di score-viewer akan disembunyikan.")) {
      return;
    }

    setLocking(true);
    try {
      const res = await fetchApi("/admin/gbt/eliminasi/lock", {
        method: "POST",
        body: JSON.stringify({ categoryId: selectedCatId }),
      });

      if (res.success) {
        toast.success(res.message);
        loadPreview(selectedCatId, kuota, gelombang, startBantalan);
      } else {
        toast.error(res.message || "Gagal mengunci babak eliminasi");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    } finally {
      setLocking(false);
    }
  };

  // Save Draft (Simpan Konfigurasi Tanpa Merilis/Buka Gembok)
  const handleReleaseJuaraU9 = async () => {
    if (!selectedCatId) return;
    if (!window.confirm("Tetapkan Juara 1, 2, 3 (dan Peringkat) untuk U9 secara langsung dari hasil Kualifikasi?")) return;
    setReleasingU9(true);
    try {
      const res = await fetchApi(`/admin/gbt/release-juara-kualifikasi/${selectedCatId}`, { method: "POST" });
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message || "Gagal merilis juara");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setReleasingU9(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedCatId) return;

    setSavingDraft(true);
    try {
      const res = await fetchApi("/admin/gbt/eliminasi/draft", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          kuota,
          gelombang,
          startBantalan,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        loadPreview(selectedCatId, kuota, gelombang, startBantalan);
        onDraftSaved?.();
      } else {
        toast.error(res.message || "Gagal menyimpan draft eliminasi");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSavingDraft(false);
    }
  };

  const [editingDraft, setEditingDraft] = useState(false);
  const [releasingU9, setReleasingU9] = useState(false);

  const activeCategory = categories.find((c) => c.id === selectedCatId);
  const isDirect = Boolean(data?.category?.isEliminasiDirect ?? activeCategory?.isEliminasiDirect);
  const isLocked = data?.category?.isEliminasiLocked !== false;
  const collisions = data?.collisions || {};
  const slots = data?.slots || [];

  return (
    <div className="space-y-6">
      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {sortCategoriesCanonical(categories).map((c) => {
          const isCatDirect = Boolean(c.isEliminasiDirect);
          return (
            <button
              key={c.id}
              onClick={() => onSelectCategory(c.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                selectedCatId === c.id
                  ? "bg-amber-600 text-white shadow-md shadow-amber-600/30"
                  : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>{c.name}</span>
              {isCatDirect && (
                <span className="text-[10px] bg-slate-800 text-amber-400 px-1.5 py-0.5 rounded font-mono">
                  Direct
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Direct Category Notice */}
      {isDirect ? (
        <div className="bg-amber-950/30 border border-amber-800/60 rounded-2xl p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-amber-200">
            Kategori Direct (Tanpa Babak Eliminasi)
          </h3>
          <p className="text-sm text-slate-300 max-w-xl mx-auto">
            Sesuai konfigurasi G-BT, kategori <strong>{activeCategory?.name}</strong> diatur berstatus <em>Eliminasi Direct</em> (hasil langsung ditentukan dari Kualifikasi tanpa menyusun formasi bantalan eliminasi).
          </p>
          <p className="text-xs text-slate-400">
            Jika ingin mengaktifkan babak eliminasi untuk kategori ini, silakan nonaktifkan toggle <strong>Eliminasi Direct</strong> pada menu <em>Ubah Konfigurasi G-BT</em>.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
            {onOpenShootoff && (
              <button
                onClick={onOpenShootoff}
                className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-amber-600/20 transition-all"
              >
                <Target className="w-4 h-4" />
                <span>Periksa / Input Shoot-Off Kualifikasi</span>
              </button>
            )}
            <button
              onClick={handleReleaseJuaraU9}
              disabled={releasingU9}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{releasingU9 ? "Memproses..." : "Release Sertifikat Juara Kualifikasi"}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Top Control Bar & Stage Lock Status */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Status Babak Eliminasi:
                  </span>
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      <Lock className="w-3.5 h-3.5" />
                      DRAFT / TERKUNCI (Disembunyikan dari Publik)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      <Unlock className="w-3.5 h-3.5" />
                      TERBUKA / RESMI DIRILIS (Live Score & Bagan Aktif)
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  Konfigurasi formasi bantalan eliminasi (2 Face Target per Bantalan: Target A & B).
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenShootoff && (
                  <button
                    type="button"
                    onClick={onOpenShootoff}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white rounded-lg text-xs font-bold shadow-md shadow-orange-500/20 transition-all active:scale-95"
                    title="Input & Kelola Hasil Shoot-Off Babak Eliminasi"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>🎯 Input Shoot-Off Eliminasi</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleApplyPreset}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
                  title="Gunakan Formasi Rekomendasi Target.pdf"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Preset Blueprint Target.pdf</span>
                </button>

                <button
                  type="button"
                  onClick={() => loadPreview()}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold border border-slate-700 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={savingDraft}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600/20 hover:bg-blue-600 border border-blue-500/40 text-blue-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm disabled:opacity-50"
                  title="Simpan pengaturan kuota, gelombang, dan bantalan sebagai Draft (belum dirilis ke publik)"
                >
                  <Save className={`w-3.5 h-3.5 ${savingDraft ? "animate-spin" : ""}`} />
                  <span>{savingDraft ? "Menyimpan..." : "Simpan Draft"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setBroadcastModal({
                      isOpen: true,
                      categoryId: selectedCatId,
                      categoryName: activeCategory?.name,
                      categorySlug: activeCategory?.slug,
                      stage: "ELIMINASI",
                      actionType: "gbt_eliminasi",
                      actionTitle: "⚔️ Broadcast 32 Besar & Bantalan",
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
                  title="Kirim daftar 32 besar & alokasi bantalan eliminasi ke WhatsApp"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Broadcast 32 Besar</span>
                </button>

                {isLocked ? (
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={publishing || collisions.hasAthleteCollision || slots.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Unlock className={`w-3.5 h-3.5 ${publishing ? "animate-spin" : ""}`} />
                    <span>{publishing ? "Membuka..." : "Buka Gembok & Rilis Resmi"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleLock}
                    disabled={locking}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-600/20 hover:bg-amber-600 border border-amber-500/40 text-amber-300 hover:text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    <Lock className={`w-3.5 h-3.5 ${locking ? "animate-spin" : ""}`} />
                    <span>{locking ? "Mengunci..." : "Kunci Kembali (Draft)"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Adjustment Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center justify-between">
                  <span>Kuota Lolos Eliminasi (Atlet)</span>
                  <span className="text-[10px] text-amber-400 font-mono">
                    {kuota > 0
                      ? `${slots.length > 0 ? `${slots.length} Atlet Terjadwal (${Math.ceil(slots.length / (data?.category?.targetPerBantalanEliminasi || 2))} Bantalan)` : `${kuota} Besar (${Math.ceil(kuota / (data?.category?.targetPerBantalanEliminasi || 2))} Bantalan)`} • Kuota: ${kuota}`
                      : "0 (Direct)"}
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="256"
                  value={kuota}
                  onChange={(e) => {
                    const val = Math.max(0, parseInt(e.target.value) || 0);
                    setKuota(val);
                    loadPreview(selectedCatId, val, gelombang, startBantalan);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500 font-mono"
                  placeholder="Angka bebas (cth: 2, 4, 8, 10, 16, 32)"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[2, 4, 8, 10, 16, 32, 0].map((presetVal) => (
                    <button
                      key={presetVal}
                      type="button"
                      onClick={() => {
                        setKuota(presetVal);
                        loadPreview(selectedCatId, presetVal, gelombang, startBantalan);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                        kuota === presetVal
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-300"
                      }`}
                    >
                      {presetVal === 0 ? "0 (Direct)" : `${presetVal}`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Gelombang Lapangan
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={gelombang}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 1;
                    setGelombang(val);
                    loadPreview(selectedCatId, kuota, val, startBantalan);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Mulai Dari Bantalan
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={startBantalan}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 1;
                      setStartBantalan(val);
                      loadPreview(selectedCatId, kuota, gelombang, val);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-[11px] text-slate-400 whitespace-nowrap font-mono">
                    s.d. Bantalan {startBantalan + Math.max(0, Math.ceil(slots.length / 2) - 1)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Smart Anti-Collision Engine Alert Banner */}
          {collisions.hasAthleteCollision && (
            <div className="bg-red-950/40 border border-red-800/80 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                <ShieldAlert className="w-5 h-5 text-red-400 flex-shrink-0" />
                <span>🚨 BLOKIR KESELAMATAN: TERDETEKSI BENTROK ATLET GANDA!</span>
              </div>
              <p className="text-xs text-red-200/90 leading-relaxed">
                Terdapat atlet yang lolos di kategori ini yang juga terjadwal di kategori lain pada <strong>Gelombang {gelombang}</strong>. Seorang atlet tidak mungkin menembak di dua bantalan serentak! Sistem menonaktifkan tombol <em>Buka Gembok</em> hingga bentrok ini dipisahkan ke gelombang berbeda.
              </p>
              <div className="mt-2 bg-slate-950/80 border border-red-900/50 rounded-lg p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-red-300 uppercase tracking-wider">
                  Daftar Atlet Bentrok:
                </div>
                {collisions.athleteCollisions.map((ac: any, idx: number) => (
                  <div key={idx} className="text-xs text-slate-300 flex items-center justify-between border-b border-slate-800/50 pb-1">
                    <span className="font-semibold text-white">&bull; {ac.athleteName || ac.name || "Nama Atlet"}</span>
                    <span className="text-red-400 font-mono text-[11px]">
                      {ac.reason || ac.message || `Bentrok dengan kategori ${ac.otherCategoryName || ac.categoryB || "Lain"}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {collisions.hasButtCollision && (
            <div className="bg-amber-950/30 border border-amber-800/60 rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>PERINGATAN TUMPANG TINDIH BANTALAN FISIK</span>
              </div>
              <p className="text-xs text-amber-200/90">
                Alokasi bantalan untuk kategori ini menumpuk dengan kategori lain pada Gelombang {gelombang}. Silakan geser angka <em>Mulai Dari Bantalan</em> untuk menghindari bentrok fisik.
              </p>
              {collisions.buttCollisions.map((bc: any, idx: number) => (
                <div key={idx} className="text-[11px] text-amber-300 font-mono">
                  &bull; {bc.overlapRange ? `Rentang bentrok: Bantalan ${bc.overlapRange}${bc.categoryB ? ` (dengan kategori "${bc.categoryB}")` : ""}` : bc.message || bc.reason}
                </div>
              ))}
            </div>
          )}

          {!collisions.hasAthleteCollision && !collisions.hasButtCollision && slots.length > 0 && (
            <div className="bg-emerald-950/20 border border-emerald-800/40 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-emerald-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span><strong>Formasi Aman:</strong> Bebas bentrok atlet ganda dan tumpang tindih bantalan fisik.</span>
              </div>
              <span className="text-[11px] text-emerald-500 font-mono">
                {slots.length} Atlet &bull; {Math.ceil(slots.length / 2)} Bantalan Terpakai
              </span>
            </div>
          )}

          {/* Minimap Denah Lapangan */}
          <FieldMinimap50
            gelombang={gelombang}
            startBantalan={startBantalan}
            activeButtsCount={Math.ceil(slots.length / 2)}
            categoryName={activeCategory?.name || "Kategori"}
            categorySlug={activeCategory?.slug || ""}
            buttCollisions={collisions.buttCollisions || []}
            totalButts={data?.category?.maxBantalanEliminasi || activeCategory?.maxBantalanEliminasi || activeCategory?.maxBantalan || 8}
            allWaveCategories={
              data?.waveCategories && data.waveCategories.length > 0
                ? data.waveCategories
                : categories
                    .filter((c: any) => c.id !== selectedCatId)
                    .flatMap((c: any) => {
                      const list: any[] = [];
                      if ((c.gelombangEliminasi || 1) === gelombang) {
                        const start = c.startBantalanEliminasi || 1;
                        const count = Math.ceil((c.kuotaEliminasi || 32) / (c.targetPerBantalanEliminasi || 2));
                        list.push({
                          name: `${c.name} (Eliminasi)`,
                          slug: c.slug,
                          startBantalan: start,
                          endBantalan: start + count - 1,
                          color: c.slug?.includes("pi") || c.name?.toLowerCase().includes("putri")
                            ? "bg-pink-600 text-white border-pink-700"
                            : "bg-sky-600 text-white border-sky-700",
                        });
                      }
                      if (c.gelombangAduan === gelombang) {
                        const start = c.startBantalanAduan || 1;
                        const count = Math.ceil((c.quotaAduan || 16) / (c.targetPerBantalanAduan || 2));
                        list.push({
                          name: `${c.name} (Aduan)`,
                          slug: c.slug,
                          startBantalan: start,
                          endBantalan: start + count - 1,
                          color: c.slug?.includes("pi") || c.name?.toLowerCase().includes("putri")
                            ? "bg-pink-600 text-white border-pink-700"
                            : "bg-sky-600 text-white border-sky-700",
                        });
                      }
                      return list;
                    })
            }
          />

          {/* Roster / G-BT Eliminasi Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  Daftar Peserta Lolos Eliminasi (2 Face Target per Bantalan)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">
                  Total Terjadwal: <strong className="text-white font-mono">{slots.length} Atlet</strong>
                </span>
                {onOpenShootoff && (
                  <button
                    type="button"
                    onClick={onOpenShootoff}
                    className="ml-2 flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 rounded-lg text-xs font-semibold border border-amber-500/30 transition-all"
                  >
                    <Target className="w-3.5 h-3.5 text-amber-400" />
                    <span>Input Shoot-Off Eliminasi</span>
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                Memuat simulasi formasi...
              </div>
            ) : slots.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                Belum ada data peserta yang memenuhi kriteria eliminasi.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Seed / Rank</th>
                      <th className="py-3 px-4 font-semibold">Alokasi Bantalan</th>
                      <th className="py-3 px-4 font-semibold">Face Target</th>
                      <th className="py-3 px-4 font-semibold">Nama Atlet</th>
                      <th className="py-3 px-4 font-semibold">Kontingen / Klub</th>
                      <th className="py-3 px-4 font-semibold text-right">Skor Kualifikasi</th>
                      <th className="py-3 px-4 font-semibold text-center">Nilai SO</th>
                      <th className="py-3 px-4 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-200 font-medium">
                    {slots.map((slot: any, idx: number) => {
                      const isTargetA = slot.target === "A";
                      return (
                        <tr
                          key={slot.participantId || idx}
                          className={`hover:bg-slate-800/40 transition-colors ${
                            idx % 2 === 0 ? "bg-slate-900/30" : "bg-slate-900/70"
                          }`}
                        >
                          <td className="py-3 px-4 font-mono text-slate-400">
                            <div className="flex items-center gap-1.5">
                              <span>#{slot.rank || idx + 1}</span>
                              {slot.isShootoffDone && slot.shootoffScore && (
                                <span
                                  title={`Nilai Shoot-Off: ${slot.shootoffScore}${slot.shootoffClosest ? ' (Closest to Center)' : ''}`}
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                >
                                  SO: {slot.shootoffScore}{slot.shootoffClosest ? "*" : ""}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-amber-400 bg-amber-950/40 border border-amber-800/50 px-2 py-0.5 rounded text-[11px]">
                              Bantalan {slot.bantalan}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                                isTargetA
                                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                              }`}
                            >
                              Target {slot.target} ({slot.label})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-white font-semibold">
                            {slot.name}
                          </td>
                          <td className="py-3 px-4 text-slate-300">
                            {slot.kontingen}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-200">
                            {slot.totalSkor || 0}
                          </td>
                          <td className="py-3 px-4 text-center font-mono">
                            {slot.isShootoffDone && slot.shootoffScore ? (
                              <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[11px] font-bold">
                                <span>🎯 {slot.shootoffScore}</span>
                                {slot.shootoffClosest && (
                                  <span className="text-[9px] bg-amber-500/40 text-amber-100 px-1 rounded font-sans font-semibold">
                                    Closest
                                  </span>
                                )}
                              </span>
                            ) : slot.needsShootoff ? (
                              <span className="text-[10px] text-amber-400 font-sans italic bg-amber-950/40 border border-amber-800/50 px-1.5 py-0.5 rounded">
                                Menunggu SO
                              </span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {slot.isShootoffDone && slot.shootoffScore ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-0.5 rounded-full font-semibold">
                                Terkonfirmasi (SO: {slot.shootoffScore}{slot.shootoffClosest ? "*" : ""})
                              </span>
                            ) : slot.needsShootoff ? (
                              <button
                                type="button"
                                onClick={onOpenShootoff}
                                title="Klik untuk membuka Input Shoot-Off Eliminasi"
                                className="inline-flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 bg-amber-950/50 hover:bg-amber-900/60 border border-amber-700/60 px-2.5 py-0.5 rounded-full font-bold transition-all cursor-pointer shadow-sm"
                              >
                                ⚠️ Seri (Klik Input SO)
                              </button>
                            ) : (
                              <span className="text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-full font-semibold">
                                Terkonfirmasi
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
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
