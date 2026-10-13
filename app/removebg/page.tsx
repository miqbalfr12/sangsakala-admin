"use client";

import { useState, useEffect, useRef } from "react";
import { fetchApi } from "@/lib/api";
import {
  ImageOff,
  RefreshCw,
  Play,
  CheckCircle,
  AlertCircle,
  Loader2,
  BarChart3,
  Users,
  Scissors,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

type StatusData = {
  total: number;
  withCutout: number;
  withoutCutout: number;
  manualCount: number;
  autoCount: number;
  bulkJob: {
    running: boolean;
    total: number;
    processed: number;
    failed: number;
    startedAt: string | null;
    finishedAt: string | null;
    percentDone: number;
  };
};

export default function RemoveBgPage() {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [bulkLoading, setBulkLoading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchStatus = async () => {
    try {
      const data = await fetchApi("/admin/removebg/status");
      if (data && typeof data.total === "number") {
        setStatus(data);
        // Stop polling if bulk job finished
        if (!data.bulkJob?.running && pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }
    } catch (e) {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // Start polling saat bulk job sedang running
  const startPolling = () => {
    if (pollRef.current) return;
    pollRef.current = setInterval(fetchStatus, 3000);
  };

  const handleBulkStart = async () => {
    if (bulkLoading) return;
    setBulkLoading(true);
    try {
      const res = await fetchApi("/admin/removebg/bulk", { method: "POST" });
      if (res.success === false && res.message?.includes("sedang berjalan")) {
        toast.info("Bulk job sedang berjalan di server.");
      } else if (res.queued > 0 || res.success) {
        toast.success(`Bulk job dimulai: ${res.queued ?? 0} peserta akan diproses.`);
        await fetchStatus();
        startPolling();
      } else if (res.queued === 0) {
        toast.info("Semua peserta sudah memiliki foto cutout.");
      } else {
        toast.error(res.message || "Gagal memulai bulk job.");
      }
    } catch {
      toast.error("Gagal terhubung ke server.");
    } finally {
      setBulkLoading(false);
    }
  };

  const coveragePercent = status
    ? Math.round((status.withCutout / Math.max(status.total, 1)) * 100)
    : 0;

  const bulkJob = status?.bulkJob;
  const isBulkRunning = bulkJob?.running;

  // Auto-start polling if bulk is already running when page loads
  useEffect(() => {
    if (isBulkRunning) startPolling();
  }, [isBulkRunning]);

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Scissors className="w-6 h-6 text-purple-500" />
            Manajemen Foto Cutout (RemoveBG)
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Hapus background foto absen peserta secara otomatis menggunakan AI.
          </p>
        </div>
        <button
          onClick={fetchStatus}
          className="p-2 rounded-lg border hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Refresh status"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Stats Cards */}
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : status ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Users className="w-3.5 h-3.5" /> Total Peserta
              </div>
              <div className="text-2xl font-bold">{status.total}</div>
            </div>
            <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-green-600">
                <CheckCircle className="w-3.5 h-3.5" /> Sudah Cutout
              </div>
              <div className="text-2xl font-bold text-green-600">{status.withCutout}</div>
              <div className="text-xs text-gray-400">Auto: {status.autoCount} / Manual: {status.manualCount}</div>
            </div>
            <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-orange-500">
                <ImageOff className="w-3.5 h-3.5" /> Belum Cutout
              </div>
              <div className="text-2xl font-bold text-orange-500">{status.withoutCutout}</div>
            </div>
            <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-blue-500">
                <BarChart3 className="w-3.5 h-3.5" /> Coverage
              </div>
              <div className="text-2xl font-bold text-blue-500">{coveragePercent}%</div>
            </div>
          </div>

          {/* Coverage Progress Bar */}
          <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Coverage Foto Cutout</span>
              <span className="text-gray-500">{status.withCutout} / {status.total}</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-green-500 rounded-full transition-all duration-700"
                style={{ width: `${coveragePercent}%` }}
              />
            </div>
          </div>

          {/* Bulk Job Status */}
          {bulkJob && (bulkJob.running || bulkJob.finishedAt) && (
            <div className={`border rounded-xl p-4 space-y-3 ${bulkJob.running ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30" : "border-green-400 bg-green-50 dark:bg-green-950/30"}`}>
              <div className="flex items-center gap-2 font-medium text-sm">
                {bulkJob.running ? (
                  <><Loader2 className="w-4 h-4 animate-spin text-blue-500" /> <span className="text-blue-600 dark:text-blue-400">Bulk job sedang berjalan...</span></>
                ) : (
                  <><CheckCircle className="w-4 h-4 text-green-500" /> <span className="text-green-600 dark:text-green-400">Bulk job selesai</span></>
                )}
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${bulkJob.percentDone}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{bulkJob.processed} berhasil · {bulkJob.failed} gagal</span>
                <span>{bulkJob.percentDone}% ({bulkJob.processed + bulkJob.failed} / {bulkJob.total})</span>
              </div>
              {bulkJob.startedAt && (
                <div className="text-xs text-gray-400">
                  Dimulai: {new Date(bulkJob.startedAt).toLocaleString("id-ID")}
                  {bulkJob.finishedAt && ` · Selesai: ${new Date(bulkJob.finishedAt).toLocaleString("id-ID")}`}
                </div>
              )}
            </div>
          )}

          {/* Bulk Action */}
          <div className="bg-white dark:bg-gray-900 border rounded-xl p-5 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <Play className="w-4 h-4 text-purple-500" /> Bulk Generate RemoveBG
            </h2>
            <p className="text-sm text-gray-500">
              Proses semua <strong>{status.withoutCutout} peserta</strong> yang belum memiliki foto cutout secara otomatis.
              Job berjalan di background server — halaman ini akan polling progress setiap 3 detik.
            </p>
            {status.withoutCutout === 0 ? (
              <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
                <CheckCircle className="w-4 h-4" /> Semua peserta sudah memiliki foto cutout!
              </div>
            ) : (
              <button
                onClick={handleBulkStart}
                disabled={bulkLoading || isBulkRunning}
                className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-lg font-medium text-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {bulkLoading || isBulkRunning ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> {isBulkRunning ? "Sedang Berjalan..." : "Memulai..."}</>
                ) : (
                  <><Scissors className="w-4 h-4" /> Mulai Bulk RemoveBG ({status.withoutCutout} peserta)</>
                )}
              </button>
            )}
            <p className="text-xs text-gray-400">
              Estimasi waktu: ~{Math.ceil(status.withoutCutout * 5 / 60)} menit ({status.withoutCutout} foto × ~5 detik/foto)
            </p>
          </div>

          {/* Info */}
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-700 dark:text-amber-300 flex gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <strong>Catatan:</strong> Foto asli (dari absen) tetap tersimpan dan tidak akan dihapus.
              Foto cutout disimpan terpisah di <code className="text-xs bg-amber-100 dark:bg-amber-900 px-1 rounded">/uploads/nobg/</code>.
              Jika hasil AI kurang bagus, bisa regenerate per-peserta dari halaman Peserta atau upload manual.
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-gray-400 py-10">Gagal memuat data status.</div>
      )}
    </div>
  );
}
