"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import {
  LogOut,
  Users,
  UserPlus,
  Search,
  Filter,
  RefreshCw,
  Edit2,
  Trash2,
  KeyRound,
  Shield,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  X,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  UserCheck,
  Radio,
  FileCheck2,
} from "lucide-react";
import { toast } from "sonner";

interface PanitiaUser {
  id: string;
  name: string;
  role: string;
  status: "active" | "inactive";
  createdAt: string;
}

const ROLE_CONFIG: Record<
  string,
  { label: string; badge: string; desc: string; icon: any }
> = {
  master: {
    label: "Master Admin",
    badge: "bg-purple-900/40 text-purple-300 border-purple-700/60",
    desc: "Akses penuh seluruh sistem & konfigurasi",
    icon: ShieldCheck,
  },
  admin: {
    label: "Administrator",
    badge: "bg-rose-900/40 text-rose-300 border-rose-700/60",
    desc: "Manajemen peserta, skor, & monitoring",
    icon: Shield,
  },
  runner_admin: {
    label: "Runner Admin (Koreksi)",
    badge: "bg-amber-900/60 text-amber-200 border-amber-500/80 animate-pulse font-bold",
    desc: "Petugas koreksi rambahan khusus (Bypass controller)",
    icon: ShieldAlert,
  },
  runner: {
    label: "Runner Lapangan",
    badge: "bg-blue-900/40 text-blue-300 border-blue-700/60",
    desc: "Petugas foto bantalan & pengirim berkas fisik",
    icon: Radio,
  },
  "data-entry": {
    label: "Data Entry",
    badge: "bg-amber-900/40 text-amber-300 border-amber-700/60",
    desc: "Petugas input angka skor per rambahan",
    icon: KeyRound,
  },
  absen: {
    label: "Petugas Absen",
    badge: "bg-emerald-900/40 text-emerald-300 border-emerald-700/60",
    desc: "Petugas pemindaian QR & kehadiran atlet",
    icon: UserCheck,
  },
  validasi: {
    label: "Validasi Bayar",
    badge: "bg-cyan-900/40 text-cyan-300 border-cyan-700/60",
    desc: "Pemeriksa bukti transfer pembayaran registrasi",
    icon: FileCheck2,
  },
};

const ALL_ROLES = ["master", "admin", "runner_admin", "runner", "data-entry", "absen", "validasi"];

