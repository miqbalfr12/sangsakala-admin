"use client";

import { useState, useEffect, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import {
  History,
  Search,
  RefreshCw,
  Download,
  CheckCircle2,
  XCircle,
  Gift,
  User,
  Shield,
  Target,
  LogIn,
  Eye,
  X,
  FileText,
  Clock,
  Sparkles,
  Award,
  Building2,
  Layers,
  Settings,
  Users,
} from "lucide-react";

interface ActivityLogItem {
  id: string;
  userName: string | null;
  action: string;
  detail: any;
  ipAddress: string | null;
  createdAt: string;
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchApi(`/admin/activity-logs?action=${encodeURIComponent(actionFilter)}&limit=300`);
      if (res && res.success) {
        setLogs(res.data || []);
      } else {
        setError(res?.message || "Gagal memuat log aktivitas");
      }
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [actionFilter]);

  // Client-side search filtering
  const filteredLogs = useMemo(() => {
    if (!search.trim()) return logs;
    const q = search.toLowerCase().trim();
    return logs.filter((item) => {
      const user = (item.userName || "").toLowerCase();
      const act = (item.action || "").toLowerCase();
      const ip = (item.ipAddress || "").toLowerCase();
      const detailStr = JSON.stringify(item.detail || {}).toLowerCase();
      return (
        user.includes(q) ||
        act.includes(q) ||
        ip.includes(q) ||
        detailStr.includes(q)
      );
    });
  }, [logs, search]);

  // Statistics
  const stats = useMemo(() => {
    let validasi = 0;
    let tolak = 0;
    let freePass = 0;
    let peserta = 0;
    let klub = 0;
    let skorAbsen = 0;

    for (const l of logs) {
      if (l.action === "validate_payment" || l.action === "resend_payment_ticket") validasi++;
      else if (l.action === "reject_payment") tolak++;
      else if (l.action === "toggle_category_free_pass" || l.action === "payments_free_bypass") freePass++;
      else if (l.action.includes("participant")) peserta++;
      else if (l.action.includes("club")) klub++;
      else if (l.action === "input_score" || l.action === "absen_checkin" || l.action === "runner_upload") skorAbsen++;
    }

    return {
      total: logs.length,
      validasi,
      tolak,
      freePass,
      peserta,
      klub,
      skorAbsen,
    };
  }, [logs]);

  // Human readable action formatter
  const formatAction = (action: string) => {
    switch (action) {
      case "validate_payment":
        return { label: "Validasi Pembayaran", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", icon: CheckCircle2 };
      case "resend_payment_ticket":
        return { label: "Kirim Ulang Tiket", color: "bg-teal-500/10 text-teal-400 border-teal-500/20", icon: CheckCircle2 };
      case "reject_payment":
        return { label: "Tolak Pembayaran", color: "bg-red-500/10 text-red-400 border-red-500/20", icon: XCircle };
      case "toggle_category_free_pass":
      case "payments_free_bypass":
        return { label: "Free Pass (Rp 0)", color: "bg-purple-500/10 text-purple-400 border-purple-500/20", icon: Gift };
      case "create_manual_participant":
        return { label: "Tambah Peserta", color: "bg-blue-500/10 text-blue-400 border-blue-500/20", icon: User };
      case "edit_participant":
        return { label: "Edit Peserta", color: "bg-sky-500/10 text-sky-400 border-sky-500/20", icon: User };
      case "delete_participant":
        return { label: "Hapus Peserta", color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: XCircle };
      case "create_club":
        return { label: "Tambah Klub", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", icon: Building2 };
      case "update_club":
        return { label: "Edit Klub", color: "bg-sky-500/10 text-sky-400 border-sky-500/20", icon: Building2 };
      case "delete_club":
        return { label: "Hapus Klub", color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: XCircle };
      case "update_stage":
        return { label: "Ubah Tahapan Kategori", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: Layers };
      case "batch_stage":
        return { label: "Tahapan Massal", color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20", icon: Layers };
      case "update_event_config":
      case "change_active_event":
        return { label: "Pengaturan Event", color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20", icon: Settings };
      case "update_maintenance":
        return { label: "Mode Maintenance", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: Shield };
      case "reset_aduan":
        return { label: "Reset Bagan Aduan", color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: XCircle };
      case "update_certificate_config":
        return { label: "Setting Sertifikat", color: "bg-purple-500/10 text-purple-400 border-purple-500/20", icon: Award };
      case "gbt_manual_override":
      case "gbt_bulk_repack":
      case "sync_gbt_to_participants":
        return { label: "Atur G-BT / Repack", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: Target };
      case "publish_gbt_eliminasi":
        return { label: "Rilis G-BT Eliminasi", color: "bg-teal-500/10 text-teal-400 border-teal-500/20", icon: Target };
      case "gbt_draft_aduan":
        return { label: "Draft Bagan Aduan", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: Target };
      case "gbt_publish_aduan":
        return { label: "Rilis Bagan Aduan", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", icon: Target };
      case "gbt_lock_aduan":
        return { label: "Kunci Bagan Aduan", color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: Target };
      case "gbt_update_juara":
        return { label: "Update Juara", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: Award };
      case "gbt_cancel_manual_override":
        return { label: "Batal Override G-BT", color: "bg-slate-500/10 text-slate-400 border-slate-500/20", icon: Target };
      case "create_panitia_user":
        return { label: "Tambah Panitia", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", icon: Users };
      case "update_panitia_user":
        return { label: "Edit Panitia", color: "bg-sky-500/10 text-sky-400 border-sky-500/20", icon: Users };
      case "delete_panitia_user":
        return { label: "Hapus Panitia", color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: XCircle };
      case "broadcast_whatsapp":
        return { label: "Broadcast WhatsApp", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", icon: Sparkles };
      case "input_score":
        return { label: "Input Skor", color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: Award };
      case "absen_checkin":
        return { label: "Absen Check-in", color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20", icon: User };
      case "runner_upload":
        return { label: "Upload Scorecard", color: "bg-violet-500/10 text-violet-400 border-violet-500/20", icon: FileText };
      case "panitia_login":
        return { label: "Login Panitia", color: "bg-slate-500/10 text-slate-400 border-slate-500/20", icon: LogIn };
      default:
        return { label: action.replace(/_/g, " "), color: "bg-slate-800 text-slate-300 border-slate-700", icon: History };
    }
  };

  // Summarize details into one clean line
  const summarizeDetail = (item: ActivityLogItem) => {
    const d = item.detail || {};
    switch (item.action) {
      case "validate_payment":
      case "resend_payment_ticket":
        return `Order: ${d.orderId || d.targetId || "-"} | Peserta: ${d.participantNames || (d.participantCount ? `${d.participantCount} peserta` : "-")}`;
      case "reject_payment":
        return `Order: ${d.orderId || "-"} (${d.recipientName || "Peserta"}) — Alasan: ${d.alasan || "-"}`;
      case "toggle_category_free_pass":
      case "payments_free_bypass":
        return `Peserta: ${d.participantName || d.name || "-"} (${d.orderId || d.uniqueId || "-"}) — Status: ${d.isFreePass ? "Aktifkan Free Pass" : "Nonaktifkan"}`;
      case "create_manual_participant":
        return `Tambah ${d.name || "-"} (${d.uniqueId || "-"}) | Order: ${d.orderId || "-"}`;
      case "edit_participant":
        return `Ubah ${d.name || "-"} (${d.uniqueId || "-"}) | Kolom: ${d.changedFields?.join(", ") || "Data Peserta"}`;
      case "delete_participant":
        return `Hapus ${d.participantName || "-"} (${d.uniqueId || "-"})`;
      case "create_club":
        return `Tambah klub "${d.name || "-"}" | SK: ${d.skNumber || "-"} (${d.status || "ACTIVE"})`;
      case "update_club":
        return `Ubah klub "${d.name || "-"}" | Perubahan: ${d.changedFields?.join(", ") || "Data Klub"}`;
      case "delete_club":
        return `Hapus klub "${d.name || "-"}" | SK: ${d.skNumber || "-"}`;
      case "update_stage":
        return `Kategori: ${d.categoryName || "-"} | Status: ${Object.entries(d.changes || {}).map(([k, v]) => `${k.replace('show', '')}: ${v ? 'Buka' : 'Kunci'}`).join(", ")}`;
      case "batch_stage":
        return `${d.message || d.batchAction || "-"}`;
      case "update_event_config":
        return `Event: ${d.eventName || "-"} | Config: ${Object.keys(d.changes || {}).join(", ")}`;
      case "change_active_event":
        return `Event aktif beralih ke: "${d.eventName || d.slug || "-"}"`;
      case "update_maintenance":
        return `Mode Maintenance: ${d.enabled ? "DIAKTIFKAN 🔒" : "DINONAKTIFKAN 🔓"} (${d.estimatedEndTime || "-"})`;
      case "reset_aduan":
        return `${d.message || (d.resetAll ? "Reset seluruh match aduan semua kategori" : `Reset aduan kategori ${d.categoryName || "-"}`)}`;
      case "update_certificate_config":
        return `Konfigurasi sertifikat event "${d.eventName || d.eventSlug || "-"}" disimpan`;
      case "publish_gbt_eliminasi":
        return `Kategori: ${d.categoryName || "-"} | Kuota: ${d.kuota || "-"} | Gel: ${d.gelombang || "-"} (${d.totalQualified || "-"} atlet)`;
      case "gbt_draft_aduan":
        return `Draft aduan ${d.categoryName || "-"} (${d.targetRound || "all"}) | Kuota: ${d.quotaAduan || "-"}`;
      case "gbt_publish_aduan":
        return `Rilis resmi aduan ${d.categoryName || "-"} (${d.roundTitle || d.targetRound || "all"})`;
      case "gbt_lock_aduan":
        return `Kunci aduan ${d.categoryName || "-"} (${d.targetRound || "all"}) -> Status DRAFT`;
      case "gbt_update_juara":
        return `Update juara atlet ID: ${d.pCatId || "-"} -> ${d.juaraLabel || "Dibersihkan"}`;
      case "gbt_cancel_manual_override":
        return `Batal override atlet ID: ${d.pCatId || "-"} (susun otomatis)`;
      case "create_panitia_user":
        return `Tambah user panitia: ${d.name || "-"} | Role: ${d.role || "-"} (${d.status || "active"})`;
      case "update_panitia_user":
        return `Ubah user panitia: ${d.after?.name || d.name || "-"} | Role: ${d.after?.role || d.role || "-"}`;
      case "delete_panitia_user":
        return `Hapus user panitia: ${d.name || "-"} | Role: ${d.role || "-"}`;
      case "broadcast_whatsapp":
        return `Broadcast WA ke ${d.totalRecipients || "-"} peserta (${d.template || "Pemberitahuan"})`;
      case "gbt_manual_override":
        return `Peserta: ${d.participantName || d.uniqueId || "-"} -> G-BT: ${d.gbtLabel || "-"}`;
      case "input_score":
        return `ID: ${d.idPeserta || "-"} | ${d.kategori || "-"} R${d.rambahan || 1} | Skor: ${d.totalRambahan ?? (d.scores ? d.scores.join(",") : "-")}`;
      case "absen_checkin":
        return `ID: ${d.idPeserta || "-"} (${d.participantName || "-"}) | ${d.hasPhoto ? "Dengan Foto" : "Tanpa Foto"}`;
      case "runner_upload":
        return `Runner: ${d.runnerName || "-"} -> Atlet: ${d.namaPeserta || d.idPeserta || "-"} | ${d.kategori || "-"}`;
      case "panitia_login":
        return `Role: ${d.role || "-"} | Metode: ${d.via || "PIN"}`;
      default:
        return JSON.stringify(d).slice(0, 100);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = ["Waktu (WIB)", "Nama Panitia / Akun", "Aksi", "Detail / Keterangan", "Alamat IP"];
    const rows = filteredLogs.map((l) => {
      const time = new Date(l.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
      const act = formatAction(l.action).label;
      const desc = summarizeDetail(l).replace(/"/g, '""');
      return [
        `"${time}"`,
        `"${l.userName || "Admin"}"`,
        `"${act}"`,
        `"${desc}"`,
        `"${l.ipAddress || "-"}"`,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Audit_Log_Sangsakala_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-600/10 border border-red-500/20 rounded-xl text-red-400">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-wide">Audit Trail & Log Aktivitas</h1>
              <p className="text-sm text-slate-400">
                Riwayat siapa yang memvalidasi pembayaran, menolak, memberi free pass, mengubah data, menginput skor, dan login.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-medium transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={filteredLogs.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium text-sm transition-all shadow-lg shadow-red-600/20 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
          <p className="text-xs text-slate-400 font-medium">Total Aktivitas</p>
          <p className="text-xl font-bold text-white mt-1">{stats.total}</p>
        </div>
        <div className="p-4 bg-emerald-950/20 border border-emerald-800/30 rounded-xl">
          <p className="text-xs text-emerald-400 font-medium">Validasi Lunas</p>
          <p className="text-xl font-bold text-emerald-300 mt-1">{stats.validasi}</p>
        </div>
        <div className="p-4 bg-red-950/20 border border-red-800/30 rounded-xl">
          <p className="text-xs text-red-400 font-medium">Penolakan Bukti</p>
          <p className="text-xl font-bold text-red-300 mt-1">{stats.tolak}</p>
        </div>
        <div className="p-4 bg-purple-950/20 border border-purple-800/30 rounded-xl">
          <p className="text-xs text-purple-400 font-medium">Free Pass (Rp 0)</p>
          <p className="text-xl font-bold text-purple-300 mt-1">{stats.freePass}</p>
        </div>
        <div className="p-4 bg-blue-950/20 border border-blue-800/30 rounded-xl">
          <p className="text-xs text-blue-400 font-medium">Ubah Peserta</p>
          <p className="text-xl font-bold text-blue-300 mt-1">{stats.peserta}</p>
        </div>
        <div className="p-4 bg-sky-950/20 border border-sky-800/30 rounded-xl">
          <p className="text-xs text-sky-400 font-medium">Klub FESPATI</p>
          <p className="text-xl font-bold text-sky-300 mt-1">{stats.klub}</p>
        </div>
        <div className="p-4 bg-amber-950/20 border border-amber-800/30 rounded-xl">
          <p className="text-xs text-amber-400 font-medium">Skor & Absen</p>
          <p className="text-xl font-bold text-amber-300 mt-1">{stats.skorAbsen}</p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-3">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: "all", label: "Semua Aktivitas" },
            { id: "validasi_pembayaran", label: "Validasi Pembayaran" },
            { id: "tolak_pembayaran", label: "Penolakan Bukti" },
            { id: "free_pass", label: "Free Pass (Rp 0)" },
            { id: "peserta", label: "Perubahan Peserta" },
            { id: "klub", label: "Klub FESPATI" },
            { id: "gbt", label: "G-BT & Aduan" },
            { id: "tahapan", label: "Tahapan & Kunci Tab" },
            { id: "skor_absen", label: "Skor & Absensi" },
            { id: "pengaturan", label: "Pengaturan Event" },
            { id: "panitia", label: "User Panitia" },
            { id: "login", label: "Login Panitia" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActionFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                actionFilter === tab.id
                  ? "bg-red-600 text-white shadow-md shadow-red-600/20"
                  : "bg-slate-800/70 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan nama panitia, nama peserta, Order ID, aksi, atau IP address..."
            className="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-red-500/50"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold text-xs uppercase tracking-wider">
                <th className="py-3 px-4 w-40">Waktu (WIB)</th>
                <th className="py-3 px-4 w-48">Panitia / Akun</th>
                <th className="py-3 px-4 w-44">Aksi</th>
                <th className="py-3 px-4">Target & Keterangan</th>
                <th className="py-3 px-4 w-36">Alamat IP</th>
                <th className="py-3 px-4 w-16 text-center">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-red-500" />
                      <span>Memuat log aktivitas sistem...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-red-400">
                    {error}
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    Tidak ada aktivitas yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((item) => {
                  const act = formatAction(item.action);
                  const ActIcon = act.icon;
                  const dateStr = new Date(item.createdAt).toLocaleString("id-ID", {
                    timeZone: "Asia/Jakarta",
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  });

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                      {/* Timestamp */}
                      <td className="py-3 px-4 text-xs font-mono text-slate-400 whitespace-nowrap">
                        {dateStr}
                      </td>

                      {/* Panitia Name */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-semibold text-xs">
                            {(item.userName || "A")[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-white text-xs leading-tight">
                              {item.userName || "Admin"}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {item.detail?.role || (item.userName?.toLowerCase().includes("iqbal") || item.userName?.toLowerCase().includes("apih") ? "Master" : "Panitia")}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Aksi Badge */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${act.color}`}>
                          <ActIcon className="w-3.5 h-3.5" />
                          {act.label}
                        </span>
                      </td>

                      {/* Detail / Summary */}
                      <td className="py-3 px-4 text-xs text-slate-300 font-sans">
                        {summarizeDetail(item)}
                      </td>

                      {/* IP Address */}
                      <td className="py-3 px-4 text-xs font-mono text-slate-400 whitespace-nowrap">
                        {item.ipAddress ? (
                          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-slate-300">
                            {item.ipAddress}
                          </span>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* Action Modal Button */}
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedLog(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                          title="Lihat Raw JSON Data"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail JSON */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-red-400" />
                <h3 className="font-bold text-white text-base">Rincian Data Aktivitas</h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="text-slate-500">ID Log:</span>
                  <p className="font-mono text-slate-300 break-all">{selectedLog.id}</p>
                </div>
                <div>
                  <span className="text-slate-500">Waktu:</span>
                  <p className="text-slate-300 font-mono">
                    {new Date(selectedLog.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Akun Pelaksana:</span>
                  <p className="text-white font-semibold">{selectedLog.userName || "Admin"}</p>
                </div>
                <div>
                  <span className="text-slate-500">Alamat IP:</span>
                  <p className="font-mono text-slate-300">{selectedLog.ipAddress || "-"}</p>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-semibold mb-1 block">Payload Detail (JSON):</span>
                <pre className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-xs text-emerald-400 font-mono overflow-x-auto max-h-72">
                  {JSON.stringify(selectedLog.detail, null, 2)}
                </pre>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors"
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
