"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Users,
  CheckCircle2,
  UserCheck,
  Clock,
  AlertTriangle,
  Layers,
  ArrowUpRight,
  RefreshCw,
  Target,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeEventName, setActiveEventName] = useState("Indonesia Horsebow Competition 2026");

  const loadData = async () => {
    setLoading(true);
    try {
      const [res, eventsRes] = await Promise.all([
        fetchApi("/admin/stats"),
        fetchApi("/admin/events").catch(() => null),
      ]);
      if (res && res.success) {
        setStats(res.stats);
        setCategories(sortCategoriesCanonical(res.categories || []));
      }
      if (eventsRes && eventsRes.success && eventsRes.events) {
        const current = eventsRes.events.find((e: any) => e.slug === eventsRes.activeEventSlug);
        if (current) setActiveEventName(current.name);
      }
    } catch (err: any) {
      toast.error("Gagal memuat data statistik");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Ringkasan Turnamen</h1>
          <p className="text-sm text-slate-400">
            Pusat operasional data real-time {activeEventName}
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pendaftar</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white mt-3">{stats?.totalParticipants || 0}</div>
          <p className="text-xs text-slate-500 mt-1">Atlet terdaftar di database</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Status Lunas</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-emerald-400 mt-3">{stats?.totalLunas || 0}</div>
          <p className="text-xs text-slate-500 mt-1">Siap alokasi G-BT Kualifikasi</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Hadir / Check-in</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-indigo-400 mt-3">{stats?.totalHadir || 0}</div>
          <p className="text-xs text-slate-500 mt-1">Terkonfirmasi di lapangan</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Antrean Skor</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-amber-400 mt-3">{stats?.pendingQueue || 0}</div>
          <p className="text-xs text-slate-500 mt-1">Menunggu input data-entry</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">Gagal Sync GAS</span>
            <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-red-400 mt-3">{stats?.failedSync || 0}</div>
          <p className="text-xs text-slate-500 mt-1">Perlu retry ke Google Sheets</p>
        </div>
      </div>

      {/* Quick Action Hub */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Link
          href="/participants"
          className="bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-600/10 text-blue-500 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-base">Kelola Peserta</h3>
            <p className="text-xs text-slate-400 mt-1">Cari, edit profil atlet, dan cek status bayar</p>
          </div>
        </Link>

        <Link
          href="/gbt"
          className="bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-600/10 text-emerald-500 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-base">G-BT Manager</h3>
            <p className="text-xs text-slate-400 mt-1">Visualisasi bantalan & susun padat otomatis</p>
          </div>
        </Link>

        <Link
          href="/queue"
          className="bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-amber-600/10 text-amber-500 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-base">Antrean & Scoring</h3>
            <p className="text-xs text-slate-400 mt-1">Live scorecard runner & klasemen FESPATI</p>
          </div>
        </Link>

        <Link
          href="/sync-log"
          className="bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-all group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-red-600/10 text-red-500 flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-base">Monitoring Sync</h3>
            <p className="text-xs text-slate-400 mt-1">Riwayat antrean & log sync (Dual-Write Off)</p>
          </div>
        </Link>
      </div>

      {/* Kategori Turnamen */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-bold text-white">Daftar Kategori Resmi</h2>
          </div>
          <span className="text-xs text-slate-400">{categories.length} Kategori Aktif</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-4 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-mono text-slate-400 uppercase">{cat.slug}</span>
                <h4 className="font-semibold text-white text-sm mt-0.5">{cat.name}</h4>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                <span>Mulai Bantalan {cat.startBantalan}</span>
                <span>Max {cat.maxBantalan} Bantalan</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
