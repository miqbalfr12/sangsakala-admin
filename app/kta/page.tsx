"use client";

import { useState, useEffect } from "react";
import AuthGuard from "@/components/AuthGuard";
import { fetchApi } from "@/lib/api";
import { 
  ShieldCheck, 
  Search, 
  UserCheck, 
  AlertTriangle, 
  XCircle, 
  CheckCircle2, 
  Plus, 
  Clock, 
  Filter, 
  Check, 
  X, 
  ShieldAlert,
  Edit,
  ExternalLink,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { toast } from "sonner";

interface KtaMember {
  id: string;
  ktaNumber: string | null;
  name: string;
  email: string | null;
  whatsapp: string | null;
  kontingen: string | null;
  provinsi: string | null;
  kabupatenKota: string | null;
  validFrom: string | null;
  validUntil: string | null;
  memberRole: string;
  status: string;
  approvedBy: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

const STATUS_TABS = [
  { key: "ALL", label: "Semua Anggota" },
  { key: "DALAM_PENGAJUAN", label: "Dalam Pengajuan", countBadge: "bg-amber-500/20 text-amber-400" },
  { key: "ACTIVE", label: "Aktif", countBadge: "bg-emerald-500/20 text-emerald-400" },
  { key: "EXPIRED", label: "Expired", countBadge: "bg-red-500/20 text-red-400" },
  { key: "PENDING_PAYMENT", label: "Menunggu Bayar", countBadge: "bg-slate-500/20 text-slate-400" },
];

export default function KtaManagementPage() {
  const [members, setMembers] = useState<KtaMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>({ total: 0, totalPages: 1, summary: [] });

  // Modal State
  const [activeModalMember, setActiveModalMember] = useState<KtaMember | null>(null);
  const [modalType, setModalType] = useState<"activate" | "reject" | "create" | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Inputs
  const [activateForm, setActivateForm] = useState({
    ktaNumber: "",
    validFrom: new Date().toISOString().split("T")[0],
    validUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split("T")[0],
    memberRole: "ANGGOTA",
  });
  const [rejectReason, setRejectReason] = useState("");
  const [createForm, setCreateForm] = useState({
    name: "",
    ktaNumber: "",
    whatsapp: "",
    email: "",
    kontingen: "",
    memberRole: "ANGGOTA",
    validUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split("T")[0],
    status: "ACTIVE",
  });

  const loadMembers = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (currentTab !== "ALL") q.set("status", currentTab);
      if (search.trim()) q.set("search", search.trim());
      q.set("page", page.toString());
      q.set("limit", "20");

      const res = await fetchApi(`/kta/admin/list?${q.toString()}`);
      if (res.success) {
        setMembers(res.data);
        setMeta(res.meta);
      }
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat data anggota KTA");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [currentTab, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadMembers();
  };

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalMember) return;
    if (!activateForm.ktaNumber.trim()) {
      toast.error("Nomor KTA resmi dari pusat wajib diisi.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetchApi(`/kta/admin/${activeModalMember.id}/activate`, {
        method: "PATCH",
        body: JSON.stringify(activateForm),
      });

      if (res.success) {
        toast.success(res.message || "KTA berhasil diaktifkan!");
        setModalType(null);
        setActiveModalMember(null);
        loadMembers();
      } else {
        toast.error(res.message || "Gagal mengaktifkan KTA");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalMember) return;

    setActionLoading(true);
    try {
      const res = await fetchApi(`/kta/admin/${activeModalMember.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ reason: rejectReason }),
      });

      if (res.success) {
        toast.success(res.message || "Permohonan KTA ditolak");
        setModalType(null);
        setActiveModalMember(null);
        loadMembers();
      } else {
        toast.error(res.message || "Gagal menolak KTA");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) {
      toast.error("Nama anggota wajib diisi");
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetchApi(`/kta/admin/create`, {
        method: "POST",
        body: JSON.stringify(createForm),
      });

      if (res.success) {
        toast.success(`Anggota ${res.data.name} berhasil ditambahkan!`);
        setModalType(null);
        loadMembers();
      } else {
        toast.error(res.message || "Gagal menambahkan anggota");
      }
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AuthGuard>
      <div className="p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-red-500 font-bold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>FESPATI GARUT // KTA CONTROL PANEL</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Manajemen Anggota & KTA Resmi
            </h1>
            <p className="text-slate-400 text-xs mt-1">
              Validasi permohonan keanggotaan, input nomor KTA resmi dari Pengurus Pusat, dan pantau masa aktif atlet.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setModalType("create");
              }}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-medium flex items-center gap-2 transition-colors shadow-lg shadow-red-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Anggota Manual</span>
            </button>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800">
          {STATUS_TABS.map((t) => {
            const isSelected = currentTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => {
                  setCurrentTab(t.key);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                  isSelected
                    ? "bg-slate-800 text-white border border-slate-700 shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                }`}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, nomor KTA, atau klub anggota..."
              className="w-full bg-slate-900 border border-slate-800 text-white pl-9 pr-4 py-2.5 rounded-lg text-xs outline-none focus:border-red-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition-colors"
          >
            Cari
          </button>
        </form>

        {/* Members Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/50 text-slate-400 font-mono uppercase text-[11px]">
                  <th className="py-3 px-4">Nama Anggota</th>
                  <th className="py-3 px-4">No. KTA Resmi</th>
                  <th className="py-3 px-4">Klub / Afiliasi</th>
                  <th className="py-3 px-4">WhatsApp / Kontak</th>
                  <th className="py-3 px-4">Masa Berlaku</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                      Memuat data anggota KTA...
                    </td>
                  </tr>
                ) : members.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                      Tidak ada anggota ditemukan untuk filter ini.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => {
                    const isUnderReview = m.status === "DALAM_PENGAJUAN";
                    const isActive = m.status === "ACTIVE";
                    const isExpired = m.status === "EXPIRED";

                    return (
                      <tr key={m.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-white">{m.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono uppercase">
                            Role: {m.memberRole}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-medium">
                          {m.ktaNumber ? (
                            <span className="text-red-400 font-bold">{m.ktaNumber}</span>
                          ) : (
                            <span className="text-slate-500 italic">Belum terbit</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          {m.kontingen || "-"}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-400">
                          {m.whatsapp || m.email || "-"}
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {m.validUntil ? (
                            <span className={isActive ? "text-emerald-400" : "text-amber-400"}>
                              s/d {m.validUntil}
                            </span>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              isActive
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : isUnderReview
                                ? "bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse"
                                : isExpired
                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                : "bg-slate-700/30 text-slate-400 border border-slate-700"
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {(isUnderReview || isExpired || !isActive) && (
                              <button
                                onClick={() => {
                                  setActiveModalMember(m);
                                  setActivateForm({
                                    ktaNumber: m.ktaNumber || "",
                                    validFrom: new Date().toISOString().split("T")[0],
                                    validUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split("T")[0],
                                    memberRole: m.memberRole || "ANGGOTA",
                                  });
                                  setModalType("activate");
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-medium flex items-center gap-1 transition-colors"
                                title="Aktifkan KTA"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Aktifkan</span>
                              </button>
                            )}

                            {isUnderReview && (
                              <button
                                onClick={() => {
                                  setActiveModalMember(m);
                                  setRejectReason("");
                                  setModalType("reject");
                                }}
                                className="px-2.5 py-1 bg-red-600/20 hover:bg-red-600/40 text-red-300 rounded text-[11px] font-medium transition-colors"
                                title="Tolak Permohonan"
                              >
                                Tolak
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
            <div>
              Total: <strong className="text-white">{meta.total}</strong> anggota
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span>
                Halaman {page} dari {meta.totalPages || 1}
              </span>
              <button
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Modal: Aktivasi KTA */}
        {modalType === "activate" && activeModalMember && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span>Aktivasi KTA Resmi</span>
                </h3>
                <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="text-xs text-slate-300 bg-slate-800/40 p-3 rounded border border-slate-700/50">
                Nama Anggota: <strong className="text-white">{activeModalMember.name}</strong>
                <br />
                Klub / Utusan: {activeModalMember.kontingen || "-"}
              </div>

              <form onSubmit={handleActivateSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">
                    Nomor KTA Resmi (dari FESPATI Pusat): *
                  </label>
                  <input
                    type="text"
                    required
                    value={activateForm.ktaNumber}
                    onChange={(e) => setActivateForm({ ...activateForm, ktaNumber: e.target.value })}
                    placeholder="Contoh: 2011502345"
                    className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs font-mono outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Tanggal Mulai:</label>
                    <input
                      type="date"
                      value={activateForm.validFrom}
                      onChange={(e) => setActivateForm({ ...activateForm, validFrom: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs font-mono outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Masa Berlaku S/D:</label>
                    <input
                      type="date"
                      value={activateForm.validUntil}
                      onChange={(e) => setActivateForm({ ...activateForm, validUntil: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs font-mono outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Peran Anggota:</label>
                  <select
                    value={activateForm.memberRole}
                    onChange={(e) => setActivateForm({ ...activateForm, memberRole: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs outline-none focus:border-emerald-500"
                  >
                    <option value="ANGGOTA">Anggota Biasa (1 Tahun)</option>
                    <option value="KETUA">Ketua (Bisa &gt; 1 Tahun)</option>
                    <option value="SEKRETARIS_UMUM">Sekretaris Umum (Bisa &gt; 1 Tahun)</option>
                    <option value="PENGURUS">Pengurus Lainnya</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-medium"
                  >
                    {actionLoading ? "Menyimpan..." : "Aktifkan KTA Sekarang"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Tolak Permohonan */}
        {modalType === "reject" && activeModalMember && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <span>Tolak Permohonan KTA</span>
              </h3>
              <p className="text-xs text-slate-400">
                Tolak permohonan KTA atas nama <strong className="text-white">{activeModalMember.name}</strong>.
              </p>
              <form onSubmit={handleRejectSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Alasan Penolakan:</label>
                  <textarea
                    rows={3}
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Contoh: Berkas foto atau identitas tidak sesuai regulasi pusat..."
                    className="w-full bg-slate-950 border border-slate-800 text-white p-3 rounded text-xs font-mono outline-none focus:border-red-500"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded text-xs font-medium"
                  >
                    {actionLoading ? "Menyimpan..." : "Tolak Permohonan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Tambah Manual */}
        {modalType === "create" && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-red-500" />
                  <span>Tambah Anggota Manual</span>
                </h3>
                <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Nama Lengkap: *</label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="Nama anggota..."
                    className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Nomor KTA Resmi (Opsional):</label>
                  <input
                    type="text"
                    value={createForm.ktaNumber}
                    onChange={(e) => setCreateForm({ ...createForm, ktaNumber: e.target.value })}
                    placeholder="Nomor KTA jika sudah ada..."
                    className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs font-mono outline-none focus:border-red-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Nomor WhatsApp:</label>
                    <input
                      type="tel"
                      value={createForm.whatsapp}
                      onChange={(e) => setCreateForm({ ...createForm, whatsapp: e.target.value })}
                      placeholder="08123456789"
                      className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Klub / Utusan:</label>
                    <input
                      type="text"
                      value={createForm.kontingen}
                      onChange={(e) => setCreateForm({ ...createForm, kontingen: e.target.value })}
                      placeholder="Nama klub..."
                      className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Status Keanggotaan:</label>
                    <select
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs outline-none focus:border-red-500"
                    >
                      <option value="ACTIVE">ACTIVE (Aktif)</option>
                      <option value="DALAM_PENGAJUAN">DALAM_PENGAJUAN</option>
                      <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Masa Berlaku S/D:</label>
                    <input
                      type="date"
                      value={createForm.validUntil}
                      onChange={(e) => setCreateForm({ ...createForm, validUntil: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 text-white px-3 py-2 rounded text-xs font-mono outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded text-xs font-medium"
                  >
                    {actionLoading ? "Menyimpan..." : "Tambah Anggota"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
