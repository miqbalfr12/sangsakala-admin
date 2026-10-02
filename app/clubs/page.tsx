"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Shield, Plus, Edit2, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface Club {
  id: string;
  name: string;
  skNumber: string | null;
  status: string;
}

export default function ClubsPage() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  
  const [formData, setFormData] = useState({ name: "", skNumber: "", status: "ACTIVE" });

  const loadClubs = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi("/admin/clubs");
      if (res.success) setClubs(res.data);
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat data klub");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClubs();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingClub) {
        const res = await fetchApi(`/admin/clubs/${editingClub.id}`, {
          method: "PATCH",
          body: JSON.stringify(formData)
        });
        if (res.success) toast.success("Klub berhasil diubah");
      } else {
        const res = await fetchApi("/admin/clubs", {
          method: "POST",
          body: JSON.stringify(formData)
        });
        if (res.success) toast.success("Klub berhasil ditambah");
      }
      setShowModal(false);
      loadClubs();
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Yakin ingin menghapus klub ${name}?`)) return;
    try {
      await fetchApi(`/admin/clubs/${id}`, { method: "DELETE" });
      toast.success("Klub dihapus");
      loadClubs();
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus");
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-[#1E293B] p-6 border border-slate-700/50 shadow-lg">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-indigo-400" /> Manajemen Klub FESPATI
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-mono">Master Data Klub untuk Pendaftaran KTA</p>
        </div>
        <div className="flex gap-3">
          <button onClick={loadClubs} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 flex items-center gap-2 text-sm font-medium transition-colors">
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button 
            onClick={() => { setEditingClub(null); setFormData({name: "", skNumber: "", status: "ACTIVE"}); setShowModal(true); }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 flex items-center gap-2 text-sm font-medium transition-colors shadow-lg shadow-indigo-900/20"
          >
            <Plus className="w-4 h-4" /> Tambah Klub
          </button>
        </div>
      </div>

      <div className="bg-[#1E293B] border border-slate-700/50 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase bg-slate-800 text-slate-400 font-mono">
              <tr>
                <th className="px-6 py-4">Nama Klub</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">No. SK</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {clubs.map(c => (
                <tr key={c.id} className="border-b border-slate-700 hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{c.name}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-bold font-mono ${c.status === "ACTIVE" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-red-500/20 text-red-400 border border-red-500/30"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-400">{c.skNumber || "-"}</td>
                  <td className="px-6 py-4 flex gap-2 justify-end">
                    <button onClick={() => { setEditingClub(c); setFormData({name: c.name, skNumber: c.skNumber || "", status: c.status}); setShowModal(true); }} className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-400/10 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(c.id, c.name)} className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {clubs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500 font-mono">Tidak ada data klub.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#1E293B] border border-slate-700 max-w-md w-full shadow-2xl">
            <div className="p-6 border-b border-slate-700 flex justify-between items-center">
              <h3 className="text-lg font-bold text-white font-mono">
                {editingClub ? "Edit Klub" : "Tambah Klub Baru"}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-mono text-slate-400 mb-2">Nama Klub</label>
                <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-900 border border-slate-700 text-white px-4 py-2 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-mono text-sm" placeholder="Contoh: SCOUT ARCHERY" />
              </div>
              <div>
                <label className="block text-sm font-mono text-slate-400 mb-2">No. SK / Pengesahan</label>
                <input type="text" value={formData.skNumber} onChange={e => setFormData({...formData, skNumber: e.target.value})} className="w-full bg-slate-900 border border-slate-700 text-white px-4 py-2 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-mono text-sm" placeholder="Kosongkan jika belum ada" />
              </div>
              <div>
                <label className="block text-sm font-mono text-slate-400 mb-2">Status Klub</label>
                <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full bg-slate-900 border border-slate-700 text-white px-4 py-2 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-mono text-sm">
                  <option value="ACTIVE">ACTIVE - Bisa Buat KTA</option>
                  <option value="INACTIVE">INACTIVE - KTA Diblokir</option>
                </select>
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors text-sm font-medium">Batal</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-900/20 text-sm font-medium">Simpan Klub</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
