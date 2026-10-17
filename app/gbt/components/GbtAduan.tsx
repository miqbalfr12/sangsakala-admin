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
  Swords,
  Target,
  Users,
  Save,
  Layers,
  Trophy,
  Medal,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import FieldMinimap50 from "./FieldMinimap50";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import BroadcastConfirmModal from "@/components/BroadcastConfirmModal";

interface GbtAduanProps {
  categories: any[];
  selectedCatId: string;
  onSelectCategory: (id: string) => void;
  onOpenShootoff?: () => void;
  onDraftSaved?: () => void;
  refreshKey?: number;
}

export default function GbtAduan({
  categories,
  selectedCatId,
  onSelectCategory,
  onOpenShootoff,
  onDraftSaved,
  refreshKey = 0,
}: GbtAduanProps) {
  const [loading, setLoading] = useState(false);
  const [releasingU9, setReleasingU9] = useState(false);
  const [data, setData] = useState<any>(null);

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

  // Local Form Controls
  const [roundsConfig, setRoundsConfig] = useState<Record<string, { gelombang: number; startBantalan: number; isPublished?: boolean }>>({});
  const [activeRoundTab, setActiveRoundTab] = useState<string>("all");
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

  // Fetch Preview
  const loadPreview = async (
    catId = selectedCatId,
    targetRound = activeRoundTab,
    g?: number,
    sb?: number,
    cfg?: Record<string, { gelombang: number; startBantalan: number; isPublished?: boolean }>
  ) => {
    if (!catId) return;
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (targetRound && targetRound !== "all") queryParams.set("targetRound", targetRound);
      if (g !== undefined) queryParams.set("gelombang", g.toString());
      if (sb !== undefined) queryParams.set("startBantalan", sb.toString());
      if (cfg) queryParams.set("roundsConfig", JSON.stringify(cfg));
      const queryString = queryParams.toString() ? `?${queryParams.toString()}` : "";

      const res = await fetchApi(
        `/admin/gbt/aduan/preview/${catId}${queryString}`
      );
      if (res.success) {
        setData(res);
        const rCfg = res.roundsConfig || res.category?.aduanRoundsConfig || {};
        setRoundsConfig(rCfg);

        // Update form controls based on selected targetRound
        if (targetRound && targetRound !== "all" && rCfg[targetRound]) {
          setGelombang(rCfg[targetRound].gelombang);
          setStartBantalan(rCfg[targetRound].startBantalan);
        } else if (res.category) {
          setGelombang(res.category.gelombangAduan ?? 1);
          setStartBantalan(res.category.startBantalanAduan ?? 1);
        }
      } else {
        toast.error(res.message || "Gagal memuat preview G-BT Aduan");
      }
    } catch {
      toast.error("Terjadi kesalahan memuat preview Aduan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCatId) {
      loadPreview(selectedCatId, activeRoundTab);
    }
  }, [selectedCatId, refreshKey]);

  // Round switcher handler
  const handleSelectRoundTab = (tabId: string) => {
    setActiveRoundTab(tabId);
    let targetG = gelombang;
    let targetSb = startBantalan;

    if (tabId !== "all" && roundsConfig[tabId]) {
      targetG = roundsConfig[tabId].gelombang;
      targetSb = roundsConfig[tabId].startBantalan;
    } else if (data?.category) {
      targetG = data.category.gelombangAduan ?? 1;
      targetSb = data.category.startBantalanAduan ?? 1;
    }

    setGelombang(targetG);
    setStartBantalan(targetSb);
    loadPreview(selectedCatId, tabId, targetG, targetSb, roundsConfig);
  };

  // Quick adjustment handlers
  const handleGelombangChange = (val: number) => {
    setGelombang(val);
    const nextConfig = { ...roundsConfig };
    if (activeRoundTab !== "all") {
      nextConfig[activeRoundTab] = {
        ...nextConfig[activeRoundTab],
        gelombang: val,
        startBantalan: startBantalan,
      };
    } else {
      for (const key of Object.keys(nextConfig)) {
        nextConfig[key] = { ...nextConfig[key], gelombang: val };
      }
    }
    setRoundsConfig(nextConfig);
    loadPreview(selectedCatId, activeRoundTab, val, startBantalan, nextConfig);
  };

  const handleStartBantalanChange = (val: number) => {
    setStartBantalan(val);
    const nextConfig = { ...roundsConfig };
    if (activeRoundTab !== "all") {
      nextConfig[activeRoundTab] = {
        ...nextConfig[activeRoundTab],
        gelombang: gelombang,
        startBantalan: val,
      };
    } else {
      for (const key of Object.keys(nextConfig)) {
        nextConfig[key] = { ...nextConfig[key], startBantalan: val };
      }
    }
    setRoundsConfig(nextConfig);
    loadPreview(selectedCatId, activeRoundTab, gelombang, val, nextConfig);
  };

  // Publish / Buka Gembok
  const handlePublish = async () => {
    if (!selectedCatId) return;

    if (data?.collisions?.hasAthleteCollision) {
      toast.error(
        "🚨 DIBLOKIR: Bentrok Atlet Ganda terdeteksi! Gembok tidak dapat dibuka."
      );
      return;
    }

    const roundTitle = activeRound ? activeRound.title : "Semua Babak Aduan";
    if (!window.confirm(`Rilis Resmi G-BT untuk ${roundTitle}? Alokasi bantalan babak ini akan resmi dirilis dan tampil di score-viewer.`)) {
      return;
    }

    setPublishing(true);
    try {
      const res = await fetchApi("/admin/gbt/aduan/publish", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          targetRound: activeRoundTab !== "all" ? activeRoundTab : undefined,
          gelombang,
          startBantalan,
          roundsConfig,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        const updatedCfg = res.roundsConfig || roundsConfig;
        setRoundsConfig(updatedCfg);
        loadPreview(selectedCatId, activeRoundTab, gelombang, startBantalan, updatedCfg);
        onDraftSaved?.();
      } else {
        toast.error(res.message || "Gagal membuka gembok aduan");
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
    const roundTitle = activeRound ? activeRound.title : "Semua Babak Aduan";
    if (!window.confirm(`Kunci kembali ${roundTitle}? Alokasi G-BT babak ini akan kembali berstatus DRAFT dan disembunyikan dari penampil publik.`)) {
      return;
    }

    setLocking(true);
    try {
      const res = await fetchApi("/admin/gbt/aduan/lock", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          targetRound: activeRoundTab !== "all" ? activeRoundTab : undefined,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        const updatedCfg = res.roundsConfig || roundsConfig;
        setRoundsConfig(updatedCfg);
        loadPreview(selectedCatId, activeRoundTab, gelombang, startBantalan, updatedCfg);
        onDraftSaved?.();
      } else {
        toast.error(res.message || "Gagal mengunci babak aduan");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    } finally {
      setLocking(false);
    }
  };

  // Save Draft (Simpan Konfigurasi Aduan Tanpa Merilis)
  const handleSaveDraft = async () => {
    if (!selectedCatId) return;

    setSavingDraft(true);
    try {
      const res = await fetchApi("/admin/gbt/aduan/draft", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          targetRound: activeRoundTab !== "all" ? activeRoundTab : undefined,
          gelombang,
          startBantalan,
          roundsConfig,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        const updatedCfg = res.roundsConfig || roundsConfig;
        setRoundsConfig(updatedCfg);
        loadPreview(selectedCatId, activeRoundTab, gelombang, startBantalan, updatedCfg);
        onDraftSaved?.();
      } else {
        toast.error(res.message || "Gagal menyimpan draft aduan");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSavingDraft(false);
    }
  };

  const activeCategory = categories.find((c) => c.id === selectedCatId);
  const isDirect = Boolean(data?.category?.isAduanDirect ?? activeCategory?.isAduanDirect);
  const isCategoryLocked = data?.category?.isAduanLocked !== false;
  const categoryQuota = Number(data?.category?.quotaAduan ?? 16);
  const collisions = data?.collisions || {};
  const matches = data?.matches || [];
  const rounds = data?.rounds || [];

  const activeRound = rounds.find((r: any) => r.id === activeRoundTab);
  const currentRoundButtsCount = activeRound
    ? activeRound.buttsCount
    : (data?.activeButts || Math.ceil((data?.category?.quotaAduan || 16) / 2));
  const maxButtsCapacity = data?.activeButts || 8;

  const isCurrentRoundPublished = activeRoundTab !== "all"
    ? Boolean((roundsConfig[activeRoundTab] as any)?.isPublished)
    : (!isCategoryLocked && Object.values(roundsConfig).some((c: any) => c?.isPublished));

  // Render individual match card
  const renderMatchCard = (m: any) => {
    const hasPartA = Boolean(m.participantA);
    const hasPartB = Boolean(m.participantB);

    let roundBadgeColor = "bg-slate-800 text-slate-300 border-slate-700";
    if (m.roundKey === "final") roundBadgeColor = "bg-amber-500/20 text-amber-300 border-amber-500/40";
    else if (m.roundKey === "j3") roundBadgeColor = "bg-orange-500/20 text-orange-300 border-orange-500/40";
    else if (m.roundKey === "r4") roundBadgeColor = "bg-purple-500/20 text-purple-300 border-purple-500/40";
    else if (m.roundKey === "r8") roundBadgeColor = "bg-sky-500/20 text-sky-300 border-sky-500/40";

    return (
      <div
        key={m.matchNumber}
        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-850/40 transition-colors"
      >
        {/* Left: Match & Butt Badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-mono font-bold text-xs text-white border border-slate-700 shadow-inner">
            M{m.matchNumber}
          </div>
          <div>
            <div className="font-bold text-white text-xs flex flex-wrap items-center gap-2">
              <span className="text-emerald-400 font-mono">Bantalan {m.bantalan}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-mono border ${roundBadgeColor}`}>
                {m.round}
              </span>
              {!m.winnerId && m.status !== "DONE" && (m.scoreA !== null || m.scoreB !== null) && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm(`Sahkan hasil pertandingan M${m.matchNumber} (${m.round}) sekarang? Skor rambahan yang masuk akan disahkan sebagai hasil akhir dan pemenang akan otomatis melaju ke babak berikutnya.`)) return;
                    try {
                      const res = await fetchApi(`/admin/gbt/aduan/matches/${m.id}/finalize-early`, {
                        method: "POST",
                        body: JSON.stringify({ categoryId: selectedCatId, finalizerName: "Admin" }),
                      });
                      if (res.success) {
                        toast.success(res.message || `Match M${m.matchNumber} berhasil disahkan!`);
                        loadPreview();
                      } else {
                        toast.error(res.message || "Gagal mengesahkan match");
                      }
                    } catch (err: any) {
                      toast.error(err.message || "Terjadi kesalahan jaringan");
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10px] text-emerald-300 hover:text-white bg-emerald-950/70 hover:bg-emerald-700/80 border border-emerald-500/50 px-2 py-0.5 rounded font-bold transition-all cursor-pointer shadow-sm active:scale-95 ml-auto sm:ml-2"
                  title="Sahkan pertandingan dengan skor rambahan saat ini"
                >
                  ⚡ Sahkan Selesai
                </button>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              Gelombang {m.gelombang} &bull; Target A vs Target B
            </div>
          </div>
        </div>

        {/* Middle: Competitors VS */}
        <div className="flex-1 max-w-2xl grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Target Face A */}
          <div className={`bg-slate-950/70 border rounded-xl p-3 flex items-center justify-between gap-2 transition-all ${
            m.winnerId && m.winnerId === m.participantA?.id
              ? "border-emerald-500/60 bg-emerald-950/20 ring-1 ring-emerald-500/40"
              : "border-slate-800/80"
          }`}>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-mono font-bold bg-sky-500/20 text-sky-400 px-1.5 py-0.5 rounded border border-sky-500/30">
                  Target A &bull; {m.feederA || (m.seedA ? `Seed #${m.seedA}` : "A")}
                </span>
                {m.winnerId && m.winnerId === m.participantA?.id && (
                  <span className="text-[9px] font-bold bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded font-mono uppercase">
                    Pemenang
                  </span>
                )}
              </div>
              <div className="font-semibold text-xs text-white truncate">
                {hasPartA ? m.participantA.name : (m.feederA || "TBD (Menunggu Babak Sebelumnya)")}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {hasPartA ? m.participantA.kontingen : "-"}
              </div>
            </div>
            {m.scoreA !== null && m.scoreA !== undefined && (
              <div className="flex flex-col items-end gap-1">
                <div className="text-sm font-bold font-mono text-white px-2 py-1 bg-slate-900 rounded border border-slate-800">
                  {m.scoreA}
                </div>
                {m.scoreA === m.scoreB && !m.winnerId && onOpenShootoff && (
                  <button
                    type="button"
                    onClick={onOpenShootoff}
                    className="inline-flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 bg-amber-950/50 hover:bg-amber-900/60 border border-amber-700/60 px-2 py-0.5 rounded font-bold transition-all cursor-pointer shadow-sm"
                    title="Match Seri! Klik untuk Input Shoot-Off"
                  >
                    🎯 Input SO
                  </button>
                )}
                {m.shootoffScoreA !== undefined && m.shootoffScoreA !== null && (
                  <div className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                    SO: {m.shootoffScoreA} {m.shootoffClosest === "A" && "(Closest)"}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Target Face B */}
          <div className={`bg-slate-950/70 border rounded-xl p-3 flex items-center justify-between gap-2 transition-all ${
            m.winnerId && m.winnerId === m.participantB?.id
              ? "border-emerald-500/60 bg-emerald-950/20 ring-1 ring-emerald-500/40"
              : "border-slate-800/80"
          }`}>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30">
                  Target B &bull; {m.feederB || (m.seedB ? `Seed #${m.seedB}` : "B")}
                </span>
                {m.winnerId && m.winnerId === m.participantB?.id && (
                  <span className="text-[9px] font-bold bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded font-mono uppercase">
                    Pemenang
                  </span>
                )}
              </div>
              <div className="font-semibold text-xs text-white truncate">
                {hasPartB ? m.participantB.name : (m.feederB || "TBD (Menunggu Babak Sebelumnya)")}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {hasPartB ? m.participantB.kontingen : "-"}
              </div>
            </div>
            {m.scoreB !== null && m.scoreB !== undefined && (
              <div className="flex flex-col items-end gap-1">
                <div className="text-sm font-bold font-mono text-white px-2 py-1 bg-slate-900 rounded border border-slate-800">
                  {m.scoreB}
                </div>
                {m.scoreA === m.scoreB && !m.winnerId && onOpenShootoff && (
                  <button
                    type="button"
                    onClick={onOpenShootoff}
                    className="inline-flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 bg-amber-950/50 hover:bg-amber-900/60 border border-amber-700/60 px-2 py-0.5 rounded font-bold transition-all cursor-pointer shadow-sm"
                    title="Match Seri! Klik untuk Input Shoot-Off"
                  >
                    🎯 Input SO
                  </button>
                )}
                {m.shootoffScoreB !== undefined && m.shootoffScoreB !== null && (
                  <div className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                    SO: {m.shootoffScoreB} {m.shootoffClosest === "B" && "(Closest)"}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {sortCategoriesCanonical(categories).map((c) => {
          const isCatDirect = Boolean(c.isAduanDirect);
          return (
            <button
              key={c.id}
              onClick={() => onSelectCategory(c.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                selectedCatId === c.id
                  ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                  : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{c.name}</span>
              {isCatDirect && (
                <span className="text-[10px] bg-slate-800 text-rose-400 px-1.5 py-0.5 rounded font-mono">
                  Tanpa Aduan
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Direct Category Notice */}
      {isDirect ? (
        <div className="bg-rose-950/20 border border-rose-800/50 rounded-2xl p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-rose-200">
            Kategori Direct (Tanpa Babak Aduan)
          </h3>
          <p className="text-sm text-slate-300 max-w-xl mx-auto">
            Sesuai konfigurasi G-BT, kategori <strong>{activeCategory?.name}</strong> diatur berstatus <em>Aduan Direct</em> (tidak menggunakan bagan aduan gugur).
          </p>
          <p className="text-xs text-slate-400">
            Jika ingin mengaktifkan bagan aduan untuk kategori ini, silakan nonaktifkan toggle <strong>Aduan Direct</strong> pada menu <em>Ubah Konfigurasi G-BT</em>.
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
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
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Status G-BT {activeRound ? `(${activeRound.title})` : "(Semua Babak)"}:
                  </span>
                  {!isCurrentRoundPublished ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      <Lock className="w-3.5 h-3.5" />
                      DRAFT / BELUM DIRILIS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      <Unlock className="w-3.5 h-3.5" />
                      RESMI DIRILIS (Tampil di Score-Viewer)
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 text-rose-300 border border-slate-700">
                    <Swords className="w-3 h-3 text-rose-400" />
                    <span>Bagan: {categoryQuota === 2 ? "Final Langsung (2 Besar)" : `${categoryQuota} Besar`}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Head-to-head 1v1 match per bantalan. Rilis G-BT dapat dilakukan bertahap per babak untuk mencegah tabrakan jadwal atlet.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenShootoff && (
                  <button
                    type="button"
                    onClick={onOpenShootoff}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white rounded-lg text-xs font-bold shadow-md shadow-orange-500/20 transition-all active:scale-95"
                    title="Input & Kelola Hasil Shoot-Off Babak Aduan (Bagan)"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>🎯 Input Shoot-Off Aduan</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm("Re-Seed Bagan Aduan? Sistem akan membaca peringkat terakhir dari tahap Eliminasi (atau Kualifikasi jika Eliminasi kosong) dan menyusun ulang pairing babak pertama.")) return;
                    try {
                      setLoading(true);
                      const res = await fetchApi(`/admin/gbt/aduan/categories/${selectedCatId}/reseed`, { method: "POST" });
                      if (res.success) {
                        toast.success(res.message || "Bagan aduan berhasil di-reseed!");
                        loadPreview();
                      } else {
                        toast.error(res.message || "Gagal melakukan re-seed");
                      }
                    } catch (err: any) {
                      toast.error(err.message || "Terjadi kesalahan jaringan");
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-300 hover:text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
                  title="Susun ulang bagan aduan babak pertama berdasarkan peringkat Eliminasi terbaru"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>🔄 Re-Seed dari Eliminasi</span>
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
                  title="Simpan pengaturan gelombang dan bantalan aduan sebagai Draft (belum dirilis ke publik)"
                >
                  <Save className={`w-3.5 h-3.5 ${savingDraft ? "animate-spin" : ""}`} />
                  <span>{savingDraft ? "Menyimpan..." : "Simpan Draft"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    let actionType = "gbt_aduan_r16";
                    let title = "🏹 Broadcast Babak 1/8 (16 Besar)";
                    if (activeRoundTab === "r8") {
                      actionType = "gbt_aduan_r8";
                      title = "⚔️ Broadcast Perempat Final (8 Besar)";
                    } else if (activeRoundTab === "r4") {
                      actionType = "gbt_aduan_r4";
                      title = "🥉 Broadcast Semifinal (4 Besar)";
                    } else if (activeRoundTab === "final") {
                      actionType = "gbt_aduan_final";
                      title = "🏆 Broadcast Babak Final & Juara 3";
                    }
                    setBroadcastModal({
                      isOpen: true,
                      categoryId: selectedCatId,
                      categoryName: activeCategory?.name,
                      categorySlug: activeCategory?.slug,
                      stage: "ADUAN",
                      actionType,
                      actionTitle: title,
                    });
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
                  title={`Kirim broadcast panggilan ${activeRound ? activeRound.title : "Babak Aduan"} ke WhatsApp`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Broadcast {activeRound ? activeRound.shortTitle : (categoryQuota === 2 ? "Final Langsung" : `${categoryQuota} Besar`)}</span>
                </button>

                {activeRoundTab === "final" && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm("Sahkan Hasil Final & Kunci Podium? Tindakan ini akan mengesahkan skor pertandingan Final Emas & Perebutan Juara 3 (meski hanya 1 rambahan), menetapkan pemenang, serta mengunci podium Juara 1, 2, 3!")) return;
                        try {
                          const res = await fetchApi(`/admin/gbt/aduan/categories/${selectedCatId}/finalize-final`, {
                            method: "POST",
                            body: JSON.stringify({ finalizerName: "Admin" }),
                          });
                          if (res.success) {
                            toast.success(res.message || "Hasil Final & Podium Berhasil Disahkan!");
                            loadPreview();
                          } else {
                            toast.error(res.message || "Gagal mengesahkan hasil final");
                          }
                        } catch (err: any) {
                          toast.error(err.message || "Terjadi kesalahan jaringan");
                        }
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500/20 hover:bg-amber-500 border border-amber-500/50 text-amber-300 hover:text-slate-950 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95"
                      title="Sahkan hasil final & kunci podium Juara 1, 2, 3 secara instan"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>⚡ Sahkan Hasil Final & Kunci Podium</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm("Rilis Sertifikat Juara 1, 2, & 3? Tindakan ini akan meng-update label juara untuk pemenang di Pusat Cetak Dokumen secara otomatis!")) return;
                        try {
                          const res = await fetchApi(`/admin/gbt/aduan/release-juara/${selectedCatId}`, { method: "POST" });
                          if (res.success) {
                            toast.success(res.message || "Sertifikat Juara Berhasil Dirilis!");
                          } else {
                            toast.error(res.message || "Gagal merilis sertifikat juara");
                          }
                        } catch (err: any) {
                          toast.error(err.message || "Terjadi kesalahan");
                        }
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600/20 hover:bg-purple-600 border border-purple-500/40 text-purple-300 hover:text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
                      title="Otomatis tentukan Juara 1, 2, 3 berdasarkan hasil Aduan Final dan setel label sertifikat"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Release Sertifikat Juara</span>
                    </button>
                  </>
                )}

                {!isCurrentRoundPublished ? (
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={publishing || collisions.hasAthleteCollision || matches.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    title={`Rilis resmi pembagian G-BT ${activeRound ? activeRound.title : "Semua Babak"} ke publik`}
                  >
                    <Unlock className={`w-3.5 h-3.5 ${publishing ? "animate-spin" : ""}`} />
                    <span>{publishing ? "Merilis..." : `Rilis G-BT ${activeRound ? activeRound.shortTitle : "Semua"}`}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleLock}
                    disabled={locking}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-600/20 hover:bg-amber-600 border border-amber-500/40 text-amber-300 hover:text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
                    title={`Kunci kembali pembagian G-BT ${activeRound ? activeRound.title : "Semua Babak"} ke status draft`}
                  >
                    <Lock className={`w-3.5 h-3.5 ${locking ? "animate-spin" : ""}`} />
                    <span>{locking ? "Mengunci..." : `Kunci G-BT ${activeRound ? activeRound.shortTitle : "Semua"}`}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Adjustment Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Gelombang Lapangan {activeRound ? `(${activeRound.title})` : "(Semua Babak)"}
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={gelombang}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 1;
                    handleGelombangChange(val);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Mulai Dari Bantalan {activeRound ? `(${activeRound.title})` : "(Semua Babak)"}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={startBantalan}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 1;
                      handleStartBantalanChange(val);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-rose-500"
                  />
                  <span className="text-[11px] text-slate-400 whitespace-nowrap font-mono">
                    s.d. Bantalan {startBantalan + Math.max(0, currentRoundButtsCount - 1)} (
                    {activeRound
                      ? `${currentRoundButtsCount} Bantalan untuk ${activeRound.title}`
                      : `Kapasitas Maksimal ${maxButtsCapacity} Bantalan (${categoryQuota === 2 ? "Final Langsung" : `${categoryQuota} Besar`})`}
                    )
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
                Terdapat atlet yang bertanding di babak aduan ini yang juga terjadwal di kategori lain pada <strong>Gelombang {gelombang}</strong>. Seorang atlet tidak mungkin menembak di dua bantalan serentak! Sistem menonaktifkan tombol <em>Buka Gembok</em> hingga bentrok ini dipisahkan ke gelombang berbeda.
              </p>
              <div className="mt-2 bg-slate-950/80 border border-red-900/50 rounded-lg p-3 space-y-1.5">
                <div className="text-[11px] font-bold text-red-300 uppercase tracking-wider">
                  Daftar Atlet Bentrok:
                </div>
                {collisions.athleteCollisions?.map((ac: any, idx: number) => (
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
              {collisions.buttCollisions?.map((bc: any, idx: number) => (
                <div key={idx} className="text-[11px] text-amber-300 font-mono">
                  &bull; {bc.overlapRange ? `Rentang bentrok: Bantalan ${bc.overlapRange}${bc.categoryB ? ` (dengan kategori "${bc.categoryB}")` : ""}` : bc.message || bc.reason}
                </div>
              ))}
            </div>
          )}

          {!collisions.hasAthleteCollision && !collisions.hasButtCollision && matches.length > 0 && (
            <div className="bg-emerald-950/20 border border-emerald-800/40 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-emerald-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span><strong>Formasi Aman:</strong> Bebas bentrok atlet ganda dan tumpang tindih bantalan fisik di Gelombang {gelombang}.</span>
              </div>
              <span className="text-[11px] text-emerald-500 font-mono">
                {matches.length} Match &bull; Kapasitas {maxButtsCapacity} Bantalan
              </span>
            </div>
          )}

          {/* Round Switcher Selector Pills */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center gap-2 shadow-sm">
            <div className="flex items-center gap-1.5 px-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-rose-400" />
              <span>Layout Babak:</span>
            </div>

            <button
              type="button"
              onClick={() => handleSelectRoundTab("all")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeRoundTab === "all"
                  ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                  : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              <span>📋 Semua Babak</span>
              <span className="text-[10px] bg-black/30 px-1.5 py-0.5 rounded font-mono">
                {matches.length} Match
              </span>
            </button>

            {rounds.map((r: any) => {
              const isActive = activeRoundTab === r.id;
              let icon = "🏹";
              if (r.id === "r8") icon = "⚔️";
              else if (r.id === "r4") icon = "🥉";
              else if (r.id === "final") icon = "🏆";

              const rG = r.gelombang ?? roundsConfig[r.id]?.gelombang ?? gelombang;
              const rStart = r.startBantalan ?? roundsConfig[r.id]?.startBantalan ?? startBantalan;
              const rEnd = rStart + r.buttsCount - 1;
              const isRoundPub = Boolean((roundsConfig[r.id] as any)?.isPublished);

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRoundTab(r.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                      : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  <span>{icon} {r.title}</span>
                  <span className="text-[10px] bg-black/30 px-1.5 py-0.5 rounded font-mono">
                    G{rG} &bull; {r.buttsCount} Bt ({rStart}-{rEnd})
                  </span>
                  {isRoundPub ? (
                    <span className="text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded font-mono">
                      🟢 Rilis
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.2 rounded font-mono">
                      🟡 Draft
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Minimap Denah Lapangan */}
          <FieldMinimap50
            gelombang={gelombang}
            startBantalan={startBantalan}
            activeButtsCount={currentRoundButtsCount}
            categoryName={
              activeRound
                ? `${activeCategory?.name || "Aduan"} (${activeRound.shortTitle})`
                : `${activeCategory?.name || "Aduan"} (Aduan)`
            }
            categorySlug={activeCategory?.slug || ""}
            totalButts={data?.category?.maxBantalanAduan || activeCategory?.maxBantalanAduan || activeCategory?.maxBantalan || 8}
            buttCollisions={collisions.buttCollisions || []}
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

                      const cfg = c.aduanRoundsConfig || {};
                      const qAduan = [2, 4, 8, 32].includes(Number(c.quotaAduan)) ? Number(c.quotaAduan) : 16;
                      const rounds = qAduan === 2
                        ? [{ id: "final", title: "Final Emas", count: 1 }]
                        : qAduan === 4
                        ? [{ id: "r4", title: "Semifinal", count: 2 }, { id: "final", title: "Final", count: 2 }]
                        : qAduan === 8
                        ? [{ id: "r8", title: "8 Besar", count: 4 }, { id: "r4", title: "Semifinal", count: 2 }, { id: "final", title: "Final", count: 2 }]
                        : qAduan === 32
                        ? [
                            { id: "r32", title: "32 Besar", count: 16 },
                            { id: "r16", title: "16 Besar", count: 8 },
                            { id: "r8", title: "8 Besar", count: 4 },
                            { id: "r4", title: "Semifinal", count: 2 },
                            { id: "final", title: "Final", count: 2 },
                          ]
                        : [
                            { id: "r16", title: "16 Besar", count: 8 },
                            { id: "r8", title: "8 Besar", count: 4 },
                            { id: "r4", title: "Semifinal", count: 2 },
                            { id: "final", title: "Final", count: 2 },
                          ];

                      for (const r of rounds) {
                        const rG = cfg[r.id]?.gelombang ?? (c.gelombangAduan || 1);
                        const rSb = cfg[r.id]?.startBantalan ?? (c.startBantalanAduan || 1);
                        if (rG === gelombang) {
                          list.push({
                            name: `${c.name} (${r.title})`,
                            slug: c.slug,
                            startBantalan: rSb,
                            endBantalan: rSb + r.count - 1,
                            color: c.slug?.includes("pi") || c.name?.toLowerCase().includes("putri")
                              ? "bg-pink-600 text-white border-pink-700"
                              : "bg-sky-600 text-white border-sky-700",
                          });
                        }
                      }

                      return list;
                    })
            }
          />

          {/* Daftar Peserta Lolos Aduan */}
          {((data?.sourceParticipants && data.sourceParticipants.length > 0) || (rounds[0]?.matches && rounds[0]?.matches.length > 0)) && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/40">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-rose-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>Daftar Peserta Lolos Aduan</span>
                      <span className="text-[11px] font-normal text-slate-400">
                        (2 Face Target per Bantalan &bull; 1v1 Head-to-Head)
                      </span>
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">
                    Total Kuota Aduan: <strong className="text-rose-300 font-mono">{
                      (data?.sourceParticipants && data.sourceParticipants.length > 0)
                        ? data.sourceParticipants.length
                        : rounds[0]?.matches?.reduce((acc: number, m: any) => acc + (m.participantA ? 1 : 0) + (m.participantB ? 1 : 0), 0) || 0
                    } Atlet</strong>
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Seed / Rank</th>
                      <th className="py-3 px-4 font-semibold">Alokasi Bantalan</th>
                      <th className="py-3 px-4 font-semibold">Face Target</th>
                      <th className="py-3 px-4 font-semibold">Nama Atlet</th>
                      <th className="py-3 px-4 font-semibold">Kontingen / Klub</th>
                      <th className="py-3 px-4 font-semibold text-right">Skor Eliminasi</th>
                      <th className="py-3 px-4 font-semibold text-center">Nilai SO</th>
                      <th className="py-3 px-4 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-200 font-medium">
                    {(() => {
                      const participantsList = (data?.sourceParticipants && data.sourceParticipants.length > 0)
                        ? data.sourceParticipants
                        : rounds[0]?.matches?.flatMap((m: any) => [
                            m.participantA ? { ...m.participantA, seed: m.seedA, gelombang: m.gelombang, bantalan: m.bantalan, target: m.targetFaceA } : null,
                            m.participantB ? { ...m.participantB, seed: m.seedB, gelombang: m.gelombang, bantalan: m.bantalan, target: m.targetFaceB } : null
                          ]).filter(Boolean) || [];

                      return participantsList
                        .sort((a: any, b: any) => (a.seed || 999) - (b.seed || 999))
                        .map((slot: any, idx: number) => {
                          const isTargetA = slot.target === "A";
                          const targetLabel = slot.bantalan && slot.bantalan !== "-" && slot.target && slot.target !== "-"
                            ? `${slot.gelombang || gelombang}-${slot.bantalan}${slot.target}`
                            : "-";

                          return (
                            <tr
                              key={slot.id || idx}
                              className={`hover:bg-slate-800/40 transition-colors ${
                                idx % 2 === 0 ? "bg-slate-900/30" : "bg-slate-900/70"
                              }`}
                            >
                              <td className="py-2.5 px-4">
                                <div className="inline-flex items-center justify-center min-w-[28px] px-1.5 h-6 bg-rose-950/60 border border-rose-800/50 rounded font-mono font-bold text-[11px] text-rose-300">
                                  #{slot.seed || idx + 1}
                                </div>
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-400 text-[10px] uppercase font-mono">G{slot.gelombang || gelombang}</span>
                                  <span className="text-slate-600">&bull;</span>
                                  <span className="font-bold text-amber-300 font-mono bg-amber-950/40 border border-amber-800/50 px-2 py-0.5 rounded text-[11px]">
                                    Bantalan {slot.bantalan || "-"}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                                    isTargetA
                                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                      : "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                                  }`}
                                >
                                  Target {slot.target || "-"} {targetLabel !== "-" ? `(${targetLabel})` : ""}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-bold text-white max-w-[200px] truncate">{slot.name || "-"}</td>
                              <td className="py-2.5 px-4 text-slate-300 max-w-[150px] truncate">{slot.kontingen || "-"}</td>
                              <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-400">
                                {slot.score || "-"}
                              </td>
                              <td className="py-2.5 px-4 text-center font-mono">
                                {slot.soScore && slot.soScore !== "-" ? (
                                  <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[11px] font-bold">
                                    🎯 {slot.soScore}
                                  </span>
                                ) : (
                                  <span className="text-slate-600">-</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  Lolos Aduan
                                </span>
                              </td>
                            </tr>
                          );
                        });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Matches List (Bagan Seeding 1v1) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <Swords className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-bold text-white">
                  {activeRound ? activeRound.title : `Bagan Aduan ${categoryQuota === 2 ? "Final Langsung (2 Besar)" : `${categoryQuota} Besar`} (Seluruh Babak)`}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 font-mono">
                  {activeRound ? `${activeRound.matchesCount} Match • ${activeRound.buttsCount} Bantalan` : `${matches.length} Match • Kapasitas ${maxButtsCapacity} Bantalan`}
                </span>
                {activeRound && (
                  <button
                    type="button"
                    onClick={() => {
                      let actionType = "gbt_aduan_r16";
                      let title = `🏹 Broadcast Panggilan ${activeRound.title}`;
                      if (activeRound.id === "r8") {
                        actionType = "gbt_aduan_r8";
                        title = `⚔️ Broadcast Panggilan ${activeRound.title}`;
                      } else if (activeRound.id === "r4") {
                        actionType = "gbt_aduan_r4";
                        title = `🥉 Broadcast Panggilan ${activeRound.title}`;
                      } else if (activeRound.id === "final") {
                        actionType = "gbt_aduan_final";
                        title = `🏆 Broadcast Panggilan ${activeRound.title}`;
                      }
                      setBroadcastModal({
                        isOpen: true,
                        categoryId: selectedCatId,
                        categoryName: activeCategory?.name,
                        categorySlug: activeCategory?.slug,
                        stage: "ADUAN",
                        actionType,
                        actionTitle: title,
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 text-xs font-semibold rounded-lg transition-all shadow-sm"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Broadcast {activeRound.shortTitle}</span>
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                Memuat bagan aduan...
              </div>
            ) : matches.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                Belum ada data bagan aduan.
              </div>
            ) : activeRoundTab === "all" ? (
              // Display grouped by rounds
              <div className="divide-y divide-slate-800/80">
                {rounds.map((r: any) => (
                  <div key={r.id} className="p-0">
                    <div className="px-5 py-3 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white">
                          {r.title}
                        </span>
                        <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded font-mono">
                          {r.matchesCount} Match &bull; {r.buttsCount} Bantalan (Bt {r.startBantalan}-{r.endBantalan})
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] text-slate-400 font-mono">
                          Gelombang {r.gelombang}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            let actionType = "gbt_aduan_r16";
                            let title = `🏹 Broadcast Panggilan ${r.title}`;
                            if (r.id === "r8") {
                              actionType = "gbt_aduan_r8";
                              title = `⚔️ Broadcast Panggilan ${r.title}`;
                            } else if (r.id === "r4") {
                              actionType = "gbt_aduan_r4";
                              title = `🥉 Broadcast Panggilan ${r.title}`;
                            } else if (r.id === "final") {
                              actionType = "gbt_aduan_final";
                              title = `🏆 Broadcast Panggilan ${r.title}`;
                            }
                            setBroadcastModal({
                              isOpen: true,
                              categoryId: selectedCatId,
                              categoryName: activeCategory?.name,
                              categorySlug: activeCategory?.slug,
                              stage: "ADUAN",
                              actionType,
                              actionTitle: title,
                            });
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 text-[11px] font-semibold rounded-md transition-all shadow-sm"
                          title={`Broadcast ${r.title} ke WhatsApp`}
                        >
                          <MessageSquare className="w-3 h-3 text-emerald-400" />
                          <span>Broadcast {r.shortTitle}</span>
                        </button>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-800/50">
                      {r.matches.map((m: any) => renderMatchCard(m))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // Display filtered round
              <div className="divide-y divide-slate-800/70">
                {activeRound?.matches?.map((m: any) => renderMatchCard(m))}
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

