"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RotateCcw,
  ExternalLink,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";

export default function SyncLogPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await fetchApi("/admin/sync-log");
      if (res.success) {
        setLogs(res.logs || []);
      }
    } catch (err: any) {
      toast.error("Gagal memuat riwayat sinkronisasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    try {
      const res = await fetchApi(`/admin/sync-log/retry/${id}`, {
        method: "POST",
      });
      if (res.success) {
        toast.success(res.message);
        loadLogs();
      } else {
        toast.error(res.message || "Gagal mengulang antrean");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setRetryingId(null);
    }
  };

  const [syncingMaster, setSyncingMaster] = useState(false);

  const handleSyncMaster = async () => {
    if (!confirm("Tarik data pendaftar baru dari Google Spreadsheet Master ke database?")) return;
    setSyncingMaster(true);
    const toastId = toast.loading("Sedang menyinkronkan data pendaftar dari Google Spreadsheet...");
    try {
      const res = await fetchApi("/admin/sync-participants", { method: "POST" });
      if (res.success) {
        toast.success(res.message, { id: toastId, duration: 6000 });
        loadLogs();
      } else {
        toast.error(res.message || "Gagal menyinkronkan data", { id: toastId });
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan", { id: toastId });
    } finally {
      setSyncingMaster(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Monitoring Dual-Write Sync</h1>
          <p className="text-sm text-slate-400">
            Log pemantauan sinkronisasi latar belakang BullMQ dari PostgreSQL ke Google Sheets
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            onClick={handleSyncMaster}
            disabled={syncingMaster || loading}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg shadow-emerald-950/30 transition-all cursor-pointer"
            title="Tarik data pendaftar dari Google Spreadsheet Master ke Database"
          >
            <FileSpreadsheet className={`w-3.5 h-3.5 ${syncingMaster ? "animate-spin" : ""}`} />
            <span>{syncingMaster ? "Menyinkronkan..." : "Tarik Pendaftar Spreadsheet"}</span>
          </button>

          <button
            onClick={loadLogs}
            disabled={loading || syncingMaster}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan Log</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-4">Waktu</th>
                <th className="px-5 py-4">Aksi / Tipe</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-center">Percobaan</th>
                <th className="px-5 py-4">Pesan / Error</th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Memuat log sinkronisasi...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Belum ada antrean sinkronisasi yang tercatat.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("id-ID", {
                        dateStyle: "short",
                        timeStyle: "medium",
                      })}
                    </td>
                    <td className="px-5 py-4 font-mono font-bold text-slate-200">
                      <span className="bg-slate-800 border border-slate-700 px-2 py-1 rounded">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {log.status === "DONE" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>DONE</span>
                        </span>
                      ) : log.status === "FAILED" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>FAILED</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
                          <Clock className="w-3.5 h-3.5" />
                          <span>PENDING</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center font-mono text-slate-300">
                      {log.retryCount || 0}x
                    </td>
                    <td className="px-5 py-4 text-slate-400 max-w-xs truncate">
                      {log.errorMsg ? (
                        <span className="text-red-400">{log.errorMsg}</span>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      {log.status === "FAILED" ? (
                        <button
                          onClick={() => handleRetry(log.id)}
                          disabled={retryingId === log.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-600/30 transition-all font-semibold text-xs disabled:opacity-50"
                        >
                          <RotateCcw
                            className={`w-3 h-3 ${retryingId === log.id ? "animate-spin" : ""}`}
                          />
                          <span>Coba Lagi</span>
                        </button>
                      ) : (
                        <span className="text-slate-600 text-xs">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
