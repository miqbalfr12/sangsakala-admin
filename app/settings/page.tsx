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
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";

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

export default function SettingsPage() {
  const [syncingPanitia, setSyncingPanitia] = useState(false);
  const [syncingParticipants, setSyncingParticipants] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  // Stage Controller State
  const [stages, setStages] = useState<StageCategory[]>([]);
  const [loadingStages, setLoadingStages] = useState(true);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [batchingAction, setBatchingAction] = useState<string | null>(null);

  const loadStages = async () => {
    setLoadingStages(true);
    try {
      const res = await fetchApi("/admin/stages");
      if (res.success && res.categories) {
        setStages(res.categories);
      }
    } catch (err: any) {
      toast.error("Gagal memuat tahapan kategori");
    } finally {
      setLoadingStages(false);
    }
  };

  useEffect(() => {
    loadStages();
  }, []);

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

  const handleSyncParticipants = async () => {
    if (
      !confirm(
        "Tarik data pendaftar terbaru dari Google Spreadsheet ke database?\nData baru akan otomatis dimasukkan dan disusunkan nomor G-BT jika lunas."
      )
    ) {
      return;
    }

    setSyncingParticipants(true);
    const toastId = toast.loading("Sedang menyinkronkan data pendaftar dari Google Spreadsheet...");
    try {
      const res = await fetchApi("/admin/sync-participants", { method: "POST" });
      if (res.success) {
        toast.success(res.message, { id: toastId, duration: 6000 });
      } else {
        toast.error(res.message || "Gagal menyinkronkan data pendaftar", { id: toastId });
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan", { id: toastId });
    } finally {
      setSyncingParticipants(false);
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

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Pengaturan Sistem IT
        </h1>
        <p className="text-sm text-slate-400">
          Kontrol visibilitas tab turnamen, sinkronisasi master data, dan kontrol sesi panitia
        </p>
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

                    {/* Toggle Kualifikasi */}
                    <td className="py-3 px-4 text-center">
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
                    </td>

                    {/* Toggle Eliminasi */}
                    <td className="py-3 px-4 text-center">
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

      {/* Grid Kartu Tindakan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sinkronisasi Pendaftar Master Sheet */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4 shadow-lg">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-400 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base">Sync Pendaftar Master</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Tarik pendaftar baru dari tab <strong className="text-slate-200">Pendaftaran Event</strong> di Google Spreadsheet Master. Pendaftar baru otomatis masuk database & slot G-BT disusun.
            </p>
          </div>

          <button
            onClick={handleSyncParticipants}
            disabled={syncingParticipants}
            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
          >
            <FileSpreadsheet className={`w-4 h-4 ${syncingParticipants ? "animate-spin" : ""}`} />
            <span>{syncingParticipants ? "Menyinkronkan..." : "Sinkronkan Pendaftar (1-Klik)"}</span>
          </button>
        </div>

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
