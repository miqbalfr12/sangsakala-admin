"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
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
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Tag,
  UserCheck,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";

type SortField = "regNum" | "uniqueId" | "name" | "kontingen" | "category" | "gbt" | "status" | "absen";
type SortDirection = "asc" | "desc";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);

  // Sorting State
  const [sortField, setSortField] = useState<SortField>("regNum");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Edit Modal State
  const [editingPart, setEditingPart] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    gender: "L",
    birthDate: "",
    nisn: "",
    kontingen: "",
    whatsapp: "",
    email: "",
    asalSekolah: "",
    provinsi: "",
    kabupatenKota: "",
    status: "LUNAS",
    hadir: false,
  });
  const [selectedNewCat, setSelectedNewCat] = useState("");
  const [saving, setSaving] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [removingCatId, setRemovingCatId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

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

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Sorted data using useMemo
  const sortedParticipants = useMemo(() => {
    const list = [...participants];
    list.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "regNum":
          comparison = (a.regNum ?? 0) - (b.regNum ?? 0);
          break;
        case "uniqueId":
          comparison = (a.uniqueId || "").localeCompare(b.uniqueId || "");
          break;
        case "name":
          comparison = (a.name || "").localeCompare(b.name || "");
          break;
        case "kontingen":
          comparison = (a.kontingen || "").localeCompare(b.kontingen || "");
          break;
        case "category": {
          const catA = a.categories?.[0]?.categoryName || "";
          const catB = b.categories?.[0]?.categoryName || "";
          comparison = catA.localeCompare(catB);
          break;
        }
        case "gbt": {
          const gbtA = a.primaryGbt || "";
          const gbtB = b.primaryGbt || "";
          if (gbtA === "-" && gbtB !== "-") comparison = 1;
          else if (gbtA !== "-" && gbtB === "-") comparison = -1;
          else comparison = gbtA.localeCompare(gbtB, undefined, { numeric: true });
          break;
        }
        case "status":
          comparison = (a.primaryStatus || "").localeCompare(b.primaryStatus || "");
          break;
        case "absen":
          comparison = (a.primaryHadir ? 1 : 0) - (b.primaryHadir ? 1 : 0);
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return list;
  }, [participants, sortField, sortDirection]);

  const openEditModal = (p: any) => {
    setEditingPart(p);
    setEditForm({
      name: p.name || "",
      gender: p.gender || "L",
      birthDate: p.birthDate ? p.birthDate.split("T")[0] : "",
      nisn: (p.nisn && p.nisn !== "-") ? p.nisn : (p.nisn === "-" ? "-" : ""),
      kontingen: p.kontingen !== "-" ? p.kontingen : "",
      whatsapp: p.whatsapp !== "-" ? p.whatsapp : "",
      email: p.email !== "-" ? p.email : "",
      asalSekolah: (p.sekolah && p.sekolah !== "-") ? p.sekolah : (p.asalSekolah && p.asalSekolah !== "-" ? p.asalSekolah : ""),
      provinsi: p.provinsi !== "-" ? p.provinsi : "",
      kabupatenKota: p.kabupatenKota !== "-" ? p.kabupatenKota : "",
      status: p.primaryStatus || "LUNAS",
      hadir: p.primaryHadir || false,
    });
    setSelectedNewCat("");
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

  const handleAddCategory = async () => {
    if (!editingPart || !selectedNewCat) return;
    setAddingCat(true);
    try {
      const res = await fetchApi(`/admin/participants/${editingPart.id}/categories`, {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedNewCat,
          paymentStatus: editForm.status,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        // Refresh local categories inside modal
        const targetCat = categories.find((c) => c.id === selectedNewCat);
        if (targetCat) {
          setEditingPart({
            ...editingPart,
            categories: [
              ...(editingPart.categories || []),
              {
                pCatId: `new-${Date.now()}`,
                categoryId: targetCat.id,
                categoryName: targetCat.name,
                categorySlug: targetCat.slug,
                paymentStatus: editForm.status,
                hadir: editForm.hadir,
                gbtLabel: "-",
              },
            ],
          });
        }
        setSelectedNewCat("");
        loadData();
      } else {
        toast.error(res.message || "Gagal menambahkan kategori");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan");
    } finally {
      setAddingCat(false);
    }
  };

  const handleRemoveCategory = async (catId: string, catName: string) => {
    if (!editingPart) return;
    if (!confirm(`Hapus kategori "${catName}" dari peserta ${editingPart.name}?`)) return;

    setRemovingCatId(catId);
    try {
      const res = await fetchApi(`/admin/participants/${editingPart.id}/categories/${catId}`, {
        method: "DELETE",
      });

      if (res.success) {
        toast.success(res.message);
        setEditingPart({
          ...editingPart,
          categories: (editingPart.categories || []).filter((c: any) => c.categoryId !== catId),
        });
        loadData();
      } else {
        toast.error(res.message || "Gagal menghapus kategori");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan");
    } finally {
      setRemovingCatId(null);
    }
  };

  const handleDeleteParticipant = async (p: any) => {
    if (!p) return;
    const confirmDelete = confirm(
      `⚠️ PERINGATAN: Apakah Anda yakin ingin MENGHAPUS PERMANEN peserta ini?\n\n` +
      `Nama: ${p.name}\n` +
      `ID Peserta: ${p.uniqueId}\n` +
      `Kontingen: ${p.kontingen || "-"}\n\n` +
      `Seluruh data pendaftaran kategori dan alokasi nomor G-BT peserta ini akan dihapus dari database. Lanjutkan?`
    );
    if (!confirmDelete) return;

    const toastId = toast.loading(`Menghapus peserta ${p.name}...`);
    try {
      const res = await fetchApi(`/admin/participants/${p.id}`, {
        method: "DELETE",
      });

      if (res.success) {
        toast.success(res.message || `Peserta ${p.name} berhasil dihapus!`, { id: toastId });
        if (editingPart?.id === p.id) {
          setEditingPart(null);
        }
        loadData();
      } else {
        toast.error(res.message || "Gagal menghapus peserta", { id: toastId });
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan saat menghapus peserta", { id: toastId });
    }
  };

  const handleSyncSpreadsheet = async () => {
    if (
      !confirm(
        "Tarik data pendaftar terbaru dari Google Spreadsheet ke database?\nData baru akan otomatis dimasukkan dan disusunkan nomor G-BT jika lunas."
      )
    ) {
      return;
    }

    setSyncing(true);
    const toastId = toast.loading("Sedang menyinkronkan data pendaftar dari Google Spreadsheet...");
    try {
      const res = await fetchApi("/admin/sync-participants", {
        method: "POST",
      });

      if (res.success) {
        toast.success(res.message || "Sinkronisasi berhasil!", { id: toastId, duration: 6000 });
        await loadData();
      } else {
        toast.error(res.message || "Gagal menyinkronkan data", { id: toastId });
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan saat sinkronisasi", { id: toastId });
    } finally {
      setSyncing(false);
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

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          <Link
            href="/category-sheet"
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
            title="Buka tampilan tabel spreadsheet per kategori beserta nilai 3-tahap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sheet per Kategori</span>
          </Link>

          <button
            onClick={handleSyncSpreadsheet}
            disabled={syncing || loading}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-lg shadow-emerald-950/30 transition-all cursor-pointer"
            title="Tarik pendaftar baru dari Google Spreadsheet Master ke Database"
          >
            <FileSpreadsheet className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Menyinkronkan..." : "Sync Spreadsheet"}</span>
          </button>

          <button
            onClick={loadData}
            disabled={loading || syncing}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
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
                <th className="px-4 py-4 w-16 text-center cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("regNum")}>
                  <div className="flex items-center justify-center gap-1">
                    <span>No.</span>
                    {sortField === "regNum" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("uniqueId")}>
                  <div className="flex items-center gap-1.5">
                    <span>ID Peserta</span>
                    {sortField === "uniqueId" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("name")}>
                  <div className="flex items-center gap-1.5">
                    <span>Nama Atlet</span>
                    {sortField === "name" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("kontingen")}>
                  <div className="flex items-center gap-1.5">
                    <span>Klub / Kontingen</span>
                    {sortField === "kontingen" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("category")}>
                  <div className="flex items-center gap-1.5">
                    <span>Kategori</span>
                    {sortField === "category" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("gbt")}>
                  <div className="flex items-center gap-1.5">
                    <span>G-BT</span>
                    {sortField === "gbt" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("status")}>
                  <div className="flex items-center gap-1.5">
                    <span>Status</span>
                    {sortField === "status" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort("absen")}>
                  <div className="flex items-center gap-1.5">
                    <span>Absen</span>
                    {sortField === "absen" ? (
                      sortDirection === "asc" ? <ArrowUp className="w-3.5 h-3.5 text-red-400" /> : <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                </th>
                <th className="px-5 py-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-slate-500">
                    Memuat data atlet...
                  </td>
                </tr>
              ) : sortedParticipants.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-slate-500">
                    Tidak ada data atlet yang sesuai.
                  </td>
                </tr>
              ) : (
                sortedParticipants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-4 text-center font-mono text-slate-400 font-semibold text-xs">
                      {p.regNum}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-mono font-bold text-red-400">{p.uniqueId}</div>
                      {p.orderId && p.orderId !== "-" && (
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {p.orderId}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{p.name}</div>
                      {p.koordinatorName && p.koordinatorName !== "-" && (
                        <div className="text-xs text-slate-400 font-sans mt-0.5 flex items-center gap-1.5">
                          <span className="text-slate-500 font-medium">Koord:</span>
                          <span className="text-slate-300">{p.koordinatorName}</span>
                          {p.registrationType === "Kolektif" && (
                            <span className="text-[10px] bg-blue-900/50 text-blue-300 px-1.5 py-0.2 rounded border border-blue-700/40 font-medium">
                              Kolektif
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      <div>{p.kontingen}</div>
                      {p.sekolah && p.sekolah !== "-" && (
                        <div className="text-xs text-slate-400 font-sans mt-0.5">
                          Sekolah: {p.sekolah}
                        </div>
                      )}
                      {p.nisn && p.nisn !== "-" && (
                        <div className="text-[11px] font-mono text-blue-400 mt-0.5">
                          NISN: {p.nisn}
                        </div>
                      )}
                      {p.kabupatenKota && p.kabupatenKota !== "-" && (
                        <div className="text-xs text-slate-500 font-sans mt-0.5">
                          {p.kabupatenKota}{p.provinsi && p.provinsi !== "-" ? `, ${p.provinsi}` : ""}
                        </div>
                      )}
                    </td>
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
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700"
                          title="Full Edit Atlet & Kategori"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteParticipant(p)}
                          className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 hover:text-rose-200 transition-all border border-rose-800/60"
                          title="Hapus Peserta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Edit Modal */}
      {editingPart && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative my-8 space-y-5">
            <button
              onClick={() => setEditingPart(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-red-400" />
                <span>Full Edit Peserta & Kategori</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                {editingPart.uniqueId} — <strong className="text-slate-200">{editingPart.name}</strong>
              </p>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              {/* SECTION 1: BIODATA ATLET */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">1. Biodata Atlet</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Email</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Jenis Kelamin</label>
                    <select
                      value={editForm.gender}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    >
                      <option value="L">Laki-laki (L)</option>
                      <option value="P">Perempuan (P)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Tanggal Lahir</label>
                    <input
                      type="date"
                      value={editForm.birthDate}
                      onChange={(e) => setEditForm({ ...editForm, birthDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Asal Sekolah</label>
                    <input
                      type="text"
                      value={editForm.asalSekolah}
                      onChange={(e) => setEditForm({ ...editForm, asalSekolah: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="Contoh: SMA 1..."
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">NISN</label>
                    <input
                      type="text"
                      value={editForm.nisn}
                      onChange={(e) => setEditForm({ ...editForm, nisn: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="10 digit NISN atau -"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Klub / Kontingen</label>
                    <input
                      type="text"
                      value={editForm.kontingen}
                      onChange={(e) => setEditForm({ ...editForm, kontingen: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Nomor WhatsApp</label>
                    <input
                      type="text"
                      value={editForm.whatsapp}
                      onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Kabupaten / Kota</label>
                    <input
                      type="text"
                      value={editForm.kabupatenKota}
                      onChange={(e) => setEditForm({ ...editForm, kabupatenKota: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="Contoh: Purwakarta / Kab. Bandung"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Provinsi</label>
                    <input
                      type="text"
                      value={editForm.provinsi}
                      onChange={(e) => setEditForm({ ...editForm, provinsi: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="Contoh: Jawa Barat"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: MANAJEMEN KATEGORI YANG DIIKUTI */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    2. Kategori Perlombaan yang Diikuti
                  </h3>
                  <span className="text-[10px] text-slate-500">
                    {editingPart.categories?.length || 0} Kategori Aktif
                  </span>
                </div>

                {/* List Badges Kategori Saat Ini */}
                <div className="flex flex-wrap gap-2">
                  {editingPart.categories && editingPart.categories.length > 0 ? (
                    editingPart.categories.map((c: any) => (
                      <div
                        key={c.categoryId || c.pCatId}
                        className="flex items-center gap-2 bg-slate-900 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs"
                      >
                        <Tag className="w-3 h-3 text-red-400" />
                        <span className="font-semibold text-white">{c.categoryName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({c.paymentStatus})</span>
                        <button
                          type="button"
                          disabled={removingCatId === c.categoryId}
                          onClick={() => handleRemoveCategory(c.categoryId, c.categoryName)}
                          className="text-slate-400 hover:text-red-400 hover:bg-red-500/10 p-1 rounded transition-colors ml-1"
                          title={`Hapus dari ${c.categoryName}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-500 italic">Belum terdaftar di kategori apapun.</span>
                  )}
                </div>

                {/* Form Tambah Kategori Baru */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
                  <select
                    value={selectedNewCat}
                    onChange={(e) => setSelectedNewCat(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">-- Tambah ke Kategori Lain --</option>
                    {categories
                      .filter((c) => !editingPart.categories?.some((ec: any) => ec.categoryId === c.id))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.isOfficial ? "(Official)" : ""}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    disabled={!selectedNewCat || addingCat}
                    onClick={handleAddCategory}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{addingCat ? "Menambah..." : "Tambah Kategori"}</span>
                  </button>
                </div>
              </div>

              {/* SECTION 3: STATUS PEMBAYARAN & ABSEN */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  3. Status Pembayaran & Kehadiran
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Status Pembayaran</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    >
                      <option value="LUNAS">LUNAS</option>
                      <option value="PENDING">PENDING</option>
                      <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                      <option value="DITOLAK">DITOLAK</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Status Absensi Lapangan</label>
                    <div className="flex items-center gap-3 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.hadir}
                          onChange={(e) => setEditForm({ ...editForm, hadir: e.target.checked })}
                          className="rounded border-slate-700 text-red-600 focus:ring-red-500 w-4 h-4"
                        />
                        <span className="text-slate-200 font-semibold">Tandai Sudah Hadir (Absen)</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="pt-3 flex items-center justify-between gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => handleDeleteParticipant(editingPart)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-200 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Peserta</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingPart(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Menyimpan..." : "Simpan Seluruh Perubahan"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