export default function PanitiaUsersPage() {
  const [users, setUsers] = useState<PanitiaUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<PanitiaUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<PanitiaUser | null>(null);

  // Form States
  const [formData, setFormData] = useState({
    name: "",
    role: "runner",
    status: "active" as "active" | "inactive",
    pin: "",
  });
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handleForceLogoutAll = async () => {
    if (!confirm("PERINGATAN KEAMANAN:\n\nApakah Anda yakin ingin me-reset dan mengeluarkan (FORCE LOGOUT) seluruh sesi petugas panitia?\n\nSemua petugas lapangan yang sedang login harus memasukkan PIN ulang.")) {
      return;
    }
    setLoggingOutAll(true);
    try {
      const res = await fetchApi("/admin/force-logout-all", { method: "POST" });
      if (res.success) {
        toast.success(res.message || "Seluruh sesi panitia berhasil dikeluarkan!");
      } else {
        toast.error(res.message || "Gagal memproses force logout");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoggingOutAll(false);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (search.trim()) query.set("q", search.trim());
      if (roleFilter !== "all") query.set("role", roleFilter);
      if (statusFilter !== "all") query.set("status", statusFilter);

      const res = await fetchApi(`/admin/users?${query.toString()}`);
      if (res.success) {
        setUsers(res.users || []);
      } else {
        toast.error(res.message || "Gagal memuat data panitia");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan saat memuat data panitia");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  // Quick stats
  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "active").length;
    const lapangan = users.filter((u) =>
      ["runner", "data-entry", "absen"].includes(u.role)
    ).length;
    const admins = users.filter((u) => ["master", "admin"].includes(u.role)).length;
    return { total, active, lapangan, admins };
  }, [users]);

  // Open Add Modal
  const openAddModal = () => {
    setFormData({
      name: "",
      role: "runner",
      status: "active",
      pin: "",
    });
    setShowPin(false);
    setShowAddModal(true);
  };

  // Open Edit Modal
  const openEditModal = (user: PanitiaUser) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      role: user.role,
      status: user.status,
      pin: "", // optional on edit
    });
    setShowPin(false);
  };

  // Handle Save (Add / Edit)
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Nama panitia wajib diisi");
      return;
    }

    if (!editingUser && (!formData.pin || formData.pin.trim().length < 4)) {
      toast.error("PIN akses wajib diisi minimal 4 karakter/angka");
      return;
    }

    if (editingUser && formData.pin && formData.pin.trim().length < 4) {
      toast.error("PIN baru minimal harus 4 karakter/angka");
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        // Edit User
        const payload: any = {
          name: formData.name.trim(),
          role: formData.role,
          status: formData.status,
        };
        if (formData.pin.trim()) {
          payload.pin = formData.pin.trim();
        }

        const res = await fetchApi(`/admin/users/${editingUser.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        if (res.success) {
          toast.success(res.message || "User panitia berhasil diperbarui");
          setEditingUser(null);
          loadUsers();
        } else {
          toast.error(res.message || "Gagal memperbarui user panitia");
        }
      } else {
        // Create User
        const payload = {
          name: formData.name.trim(),
          role: formData.role,
          status: formData.status,
          pin: formData.pin.trim(),
        };

        const res = await fetchApi("/admin/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        if (res.success) {
          toast.success(res.message || "User panitia berhasil ditambahkan");
          setShowAddModal(false);
          loadUsers();
        } else {
          toast.error(res.message || "Gagal menambahkan user panitia");
        }
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete
  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    setSubmitting(true);
    try {
      const res = await fetchApi(`/admin/users/${deletingUser.id}`, {
        method: "DELETE",
      });

      if (res.success) {
        toast.success(res.message || "User panitia berhasil dihapus");
        setDeletingUser(null);
        loadUsers();
      } else {
        toast.error(res.message || "Gagal menghapus user panitia");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan saat menghapus user");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <UserCheck className="w-7 h-7 text-red-500" />
            Manajemen User Panitia
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Kelola akun, hak akses role lapangan (Runner, Data Entry, Absen, Validasi), dan reset PIN panitia
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            onClick={handleForceLogoutAll}
            disabled={loggingOutAll}
            className="flex items-center gap-2 bg-red-950/50 hover:bg-red-900/80 border border-red-700/50 text-red-200 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
            title="Keluarkan seluruh sesi login panitia seketika"
          >
            <LogOut className={`w-4 h-4 ${loggingOutAll ? "animate-spin" : ""}`} />
            <span>{loggingOutAll ? "Memproses..." : "Force Logout All"}</span>
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-lg shadow-red-950/40 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Panitia</span>
          </button>
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Panitia</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats.total}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Seluruh akun terdaftar</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-400">Panitia Aktif</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-300 mt-2">{stats.active}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Dapat login dengan PIN</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-400">Petugas Lapangan</span>
            <Radio className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-300 mt-2">{stats.lapangan}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Runner, Entry, Absen</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-purple-400">Admin & Master</span>
            <ShieldCheck className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-purple-300 mt-2">{stats.admins}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Hak akses dashboard admin</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Cari nama panitia atau role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          {/* Role Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500 shrink-0" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Semua Role</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_CONFIG[r]?.label || r}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-red-500 transition-colors"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 px-4 py-2 rounded-lg text-sm font-medium border border-slate-700 transition-all cursor-pointer"
            title="Muat ulang data panitia"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </form>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/80 text-xs uppercase text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="px-5 py-4 text-center w-16">No.</th>
                <th className="px-5 py-4">Nama Panitia</th>
                <th className="px-5 py-4">Role & Hak Akses</th>
                <th className="px-5 py-4 text-center">Status</th>
                <th className="px-5 py-4">Waktu Dibuat</th>
                <th className="px-5 py-4 text-center w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-6 h-6 animate-spin text-red-500" />
                      <span>Memuat data user panitia...</span>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                    <span>Tidak ada user panitia yang sesuai kriteria.</span>
                  </td>
                </tr>
              ) : (
                users.map((user, idx) => {
                  const roleMeta = ROLE_CONFIG[user.role] || {
                    label: user.role,
                    badge: "bg-slate-800 text-slate-300 border-slate-700",
                    desc: "Role Khusus",
                    icon: Shield,
                  };
                  const RoleIcon = roleMeta.icon;

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-5 py-4 text-center font-mono text-slate-400 text-xs">
                        {idx + 1}
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-white text-base">
                          {user.name}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          ID: {user.id.slice(0, 8)}...
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${roleMeta.badge}`}
                          >
                            <RoleIcon className="w-3.5 h-3.5" />
                            {roleMeta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                          {roleMeta.desc}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-center">
                        {user.status === "active" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                            <CheckCircle2 className="w-3 h-3" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-400 border border-slate-700">
                            <XCircle className="w-3 h-3" />
                            Nonaktif
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-400">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditModal(user)}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="Edit User & Reset PIN"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingUser(user)}
                            className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                            title="Hapus User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================== */}
      {/* MODAL: TAMBAH USER / EDIT USER */}
      {/* ========================================== */}
      {(showAddModal || editingUser) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-400">
                  {editingUser ? (
                    <Edit2 className="w-5 h-5" />
                  ) : (
                    <UserPlus className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingUser ? "Edit User Panitia" : "Tambah User Panitia Baru"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {editingUser
                      ? "Perbarui role, status, atau atur ulang PIN akses"
                      : "Buat akun petugas baru untuk akses modul operasional"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditingUser(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {/* Nama Panitia */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Nama Lengkap Panitia *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Muhammad Iqbal (Runner)"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Role & Hak Akses *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_CONFIG[r]?.label || r} - {ROLE_CONFIG[r]?.desc}
                    </option>
                  ))}
                </select>
                <div className="mt-2 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs text-slate-400">
                  <span className="text-slate-200 font-semibold">Tugas Role: </span>
                  {ROLE_CONFIG[formData.role]?.desc}
                </div>
              </div>

              {/* Status Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Status Akun
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, status: "active" })
                    }
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      formData.status === "active"
                        ? "bg-emerald-950/60 text-emerald-300 border-emerald-600/80 shadow-sm shadow-emerald-900/30"
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800/40"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Aktif (Bisa Login)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, status: "inactive" })
                    }
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      formData.status === "inactive"
                        ? "bg-rose-950/60 text-rose-300 border-rose-600/80 shadow-sm shadow-rose-900/30"
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800/40"
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-400" />
                    <span>Nonaktif (Blokir)</span>
                  </button>
                </div>
              </div>

              {/* PIN Akses */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  {editingUser ? "Ganti PIN Akses (Opsional)" : "PIN Akses Masuk *"}
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPin ? "text" : "password"}
                    placeholder={
                      editingUser
                        ? "Biarkan kosong jika tidak ingin mengubah PIN"
                        : "Minimal 4 karakter / angka (contoh: 1234)"
                    }
                    value={formData.pin}
                    onChange={(e) =>
                      setFormData({ ...formData, pin: e.target.value })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                    title={showPin ? "Sembunyikan PIN" : "Lihat PIN"}
                  >
                    {showPin ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {editingUser
                    ? "Masukkan PIN baru jika panitia lupa kode masuknya."
                    : "PIN digunakan panitia untuk verifikasi login operasional."}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingUser(null);
                  }}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white shadow-lg shadow-red-950/50 transition-all cursor-pointer"
                >
                  {submitting
                    ? "Menyimpan..."
                    : editingUser
                    ? "Simpan Perubahan"
                    : "Tambah Panitia"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODAL: KONFIRMASI HAPUS USER */}
      {/* ========================================== */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold text-white">Hapus Akun Panitia?</h3>
              <p className="text-xs text-slate-400 mt-1">
                Apakah Anda yakin ingin menghapus akun panitia ini secara permanen dari database?
              </p>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-sm">
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Nama Panitia:</span>
                <span className="font-semibold text-white">{deletingUser.name}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Role:</span>
                <span className="font-semibold text-red-400 uppercase">
                  {deletingUser.role}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Status:</span>
                <span
                  className={`font-semibold ${
                    deletingUser.status === "active"
                      ? "text-emerald-400"
                      : "text-slate-400"
                  }`}
                >
                  {deletingUser.status === "active" ? "Aktif" : "Nonaktif"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                disabled={submitting}
                className="w-1/2 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={submitting}
                className="w-1/2 py-2.5 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white shadow-lg shadow-red-950/50 transition-all cursor-pointer"
              >
                {submitting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
