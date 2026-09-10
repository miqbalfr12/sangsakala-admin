"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Search,
  Filter,
  Edit2,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  X,
  Save,
} from "lucide-react";
import { toast } from "sonner";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [editingPart, setEditingPart] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    kontingen: "",
    whatsapp: "",
    asalSekolah: "",
  });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (search) query.set("q", search);
      if (selectedCat) query.set("categoryId", selectedCat);
      if (selectedStatus) query.set("status", selectedStatus);

      const [pRes, sRes] = await Promise.all([
        fetchApi(`/admin/participants?${query.toString()}`),
        fetchApi("/admin/stats"),
      ]);

      if (pRes.success) {
        setParticipants(pRes.participants || []);
      }
      if (sRes.success) {
        setCategories(sRes.categories || []);
      }
    } catch (err: any) {
      toast.error("Gagal mengambil data peserta");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCat, selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const openEditModal = (p: any) => {
    setEditingPart(p);
    setEditForm({
      name: p.name,
      kontingen: p.kontingen !== "-" ? p.kontingen : "",
      whatsapp: p.whatsapp !== "-" ? p.whatsapp : "",
      asalSekolah: p.sekolah !== "-" ? p.sekolah : "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPart) return;

    setSaving(true);
    try {
      const res = await fetchApi(`/admin/participants/${editingPart.id}`, {
        method: "PATCH",
        body: JSON.stringify(editForm),
      });

      if (res.success) {
        toast.success("Profil atlet berhasil diperbarui");
        setEditingPart(null);
        loadData();
      } else {
        toast.error(res.message || "Gagal menyimpan perubahan");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Manajemen Peserta</h1>
          <p className="text-sm text-slate-400">
            Daftar seluruh atlet terdaftar, status pembayaran, dan posisi bantalan kualifikasi
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Segarkan Data</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atlet, ID, klub, atau order ID..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
          />
        </form>

        <div className="flex items-center gap-2">
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-red-500"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-red-500"
          >
            <option value="">Semua Status</option>
            <option value="LUNAS">Lunas</option>
            <option value="PENDING">Pending</option>
            <option value="MENUNGGU_VALIDASI">Menunggu Validasi</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>
      </div>

      {/* Participants Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-4">ID Peserta</th>
                <th className="px-5 py-4">Nama Atlet</th>
                <th className="px-5 py-4">Klub / Kontingen</th>
                <th className="px-5 py-4">Kategori</th>
                <th className="px-5 py-4">G-BT</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Absen</th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    Memuat data atlet...
                  </td>
                </tr>
              ) : participants.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    Tidak ada data atlet yang sesuai.
                  </td>
                </tr>
              ) : (
                participants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-red-400">{p.uniqueId}</td>
                    <td className="px-5 py-4 font-semibold text-white">{p.name}</td>
                    <td className="px-5 py-4 text-slate-300">{p.kontingen}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {p.categories.map((c: any) => (
                          <span
                            key={c.pCatId}
                            className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-xs border border-slate-700 font-medium"
                          >
                            {c.categoryName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-xs">
                        {p.primaryGbt}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {p.primaryStatus === "LUNAS" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                          <CheckCircle className="w-3 h-3" />
                          <span>Lunas</span>
                        </span>
                      ) : p.primaryStatus === "MENUNGGU_VALIDASI" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                          <Clock className="w-3 h-3" />
                          <span>Validasi</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full border border-slate-700">
                          <span>{p.primaryStatus}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {p.primaryHadir ? (
                        <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                          Hadir
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">-</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => openEditModal(p)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700"
                        title="Edit Profil Atlet"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editingPart && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <button
              onClick={() => setEditingPart(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-white mb-1">Edit Biodata Atlet</h2>
            <p className="text-xs text-slate-400 mb-6 font-mono">
              {editingPart.uniqueId} — {editingPart.name}
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Klub / Kontingen</label>
                <input
                  type="text"
                  value={editForm.kontingen}
                  onChange={(e) => setEditForm({ ...editForm, kontingen: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nomor WhatsApp</label>
                <input
                  type="text"
                  value={editForm.whatsapp}
                  onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Asal Sekolah</label>
                <input
                  type="text"
                  value={editForm.asalSekolah}
                  onChange={(e) => setEditForm({ ...editForm, asalSekolah: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingPart(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
