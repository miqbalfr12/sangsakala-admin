"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import {
  Settings,
  RefreshCw,
  LogOut,
  ShieldAlert,
  Server,
  Database,
  Layers,
  CheckCircle,
  Lock,
  Unlock,
  Target,
  Swords,
  Trophy,
  Zap,
  RotateCcw,
  Wrench,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Clock,
  KeyRound,
  MessageSquare,
  Send,
  Trash2,
  CreditCard,
  Save,
  IdCard,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";
import BroadcastConfirmModal from "@/components/BroadcastConfirmModal";
import CertificateSettingsCard from "@/components/CertificateSettingsCard";
import ViewerHeaderSettingsCard from "@/components/ViewerHeaderSettingsCard";
import EventWebSettingsCard from "@/components/EventWebSettingsCard";

interface StageCategory {
  id: string;
  slug: string;
  name: string;
  showKualifikasi: boolean;
  showEliminasi: boolean;
  showAduan: boolean;
  quotaKualifikasi: number | null;
  quotaEliminasi: number | null;
  quotaAduan: number | null;
}

interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  estimatedEndTime: string;
  bypassKey: string;
  updatedAt?: string;
}

export default function SettingsPage() {
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  // Event Switcher State
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [activeEventSlug, setActiveEventSlug] = useState<string>("");
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [switchingEvent, setSwitchingEvent] = useState(false);
  const [eventConfigForm, setEventConfigForm] = useState({
    status: "published",
    isLocked: false,
    lockMessage: "",
    lockBypassKey: "",
    ktaRequirement: "NOT_REQUIRED",
    paymentMethod: "MANUAL",
    evaluationTagLabel: "",
  });
  const [savingEventConfig, setSavingEventConfig] = useState(false);

  // Stage Controller State
  const [stages, setStages] = useState<StageCategory[]>([]);
  const [loadingStages, setLoadingStages] = useState(true);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [batchingAction, setBatchingAction] = useState<string | null>(null);

  // Maintenance State
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({
    enabled: false,
    message: "Kami sedang melakukan optimalisasi sistem dan persiapan data untuk Indonesia Horsebow Competition 2026 agar performa maksimal.",
    estimatedEndTime: "03:00 WIB",
    bypassKey: "ihc2026-vip",
  });
  const [loadingMaintenance, setLoadingMaintenance] = useState(true);
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const [copiedBypass, setCopiedBypass] = useState(false);

  // WhatsApp Broadcast Config State
  const [broadcastConfig, setBroadcastConfig] = useState({
    whatsappBroadcastTarget: "120363427406135898@g.us",
    whatsappScoreViewerBaseUrl: "https://indonesia-horsebow-competition-2026.sangsakala.com",
  });
  const [loadingBroadcastConfig, setLoadingBroadcastConfig] = useState(true);
  const [savingBroadcastConfig, setSavingBroadcastConfig] = useState(false);

  // Modal Broadcast & Menu Dropdown State
  const [broadcastModal, setBroadcastModal] = useState<{
    isOpen: boolean;
    categoryId?: string;
    categoryName?: string;
    categorySlug?: string;
    stage?: "KUALIFIKASI" | "ELIMINASI" | "ADUAN";
    actionType: string;
    actionTitle?: string;
  } | null>(null);
  const [activeMenuKey, setActiveMenuKey] = useState<string | null>(null);

  // Reset Aduan Modal State
  const [resetAduanModal, setResetAduanModal] = useState(false);
  const [selectedResetCat, setSelectedResetCat] = useState<string>("all");
  const [resettingAduan, setResettingAduan] = useState(false);
  const [confirmResetText, setConfirmResetText] = useState("");

  const handleResetAduanSubmit = async () => {
    if (confirmResetText.trim().toUpperCase() !== "RESET") {
      toast.error("Ketik 'RESET' untuk mengonfirmasi pembersihan match aduan");
      return;
    }

    setResettingAduan(true);
    const toastId = toast.loading("Sedang membersihkan match aduan...");
    try {
      const isAll = selectedResetCat === "all";
      const res = await fetchApi("/admin/settings/reset-aduan", {
        method: "POST",
        body: JSON.stringify({
          categoryId: isAll ? undefined : selectedResetCat,
          resetAll: isAll,
        }),
      });

      if (res.success) {
        toast.success(res.message, { id: toastId, duration: 5000 });
        setResetAduanModal(false);
        setConfirmResetText("");
        await loadStages();
      } else {
        toast.error(res.message || "Gagal membersihkan match aduan", { id: toastId });
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan", { id: toastId });
    } finally {
      setResettingAduan(false);
    }
  };

  const loadBroadcastConfig = async () => {
    setLoadingBroadcastConfig(true);
    try {
      const res = await fetchApi("/admin/broadcast/config");
      if (res.success && res.config) {
        setBroadcastConfig({
          whatsappBroadcastTarget: res.config.whatsappBroadcastTarget || "120363427406135898@g.us",
          whatsappScoreViewerBaseUrl: res.config.whatsappScoreViewerBaseUrl || "https://indonesia-horsebow-competition-2026.sangsakala.com",
        });
      }
    } catch (err: any) {
      console.error("Gagal memuat broadcast config", err);
    } finally {
      setLoadingBroadcastConfig(false);
    }
  };

  const handleSaveBroadcastConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBroadcastConfig(true);
    try {
      const res = await fetchApi("/admin/broadcast/config", {
        method: "PATCH",
        body: JSON.stringify(broadcastConfig),
      });
      if (res.success) {
        toast.success(res.message || "Konfigurasi WhatsApp berhasil disimpan!");
        if (res.config) {
          setBroadcastConfig(res.config);
        }
      } else {
        toast.error(res.message || "Gagal menyimpan konfigurasi WhatsApp");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSavingBroadcastConfig(false);
    }
  };

  const loadMaintenance = async () => {
    setLoadingMaintenance(true);
    try {
      const res = await fetchApi("/admin/maintenance");
      if (res.success && res.maintenance) {
        setMaintenance(res.maintenance);
      }
    } catch (err: any) {
      console.error("Gagal memuat status maintenance", err);
    } finally {
      setLoadingMaintenance(false);
    }
  };

  const loadStages = async () => {
    setLoadingStages(true);
    try {
      const res = await fetchApi("/admin/stages");
      if (res.success && res.categories) {
        setStages(sortCategoriesCanonical(res.categories));
      }
    } catch (err: any) {
      toast.error("Gagal memuat tahapan kategori");
    } finally {
      setLoadingStages(false);
    }
  };

  const loadEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await fetchApi("/admin/events");
      if (res.success && res.events) {
        setEventsList(res.events);
        setActiveEventSlug(res.activeEventSlug || "indonesia-horsebow-competition-2026");
      }
    } catch {
      toast.error("Gagal memuat daftar event");
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleSwitchEvent = async (newSlug: string) => {
    if (!newSlug || newSlug === activeEventSlug) return;
    const target = eventsList.find((e) => e.slug === newSlug);
    const eventName = target ? target.name : newSlug;

    if (!confirm(`Apakah Anda yakin ingin mengganti Event Aktif menjadi:\n\n"${eventName}"?\n\nSemua data antrean, klasemen, dan kategori di admin akan langsung beralih ke event ini.`)) {
      return;
    }

    setSwitchingEvent(true);
    const toastId = toast.loading("Beralih event...");
    try {
      const res = await fetchApi("/admin/active-event", {
        method: "PATCH",
        body: JSON.stringify({ slug: newSlug }),
      });

      if (res.success) {
        setActiveEventSlug(newSlug);
        toast.success(res.message || "Event aktif berhasil diperbarui!", { id: toastId, duration: 4000 });
        // Reload stages and categories immediately
        await loadStages();
      } else {
        toast.error(res.message || "Gagal mengubah event aktif", { id: toastId });
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan", { id: toastId });
    } finally {
      setSwitchingEvent(false);
    }
  };

  useEffect(() => {
    loadEvents();
    loadStages();
    loadMaintenance();
    loadBroadcastConfig();
  }, []);

  useEffect(() => {
    const current = eventsList.find((e) => e.slug === activeEventSlug);
    if (current) {
      const lock = current.config?.lock || {};
      setEventConfigForm({
        status: current.status || "published",
        isLocked: current.status === "draft" || Boolean(lock.isLocked),
        lockMessage: lock.message || "",
        lockBypassKey: lock.bypassKey || `${current.slug}-preview`,
        ktaRequirement: current.ktaRequirement || "NOT_REQUIRED",
        paymentMethod: current.paymentMethod || "MANUAL",
        evaluationTagLabel: current.evaluationTagLabel || "",
      });
    }
  }, [eventsList, activeEventSlug]);

  const handleSaveEventConfig = async () => {
    const current = eventsList.find((e) => e.slug === activeEventSlug);
    if (!current) return;
    setSavingEventConfig(true);
    const toastId = toast.loading("Menyimpan konfigurasi event & status lock...");
    try {
      const payload = {
        status: eventConfigForm.isLocked ? "draft" : eventConfigForm.status,
        ktaRequirement: eventConfigForm.ktaRequirement,
        paymentMethod: eventConfigForm.paymentMethod,
        evaluationTagLabel: eventConfigForm.evaluationTagLabel,
        lock: {
          isLocked: eventConfigForm.isLocked,
          message: eventConfigForm.lockMessage,
          bypassKey: eventConfigForm.lockBypassKey,
        },
      };

      const res = await fetchApi(`/admin/events/${current.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (res.success) {
        toast.success(res.message || "Konfigurasi event berhasil disimpan!", { id: toastId });
        await loadEvents();
      } else {
        toast.error(res.message || "Gagal menyimpan konfigurasi", { id: toastId });
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan", { id: toastId });
    } finally {
      setSavingEventConfig(false);
    }
  };

  const handleToggleStage = async (
    catId: string,
    field: "showKualifikasi" | "showEliminasi" | "showAduan",
    currentVal: boolean
  ) => {
    const key = `${catId}-${field}`;
    setTogglingKey(key);

    const newVal = !currentVal;

    // Optimistic UI update
    setStages((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, [field]: newVal } : c))
    );

    try {
      const res = await fetchApi(`/admin/stages/${catId}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: newVal }),
      });

      if (res.success) {
        const fieldName =
          field === "showKualifikasi"
            ? "Kualifikasi"
            : field === "showEliminasi"
            ? "Eliminasi"
            : "Aduan";
        toast.success(
          `${fieldName} ${newVal ? "dibuka 🔓" : "dikunci 🔒"} untuk ${res.category.name}`
        );
      } else {
        // Rollback
        setStages((prev) =>
          prev.map((c) => (c.id === catId ? { ...c, [field]: currentVal } : c))
        );
        toast.error(res.message || "Gagal mengubah status tahapan");
      }
    } catch (err: any) {
      // Rollback
      setStages((prev) =>
        prev.map((c) => (c.id === catId ? { ...c, [field]: currentVal } : c))
      );
      toast.error("Terjadi kesalahan koneksi");
    } finally {
      setTogglingKey(null);
    }
  };

  const handleBatchAction = async (action: string, label: string) => {
    if (!confirm(`Apakah Anda yakin ingin menjalankan: "${label}"?`)) return;

    setBatchingAction(action);
    try {
      const res = await fetchApi("/admin/stages/batch", {
        method: "POST",
        body: JSON.stringify({ action }),
      });

      if (res.success) {
        toast.success(res.message);
        await loadStages();
      } else {
        toast.error(res.message || "Gagal menjalankan tindakan massal");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setBatchingAction(null);
    }
  };

  const handleForceLogoutAll = async () => {
    if (
      !confirm(
        "PERINGATAN: Seluruh sesi panitia (Runner, Data-Entry, Absen, Validasi) akan dipaksa logout dari sistem. Lanjutkan?"
      )
    ) {
      return;
    }

    setLoggingOutAll(true);
    try {
      const res = await fetchApi("/auth/force-logout-all", { method: "POST" });
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message || "Gagal melakukan force logout");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan");
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleToggleMaintenance = async () => {
    const nextState = !maintenance.enabled;
    const confirmMsg = nextState
      ? "PERINGATAN: Mengaktifkan Mode Maintenance akan mengunci akses publik di website sangsakala.com!\n\nHanya Admin yang login dan pemegang link bypass yang bisa mengakses. Aktifkan sekarang?"
      : "Nonaktifkan Mode Maintenance dan buka kembali akses publik ke website sangsakala.com?";

    if (!confirm(confirmMsg)) return;

    setSavingMaintenance(true);
    try {
      const res = await fetchApi("/admin/maintenance", {
        method: "PATCH",
        body: JSON.stringify({ ...maintenance, enabled: nextState }),
      });
      if (res.success) {
        setMaintenance(res.maintenance);
        toast.success(res.message);
      } else {
        toast.error(res.message || "Gagal mengubah mode maintenance");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleSaveMaintenanceForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMaintenance(true);
    try {
      const res = await fetchApi("/admin/maintenance", {
        method: "PATCH",
        body: JSON.stringify(maintenance),
      });
      if (res.success) {
        setMaintenance(res.maintenance);
        toast.success("Pengaturan Mode Maintenance berhasil disimpan!");
      } else {
        toast.error(res.message || "Gagal menyimpan pengaturan");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleCopyBypassLink = () => {
    const origin =
      typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
        ? "https://sangsakala.com"
        : "http://localhost:3000";
    const url = `${origin}?bypass=${maintenance.bypassKey}`;
    navigator.clipboard.writeText(url);
    setCopiedBypass(true);
    toast.success("Link Bypass VIP berhasil disalin!");
    setTimeout(() => setCopiedBypass(false), 2500);
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Pengaturan Sistem IT
        </h1>
        <p className="text-sm text-slate-400">
          Kontrol event aktif turnamen, visibilitas tab turnamen, sinkronisasi master data, dan mode maintenance
        </p>
      </div>

      {/* ========================================== */}
      {/* 0. ACTIVE TOURNAMENT / EVENT SELECTOR */}
      {/* ========================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-400 flex items-center justify-center font-bold text-xl">
              🎯
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Event Turnamen Aktif (Database)</h2>
                <span className="text-[10px] bg-red-500/10 border border-red-500/20 text-red-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Multi-Event
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Pilih event yang sedang dikelola. Pilihan tersimpan di database dan berlaku untuk seluruh sesi login panitia.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={activeEventSlug}
              onChange={(e) => handleSwitchEvent(e.target.value)}
              disabled={loadingEvents || switchingEvent}
              className="bg-slate-950 border border-slate-700 hover:border-red-500 text-white text-sm font-semibold rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-500 cursor-pointer disabled:opacity-50"
            >
              {eventsList.map((ev) => (
                <option key={ev.id} value={ev.slug}>
                  {ev.name} ({ev.slug})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Info Detail Event Aktif */}
        {(() => {
          const currentEv = eventsList.find((e) => e.slug === activeEventSlug);
          if (!currentEv) return null;
          return (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                  Nama Event
                </span>
                <p className="text-white font-semibold mt-0.5">{currentEv.name}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                  Lokasi / Venue
                </span>
                <p className="text-slate-300 font-medium mt-0.5">{currentEv.venue || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                  Status Database
                </span>
                <div className="flex items-center gap-1.5 mt-0.5 text-emerald-400 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>{currentEv.status.toUpperCase()} (Tersambung)</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Konfigurasi KTA & Pembayaran Event */}
        {(() => {
          const currentEv = eventsList.find((e) => e.slug === activeEventSlug);
          if (!currentEv) return null;
          return (
            <div className="mt-4 pt-4 border-t border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>Pengaturan KTA & Gateway Pembayaran Event</span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveEventConfig}
                  disabled={savingEventConfig}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-md transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingEventConfig ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>

              {/* Kontrol Kunci & Proteksi Draft Event */}
              <div className="bg-slate-950/70 border border-amber-500/30 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    {eventConfigForm.isLocked ? (
                      <Lock className="w-4 h-4 text-amber-400 animate-pulse" />
                    ) : (
                      <Unlock className="w-4 h-4 text-emerald-400" />
                    )}
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Status Akses Publik: {eventConfigForm.isLocked ? (
                        <span className="text-amber-400">TERKUNCI (MODE DRAFT)</span>
                      ) : (
                        <span className="text-emerald-400">TERBUKA (PUBLISHED)</span>
                      )}
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={eventConfigForm.isLocked}
                      onChange={(e) =>
                        setEventConfigForm((prev) => ({
                          ...prev,
                          isLocked: e.target.checked,
                          status: e.target.checked ? "draft" : "published",
                        }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
                    <span className="ml-2 text-xs font-semibold text-slate-300">
                      {eventConfigForm.isLocked ? "Kunci Event (Draft)" : "Buka Publik"}
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Bypass Access Token (Via Parameter URL ?bypass=TOKEN)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={eventConfigForm.lockBypassKey}
                        onChange={(e) =>
                          setEventConfigForm((prev) => ({ ...prev, lockBypassKey: e.target.value }))
                        }
                        placeholder="Contoh: formasprov2026-preview"
                        className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-amber-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const url = `https://${currentEv.slug}.sangsakala.com/?bypass=${eventConfigForm.lockBypassKey}`;
                          navigator.clipboard.writeText(url);
                          toast.success("Tautan bypass berhasil disalin ke clipboard!");
                        }}
                        className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-mono shrink-0"
                        title="Salin Tautan Bypass Preview"
                      >
                        Salin URL
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 font-mono">
                      https://{currentEv.slug}.sangsakala.com/?bypass={eventConfigForm.lockBypassKey}
                    </p>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Keterangan Layar Kunci (Ditampilkan saat diakses publik)
                    </label>
                    <textarea
                      rows={2}
                      value={eventConfigForm.lockMessage}
                      onChange={(e) =>
                        setEventConfigForm((prev) => ({ ...prev, lockMessage: e.target.value }))
                      }
                      placeholder="Pesan keterangan ketika pengunjung membuka event..."
                      className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 resize-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* KTA Requirement */}
                <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Kebijakan KTA Peserta
                  </label>
                  <select
                    value={eventConfigForm.ktaRequirement}
                    onChange={(e) =>
                      setEventConfigForm((prev) => ({ ...prev, ktaRequirement: e.target.value }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="NOT_REQUIRED">Tidak Perlu KTA (Bebas Umum)</option>
                    <option value="REQUIRED">Wajib KTA Aktif (Khusus Anggota)</option>
                    <option value="HYBRID">Hybrid (Terbuka + Tagging Evaluasi)</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {eventConfigForm.ktaRequirement === "NOT_REQUIRED" && "Peserta tidak divalidasi status KTA-nya."}
                    {eventConfigForm.ktaRequirement === "REQUIRED" && "Hanya pemegang KTA valid yang bisa mendaftar."}
                    {eventConfigForm.ktaRequirement === "HYBRID" && "Semua boleh daftar. Pemegang KTA aktif otomatis ditandai seleksi."}
                  </p>
                </div>

                {/* Payment Method */}
                <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Metode Pembayaran
                  </label>
                  <select
                    value={eventConfigForm.paymentMethod}
                    onChange={(e) =>
                      setEventConfigForm((prev) => ({ ...prev, paymentMethod: e.target.value }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="PAYMENT_GATEWAY">DOKU Gateway (QRIS / VA / E-Wallet)</option>
                    <option value="HYBRID">Hybrid (DOKU Gateway & Transfer Manual)</option>
                    <option value="MANUAL">Manual Transfer (Upload Bukti Bayar)</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {eventConfigForm.paymentMethod === "PAYMENT_GATEWAY" && "Peserta membayar via popup DOKU Checkout."}
                    {eventConfigForm.paymentMethod === "HYBRID" && "Peserta dapat memilih bayar via DOKU atau transfer rekening."}
                    {eventConfigForm.paymentMethod === "MANUAL" && "Verifikasi manual oleh panitia dengan cek mutasi bank."}
                  </p>
                </div>

                {/* Evaluation Tag Label */}
                <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Label Tagging Evaluasi (Jika Hybrid)
                  </label>
                  <input
                    type="text"
                    value={eventConfigForm.evaluationTagLabel}
                    onChange={(e) =>
                      setEventConfigForm((prev) => ({ ...prev, evaluationTagLabel: e.target.value }))
                    }
                    placeholder="Contoh: SELEKCAB"
                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-2 focus:ring-1 focus:ring-emerald-500 placeholder-slate-600"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Tag yang disematkan ke peserta ber-KTA aktif saat mendaftar event ini.
                  </p>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Konfigurasi Publikasi Website (Deskripsi, Deadline, Manual Transfer, THB, WAG, Kontak) */}
        {(() => {
          const currentEv = eventsList.find((e) => e.slug === activeEventSlug);
          if (!currentEv) return null;
          return (
            <div className="mt-4 pt-4 border-t border-slate-800">
              <EventWebSettingsCard
                activeEventSlug={activeEventSlug}
                eventId={currentEv.id}
                eventName={currentEv.name}
              />
            </div>
          );
        })()}
      </div>

      {/* ========================================== */}
      {/* CERTIFICATE & SIGNERS CONFIGURATION        */}
      {/* ========================================== */}
      <CertificateSettingsCard
        activeEventSlug={activeEventSlug}
        eventName={eventsList.find((e) => e.slug === activeEventSlug)?.name || activeEventSlug}
      />

      {/* ========================================== */}
      {/* MAINTENANCE MODE CONTROLLER */}
      {/* ========================================== */}
      <div
        className={`border rounded-2xl p-6 space-y-6 shadow-xl transition-all duration-300 ${
          maintenance.enabled
            ? "bg-gradient-to-b from-amber-950/30 via-slate-900 to-slate-900 border-amber-500/50 shadow-amber-500/10"
            : "bg-slate-900 border-slate-800"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                maintenance.enabled
                  ? "bg-amber-500/20 text-amber-400 ring-2 ring-amber-500/30 animate-pulse"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-bold text-white text-base">
                  Mode Maintenance (Under Construction)
                </h2>
                {loadingMaintenance ? (
                  <span className="text-xs text-slate-500">Memuat...</span>
                ) : maintenance.enabled ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                    AKTIF (DIKUNCI)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle className="w-3 h-3" />
                    NORMAL (PUBLIK)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Kunci tampilan utama sangsakala.com dengan modal pengerjaan sistem. Admin login dan link rahasia otomatis tembus.
              </p>
            </div>
          </div>

          {/* Quick Toggle Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleMaintenance}
              disabled={loadingMaintenance || savingMaintenance}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all shadow-md active:scale-98 ${
                maintenance.enabled
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/30"
                  : "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-900/30"
              }`}
            >
              {savingMaintenance ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : maintenance.enabled ? (
                <Unlock className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>
                {maintenance.enabled
                  ? "Buka Akses Publik (Matikan Maintenance)"
                  : "Kunci Website (Nyalakan Maintenance)"}
              </span>
            </button>
          </div>
        </div>

        {/* Form Detail & Bypass Settings */}
        <form onSubmit={handleSaveMaintenanceForm} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Perkiraan Waktu Selesai */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Perkiraan Selesai (Tampil di Modal Pengunjung)
              </label>
              <input
                type="text"
                value={maintenance.estimatedEndTime}
                onChange={(e) =>
                  setMaintenance({ ...maintenance, estimatedEndTime: e.target.value })
                }
                placeholder="Contoh: 03:00 WIB atau Pukul 06:00 WIB"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
              />
            </div>

            {/* Secret Bypass Key */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                Kunci Rahasia VIP Bypass (URL Param)
              </label>
              <input
                type="text"
                value={maintenance.bypassKey}
                onChange={(e) =>
                  setMaintenance({ ...maintenance, bypassKey: e.target.value })
                }
                placeholder="Contoh: ihc2026-vip"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
              />
            </div>
          </div>

          {/* Pesan Modal */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Pesan Pemberitahuan untuk Pengunjung:
            </label>
            <textarea
              rows={2}
              value={maintenance.message}
              onChange={(e) =>
                setMaintenance({ ...maintenance, message: e.target.value })
              }
              placeholder="Pesan yang akan terbaca oleh pengunjung ketika modal muncul..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors resize-none"
            />
          </div>

          {/* Bypass Link Box & Save Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
            <div className="flex items-center gap-2 overflow-hidden text-xs">
              <span className="text-slate-500 font-semibold shrink-0">Link Akses VIP:</span>
              <code className="text-amber-300 font-mono truncate select-all bg-slate-900 px-2 py-1 rounded border border-slate-800">
                {typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
                  ? "https://sangsakala.com"
                  : "http://localhost:3000"}
                ?bypass={maintenance.bypassKey}
              </code>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyBypassLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition-all border border-slate-700 active:scale-95"
              >
                {copiedBypass ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Salin Link</span>
                  </>
                )}
              </button>

              <button
                type="submit"
                disabled={savingMaintenance}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-all active:scale-95 disabled:opacity-50"
              >
                {savingMaintenance ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle className="w-3.5 h-3.5" />
                )}
                <span>Simpan Teks & Jadwal</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ========================================== */}
      {/* WHATSAPP BROADCAST GLOBAL CONFIGURATION */}
      {/* ========================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">
                Konfigurasi WhatsApp Target Broadcast Event
              </h2>
              <p className="text-xs text-slate-400">
                Tentukan nomor WhatsApp atau ID Grup resmi untuk menerima notifikasi otomatis tahapan pertandingan & G-BT.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveBroadcastConfig} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <span>🎯 ID Grup / Nomor WhatsApp Tujuan Broadcast</span>
                <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
                  Global
                </span>
              </label>
              <input
                type="text"
                value={broadcastConfig.whatsappBroadcastTarget}
                onChange={(e) =>
                  setBroadcastConfig({
                    ...broadcastConfig,
                    whatsappBroadcastTarget: e.target.value,
                  })
                }
                placeholder="Contoh: 120363427406135898@g.us atau 08123456789"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-500">
                Gunakan ID grup berakhiran <code>@g.us</code> untuk broadcast grup (contoh: <code>120363427406135898@g.us</code>)
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                🔗 Base URL Score Viewer
              </label>
              <input
                type="text"
                value={broadcastConfig.whatsappScoreViewerBaseUrl}
                onChange={(e) =>
                  setBroadcastConfig({
                    ...broadcastConfig,
                    whatsappScoreViewerBaseUrl: e.target.value,
                  })
                }
                placeholder="https://indonesia-horsebow-competition-2026.sangsakala.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-500">
                Tautan penonton yang otomatis disematkan di akhir setiap broadcast (Lokal: <code>http://localhost:3000</code>).
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingBroadcastConfig}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {savingBroadcastConfig ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle className="w-3.5 h-3.5" />
              )}
              <span>Simpan Konfigurasi WhatsApp</span>
            </button>
          </div>
        </form>
      </div>

      {/* ========================================== */}
      {/* STAGE & TAB VISIBILITY CONTROLLER */}
      {/* ========================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">
                Kontrol Visibilitas Tahapan Pertandingan (Stage Lock)
              </h2>
              <p className="text-xs text-slate-400">
                Atur gembok & buka (Lock/Unlock) tab Kualifikasi, Eliminasi, dan Aduan di layar penonton (Score Viewer) secara real-time.
              </p>
            </div>
          </div>

          <button
            onClick={loadStages}
            disabled={loadingStages}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-all self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStages ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {/* Quick Batch Actions */}
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="text-xs text-slate-400 font-semibold flex items-center mr-2">
            Aksi Cepat Massal:
          </span>
          <button
            onClick={() => handleBatchAction("open_all_kualifikasi", "Buka Semua Kualifikasi")}
            disabled={!!batchingAction}
            className="px-3 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800/80 text-emerald-300 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all"
          >
            <Target className="w-3.5 h-3.5 text-emerald-400" />
            <span>Buka Semua Kualifikasi</span>
          </button>
          <button
            onClick={() => handleBatchAction("open_all_eliminasi", "Buka Semua Eliminasi")}
            disabled={!!batchingAction}
            className="px-3 py-1.5 bg-amber-950/80 hover:bg-amber-900 border border-amber-800/80 text-amber-300 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all"
          >
            <Swords className="w-3.5 h-3.5 text-amber-400" />
            <span>Buka Semua Eliminasi</span>
          </button>
          <button
            onClick={() => handleBatchAction("open_all_aduan", "Buka Semua Aduan (Bagan)")}
            disabled={!!batchingAction}
            className="px-3 py-1.5 bg-blue-950/80 hover:bg-blue-900 border border-blue-800/80 text-blue-300 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all"
          >
            <Trophy className="w-3.5 h-3.5 text-blue-400" />
            <span>Buka Semua Aduan</span>
          </button>
          <button
            onClick={() => handleBatchAction("reset_default", "Reset ke Default (Kunci Semua / Tampilkan Daftar Peserta)")}
            disabled={!!batchingAction}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ml-auto"
            title="Kunci seluruh tahapan (Kualifikasi, Eliminasi, Aduan) sehingga live score menampilkan Daftar Peserta"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset Default (Kunci Semua)</span>
          </button>
        </div>

        {/* Category Table */}
        <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/50">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Kategori Turnamen</th>
                <th className="py-3 px-4 text-center">🎯 Kualifikasi</th>
                <th className="py-3 px-4 text-center">⚔️ Eliminasi</th>
                <th className="py-3 px-4 text-center">🏆 Aduan (Bagan)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loadingStages ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-400" />
                    Memuat status tahapan...
                  </td>
                </tr>
              ) : stages.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    Tidak ada kategori turnamen ditemukan.
                  </td>
                </tr>
              ) : (
                stages.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white text-sm">{cat.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">{cat.slug}</div>
                    </td>

                    {/* Toggle Kualifikasi + Bot Trigger */}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-1.5 relative">
                        <button
                          onClick={() =>
                            handleToggleStage(cat.id, "showKualifikasi", cat.showKualifikasi)
                          }
                          disabled={togglingKey === `${cat.id}-showKualifikasi`}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                            cat.showKualifikasi
                              ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-300 shadow-sm shadow-emerald-600/10 hover:bg-emerald-600/30"
                              : "bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800"
                          }`}
                          title={
                            cat.showKualifikasi
                              ? "Kualifikasi Terbuka (Klik untuk Kunci)"
                              : "Kualifikasi Terkunci / Menampilkan Daftar Peserta (Klik untuk Buka)"
                          }
                        >
                          {cat.showKualifikasi ? (
                            <>
                              <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Terbuka</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 text-slate-500" />
                              <span>Gembok</span>
                            </>
                          )}
                        </button>

                        {/* WhatsApp Bot Trigger Dropdown */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMenuKey(
                                activeMenuKey === `${cat.id}-KUALIFIKASI`
                                  ? null
                                  : `${cat.id}-KUALIFIKASI`
                              )
                            }
                            className={`p-1.5 rounded-lg border transition-all ${
                              activeMenuKey === `${cat.id}-KUALIFIKASI`
                                ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                                : "bg-slate-900 hover:bg-emerald-950/80 border-slate-700 hover:border-emerald-600/60 text-slate-400 hover:text-emerald-400"
                            }`}
                            title="Trigger Bot WhatsApp (Kualifikasi)"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>

                          {activeMenuKey === `${cat.id}-KUALIFIKASI` && (
                            <>
                              <div
                                className="fixed inset-0 z-20"
                                onClick={() => setActiveMenuKey(null)}
                              />
                              <div className="absolute right-0 mt-1 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 z-30 space-y-1 text-left">
                                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 flex items-center justify-between">
                                  <span>🤖 Trigger: Kualifikasi</span>
                                  <span className="text-emerald-400 font-mono">WA Bot</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "KUALIFIKASI",
                                      actionType: "start_kategori",
                                      actionTitle: "📢 Start Kategori Kualifikasi",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
                                >
                                  <span>📢</span>
                                  <span>Start Kategori</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "KUALIFIKASI",
                                      actionType: "final_rank",
                                      actionTitle: "🏆 Final Rank Release",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
                                >
                                  <span>📊</span>
                                  <span>Final Rank Release</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "KUALIFIKASI",
                                      actionType: "open_sanggah",
                                      actionTitle: "⏳ Open Masa Sanggah (20 Mnt)",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-amber-300 hover:text-amber-200 flex items-center gap-2 transition-colors"
                                >
                                  <span>⏳</span>
                                  <span>Open Masa Sanggah (20 Mnt)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "KUALIFIKASI",
                                      actionType: "close_sanggah",
                                      actionTitle: "🔒 Close Masa Sanggah",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-300 hover:text-white flex items-center gap-2 transition-colors"
                                >
                                  <span>🔒</span>
                                  <span>Close Masa Sanggah</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Toggle Eliminasi + Bot Trigger */}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-1.5 relative">
                        <button
                          onClick={() =>
                            handleToggleStage(cat.id, "showEliminasi", cat.showEliminasi)
                          }
                          disabled={togglingKey === `${cat.id}-showEliminasi`}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                            cat.showEliminasi
                              ? "bg-amber-600/20 border-amber-500/50 text-amber-300 shadow-sm shadow-amber-600/10 hover:bg-amber-600/30"
                              : "bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800"
                          }`}
                          title={
                            cat.showEliminasi
                              ? "Eliminasi Terbuka (Klik untuk Kunci)"
                              : "Eliminasi Terkunci (Klik untuk Buka)"
                          }
                        >
                          {cat.showEliminasi ? (
                            <>
                              <Unlock className="w-3.5 h-3.5 text-amber-400" />
                              <span>Terbuka</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 text-slate-500" />
                              <span>Gembok</span>
                            </>
                          )}
                        </button>

                        {/* WhatsApp Bot Trigger Dropdown */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMenuKey(
                                activeMenuKey === `${cat.id}-ELIMINASI`
                                  ? null
                                  : `${cat.id}-ELIMINASI`
                              )
                            }
                            className={`p-1.5 rounded-lg border transition-all ${
                              activeMenuKey === `${cat.id}-ELIMINASI`
                                ? "bg-amber-600 text-white border-amber-500 shadow-sm"
                                : "bg-slate-900 hover:bg-amber-950/80 border-slate-700 hover:border-amber-600/60 text-slate-400 hover:text-amber-400"
                            }`}
                            title="Trigger Bot WhatsApp (Eliminasi)"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>

                          {activeMenuKey === `${cat.id}-ELIMINASI` && (
                            <>
                              <div
                                className="fixed inset-0 z-20"
                                onClick={() => setActiveMenuKey(null)}
                              />
                              <div className="absolute right-0 mt-1 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 z-30 space-y-1 text-left">
                                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 flex items-center justify-between">
                                  <span>🤖 Trigger: Eliminasi</span>
                                  <span className="text-amber-400 font-mono">WA Bot</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "ELIMINASI",
                                      actionType: "start_kategori",
                                      actionTitle: "📢 Start Kategori Eliminasi",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
                                >
                                  <span>📢</span>
                                  <span>Start Kategori</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "ELIMINASI",
                                      actionType: "final_rank",
                                      actionTitle: "🏆 Final Rank Release Eliminasi",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
                                >
                                  <span>📊</span>
                                  <span>Final Rank Release</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "ELIMINASI",
                                      actionType: "open_sanggah",
                                      actionTitle: "⏳ Open Masa Sanggah Eliminasi",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-amber-300 hover:text-amber-200 flex items-center gap-2 transition-colors"
                                >
                                  <span>⏳</span>
                                  <span>Open Masa Sanggah (20 Mnt)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuKey(null);
                                    setBroadcastModal({
                                      isOpen: true,
                                      categoryId: cat.id,
                                      categoryName: cat.name,
                                      categorySlug: cat.slug,
                                      stage: "ELIMINASI",
                                      actionType: "close_sanggah",
                                      actionTitle: "🔒 Close Masa Sanggah Eliminasi",
                                    });
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-300 hover:text-white flex items-center gap-2 transition-colors"
                                >
                                  <span>🔒</span>
                                  <span>Close Masa Sanggah</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Toggle Aduan */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleStage(cat.id, "showAduan", cat.showAduan)}
                        disabled={togglingKey === `${cat.id}-showAduan`}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                          cat.showAduan
                            ? "bg-blue-600/20 border-blue-500/50 text-blue-300 shadow-sm shadow-blue-600/10 hover:bg-blue-600/30"
                            : "bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800"
                        }`}
                        title={
                          cat.showAduan
                            ? "Aduan (Bagan) Terbuka (Klik untuk Kunci)"
                            : "Aduan (Bagan) Terkunci (Klik untuk Buka)"
                        }
                      >
                        {cat.showAduan ? (
                          <>
                            <Unlock className="w-3.5 h-3.5 text-blue-400" />
                            <span>Terbuka</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                            <span>Gembok</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pengaturan Header & Sponsor Score Viewer */}
      <ViewerHeaderSettingsCard />

      {/* Arsitektur & Spesifikasi Server Mutakhir */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Server className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-white text-base">Spesifikasi Arsitektur Ekosistem</h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            Node.js v26.13.0 | NPM 11.20.0
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Backend Engine</span>
            <p className="font-bold text-white text-sm">Bun 1.4.4 + Hono.js</p>
            <p className="text-slate-400">Ultra fast HTTP router (&lt; 2ms latency)</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Single Source of Truth</span>
            <p className="font-bold text-emerald-400 text-sm">PostgreSQL 16 (Drizzle ORM)</p>
            <p className="text-slate-400">12 Relational Tables (ACID compliant on VPS)</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Process Manager</span>
            <p className="font-bold text-amber-400 text-sm">PM2 7.1.0 Daemon Cluster</p>
            <p className="text-slate-400">Zero-downtime microservice reload</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">File Storage & CDN</span>
            <p className="font-bold text-white text-sm">Nginx Direct Static (/uploads/)</p>
            <p className="text-slate-400">Lokal VPS SSD disk tanpa kuota pihak ketiga</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Realtime Engine</span>
            <p className="font-bold text-cyan-400 text-sm">Socket.io WebSocket Cluster</p>
            <p className="text-slate-400">300ms SingleFlight debounce sync</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Active Tournament</span>
            <p className="font-bold text-white text-sm">
              {eventsList.find((e) => e.slug === activeEventSlug)?.name || "Turnamen Aktif"}
            </p>
            <p className="text-slate-400">
              {eventsList.find((e) => e.slug === activeEventSlug)?.venue || "Kabupaten Garut, Jawa Barat"}
            </p>
          </div>
        </div>
      </div>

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
          defaultTarget={broadcastConfig.whatsappBroadcastTarget}
          scoreViewerBaseUrl={broadcastConfig.whatsappScoreViewerBaseUrl}
        />
      )}
    </div>
  );
}
