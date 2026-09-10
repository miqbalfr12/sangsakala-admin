"use client";

import { useState } from "react";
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
} from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const [syncingPanitia, setSyncingPanitia] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handleSyncPanitia = async () => {
    setSyncingPanitia(true);
    try {
      const res = await fetchApi("/admin/sync-panitia", { method: "POST" });
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message || "Gagal menyinkronkan data panitia");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSyncingPanitia(false);
    }
  };

  const handleForceLogoutAll = async () => {
    if (!confirm("PERINGATAN: Seluruh sesi panitia (Runner, Data-Entry, Absen, Validasi) akan dipaksa logout dari sistem. Lanjutkan?")) {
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

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Pengaturan Sistem IT</h1>
        <p className="text-sm text-slate-400">
          Sinkronisasi master data, arsitektur failover, dan kontrol keamanan sesi panitia
        </p>
      </div>

      {/* Grid Kartu Tindakan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sinkronisasi Panitia */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4 shadow-lg">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-400 flex items-center justify-center">
                <RefreshCw className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base">Sinkronisasi Panitia</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Memperbarui daftar panitia (Runner, Data Entry, Absen, Validasi) dari tab{" "}
              <strong className="text-slate-200">Data Panitia</strong> di Spreadsheet Master secara instan.
              PIN baru akan otomatis di-hash dengan bcrypt.
            </p>
          </div>

          <button
            onClick={handleSyncPanitia}
            disabled={syncingPanitia}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-98 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-blue-600/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncingPanitia ? "animate-spin" : ""}`} />
            <span>{syncingPanitia ? "Menyinkronkan..." : "Sinkronkan Data Panitia (1-Klik)"}</span>
          </button>
        </div>

        {/* Panic Button: Force Logout All */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4 shadow-lg">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-red-600/10 text-red-400 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base">Failover / Force Logout All</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Menghapus seluruh Refresh Token di Upstash Redis secara instan. Fitur darurat jika terjadi kebocoran PIN atau pergantian shift petugas panitia.
            </p>
          </div>

          <button
            onClick={handleForceLogoutAll}
            disabled={loggingOutAll}
            className="flex items-center justify-center gap-2 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-600/30 active:scale-98 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-50"
          >
            <LogOut className={`w-4 h-4 ${loggingOutAll ? "animate-spin" : ""}`} />
            <span>{loggingOutAll ? "Memproses..." : "Kick / Force Logout Semua Sesi"}</span>
          </button>
        </div>
      </div>

      {/* Arsitektur & Spesifikasi Server */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Server className="w-5 h-5 text-emerald-400" />
          <h2 className="font-bold text-white text-base">Spesifikasi Arsitektur Ekosistem</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Backend Engine</span>
            <p className="font-bold text-white text-sm">Bun 1.4.2 + Hono.js</p>
            <p className="text-slate-400">Ultra fast HTTP router (&lt; 2ms latency)</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Single Source of Truth</span>
            <p className="font-bold text-emerald-400 text-sm">PostgreSQL 16 (Drizzle ORM)</p>
            <p className="text-slate-400">12 Relational Tables (ACID compliant)</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Queue & Microcache</span>
            <p className="font-bold text-amber-400 text-sm">BullMQ + Upstash Redis</p>
            <p className="text-slate-400">Exponential backoff retry 3x</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Dual-Storage Media</span>
            <p className="font-bold text-white text-sm">VPS Disk + Google Drive</p>
            <p className="text-slate-400">Load foto lokal kilat tanpa kuota Google</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Passive Cloud Backup</span>
            <p className="font-bold text-blue-400 text-sm">Google Apps Script (GAS)</p>
            <p className="text-slate-400">Zero-downtime automatic fallback</p>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <span className="text-slate-500 uppercase tracking-wider font-semibold">Active Tournament</span>
            <p className="font-bold text-white text-sm">IHC 2026 (Multi-Event)</p>
            <p className="text-slate-400">Garut, Jawa Barat</p>
          </div>
        </div>
      </div>
    </div>
  );
}
