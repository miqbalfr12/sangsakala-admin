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
  UserPlus,
  User,
  Users,
  Layers,
  FileSpreadsheet,
  Eye,
  Camera,
  Upload,
  ExternalLink,
  ImageIcon,
  Gift,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

type SortField = "regNum" | "uniqueId" | "name" | "kontingen" | "category" | "gbt" | "status" | "absen";
type SortDirection = "asc" | "desc";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [ordersSummary, setOrdersSummary] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [eventSlug, setEventSlug] = useState<string>(
    process.env.NEXT_PUBLIC_EVENT_SLUG || "scoring-day-selekcab-garut-2026"
  );
  const [eventName, setEventName] = useState<string>("");

  const getScoreViewerBaseUrl = () => {
    const slug = eventSlug || process.env.NEXT_PUBLIC_EVENT_SLUG || "scoring-day-selekcab-garut-2026";
    if (typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")) {
      return `https://${slug}.sangsakala.com`;
    }
    return process.env.NEXT_PUBLIC_SCORE_VIEWER_URL || "http://localhost:3000";
  };

  // Sorting State
  const [sortField, setSortField] = useState<SortField>("regNum");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Add Participant / Official Modal State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    targetMode: "EXISTING_ORDER" as "EXISTING_ORDER" | "NEW_ORDER",
    orderId: "",
    name: "",
    gender: "L",
    birthDate: "",
    nisn: "",
    noKta: "",
    whatsapp: "",
    email: "",
    kontingen: "",
    asalSekolah: "",
    provinsi: "",
    kabupatenKota: "",
    evaluationTag: "",
    categoryIds: [] as string[],
    paymentStatus: "LUNAS",
    koordinatorName: "",
    koordinatorWhatsapp: "",
    koordinatorEmail: "",
    koordinatorKlub: "",
    koordinatorProvinsi: "",
    koordinatorKabupatenKota: "",
  });
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");

  // Edit Modal State
  const [editingPart, setEditingPart] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    gender: "L",
    birthDate: "",
    nisn: "",
    noKta: "",
    kontingen: "",
    whatsapp: "",
    email: "",
    asalSekolah: "",
    provinsi: "",
    kabupatenKota: "",
    evaluationTag: "",
    status: "LUNAS",
    hadir: false,
    orderId: "",
    koordinatorName: "",
    koordinatorWhatsapp: "",
    koordinatorEmail: "",
    koordinatorKlub: "",
    koordinatorProvinsi: "",
    koordinatorKabupatenKota: "",
    updateAllInOrder: false,
    updateAllCategoriesStatus: false,
  });
  const [selectedNewCat, setSelectedNewCat] = useState("");
  const [newCatStatus, setNewCatStatus] = useState("PENDING");
  const [updatingCatStatusId, setUpdatingCatStatusId] = useState<string | null>(null);
  const [isNewCatFreePass, setIsNewCatFreePass] = useState(false);
  const [addFreePassCategoryIds, setAddFreePassCategoryIds] = useState<string[]>([]);
  const [togglingFreePassCatId, setTogglingFreePassCatId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [removingCatId, setRemovingCatId] = useState<string | null>(null);

  // Bukti Modal State
  const [buktiModal, setBuktiModal] = useState<{
    isOpen: boolean;
    participant: any | null;
    currentUrl: string;
  }>({
    isOpen: false,
    participant: null,
    currentUrl: "",
  });
  const [uploadingBukti, setUploadingBukti] = useState(false);

  // Photo Modal State (Foto Absen & Official Pass)
  const [photoModal, setPhotoModal] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
    url: string;
  }>({
    isOpen: false,
    title: "",
    subtitle: "",
    url: "",
  });

  const getPhotoUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const base =
      process.env.NEXT_PUBLIC_API_URL ||
      (typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
        ? "https://api.sangsakala.com"
        : "http://localhost:4000");
    return `${base.replace(/\/+$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const loadOrdersSummary = async (slug?: string) => {
    try {
      const targetSlug = slug || eventSlug;
      const url = targetSlug ? `/admin/orders-summary?eventSlug=${encodeURIComponent(targetSlug)}` : "/admin/orders-summary";
      const res = await fetchApi(url);
      if (res.success) {
        setOrdersSummary(res.orders || []);
      }
    } catch (err) {
      console.error("Gagal load orders-summary:", err);
    }
  };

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

      let currentSlug = eventSlug;
      if (pRes.success) {
        setParticipants(pRes.participants || []);
        if (pRes.eventSlug) {
          setEventSlug(pRes.eventSlug);
          currentSlug = pRes.eventSlug;
        }
        if (pRes.eventName) setEventName(pRes.eventName);
      }
      if (sRes.success) {
        setCategories(sortCategoriesCanonical(sRes.categories || []));
        if (sRes.activeEvent?.name) {
          setEventName(sRes.activeEvent.name);
        }
      }
      await loadOrdersSummary(currentSlug);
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

  const openAddModal = () => {
    const defaultOrder = ordersSummary.length > 0 ? ordersSummary[0] : null;
    setAddForm({
      targetMode: defaultOrder ? "EXISTING_ORDER" : "NEW_ORDER",
      orderId: defaultOrder ? defaultOrder.orderId : "",
      name: "",
      gender: "L",
      birthDate: "",
      nisn: "",
      noKta: "",
      whatsapp: "",
      email: "",
      kontingen: "",
      asalSekolah: "",
      provinsi: "",
      kabupatenKota: "",
      evaluationTag: "",
      categoryIds: [],
      paymentStatus: "LUNAS",
      koordinatorName: defaultOrder && defaultOrder.koordinatorName !== "-" ? defaultOrder.koordinatorName || "" : "",
      koordinatorWhatsapp: defaultOrder && defaultOrder.koordinatorWhatsapp !== "-" ? defaultOrder.koordinatorWhatsapp || "" : "",
      koordinatorEmail: defaultOrder && defaultOrder.koordinatorEmail !== "-" ? defaultOrder.koordinatorEmail || "" : "",
      koordinatorKlub: defaultOrder && defaultOrder.koordinatorKlub !== "-" ? defaultOrder.koordinatorKlub || "" : "",
      koordinatorProvinsi: defaultOrder && defaultOrder.koordinatorProvinsi !== "-" ? defaultOrder.koordinatorProvinsi || "" : "",
      koordinatorKabupatenKota: defaultOrder && defaultOrder.koordinatorKabupatenKota !== "-" ? defaultOrder.koordinatorKabupatenKota || "" : "",
    });
    setAddFreePassCategoryIds([]);
    setOrderSearch("");
    setIsAddOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name.trim()) {
      toast.error("Nama peserta wajib diisi");
      return;
    }
    if (addForm.targetMode === "EXISTING_ORDER" && !addForm.orderId) {
      toast.error("Pilih Order ID tujuan");
      return;
    }
    if (addForm.categoryIds.length === 0) {
      toast.error("Pilih minimal satu kategori perlombaan atau official");
      return;
    }

    setSubmittingAdd(true);
    try {
      const payload = {
        ...addForm,
        eventSlug,
        freePassCategoryIds: addFreePassCategoryIds,
        categories: addForm.categoryIds.map((id) => ({
          categoryId: id,
          isFreePass: addFreePassCategoryIds.includes(id),
        })),
      };
      const res = await fetchApi("/admin/participants", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (res.success) {
        toast.success(res.message || "Peserta / Official berhasil ditambahkan!");
        setIsAddOpen(false);
        await loadData();
      } else {
        toast.error(res.message || "Gagal menambahkan peserta");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSubmittingAdd(false);
    }
  };

  const toggleCategoryInAdd = (catId: string) => {
    setAddForm((prev) => {
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => id !== catId)
          : [...prev.categoryIds, catId],
      };
    });
  };

  const toggleFreePassInAdd = (catId: string) => {
    setAddFreePassCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleChangeCategoryStatus = async (pCatId: string, status: string) => {
    if (!editingPart || !pCatId || pCatId.startsWith("new-")) return;
    setUpdatingCatStatusId(pCatId);
    try {
      const res = await fetchApi(`/admin/participant-categories/${pCatId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ paymentStatus: status }),
      });
      if (res.success) {
        toast.success(res.message || `Status kategori berhasil diubah ke ${status}`);
        setEditingPart((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            categories: (prev.categories || []).map((c: any) =>
              c.pCatId === pCatId ? { ...c, paymentStatus: status, isFreePass: status === "LUNAS" ? c.isFreePass : false } : c
            ),
          };
        });
        await loadData();
      } else {
        toast.error(res.message || "Gagal mengubah status kategori");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setUpdatingCatStatusId(null);
    }
  };

  const handleToggleCategoryFreePass = async (pCatId: string, isFreePass: boolean) => {
    if (!editingPart || !pCatId || pCatId.startsWith("new-")) return;
    setTogglingFreePassCatId(pCatId);
    try {
      const res = await fetchApi(`/admin/participant-categories/${pCatId}/free-pass`, {
        method: "PATCH",
        body: JSON.stringify({ isFreePass }),
      });
      if (res.success) {
        toast.success(res.message || (isFreePass ? "Kategori dijadikan Free Pass!" : "Free Pass kategori dibatalkan"));
        setEditingPart((prev: any) => {
          if (!prev) return prev;
          return {
            ...prev,
            categories: (prev.categories || []).map((c: any) =>
              c.pCatId === pCatId ? { ...c, isFreePass, paymentStatus: isFreePass ? "LUNAS" : c.paymentStatus } : c
            ),
          };
        });
        await loadData();
      } else {
        toast.error(res.message || "Gagal mengubah status Free Pass");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setTogglingFreePassCatId(null);
    }
  };

  const handleUploadBukti = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !buktiModal.participant) return;
    setUploadingBukti(true);
    const toastId = toast.loading("Mengunggah bukti pembayaran...");
    try {
      // Baca file sebagai base64 string
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result);
        };
        reader.onerror = (error) => reject(error);
      });
      reader.readAsDataURL(file);

      const base64Data = await base64Promise;

      const res = await fetchApi(`/admin/participants/${buktiModal.participant.id}/payment-proof`, {
        method: "POST",
        body: JSON.stringify({
          fileBase64: base64Data,
          mimeType: file.type || "image/jpeg",
          fileName: file.name || `Bukti_${buktiModal.participant.orderId}_${Date.now()}.jpg`,
        }),
      });

      if (res.success) {
        toast.success(res.message || "Bukti pembayaran berhasil diunggah!", { id: toastId });
        setBuktiModal((prev) => ({
          ...prev,
          currentUrl: res.buktiUrl,
        }));
        await loadData();
      } else {
        toast.error(res.message || "Gagal mengunggah bukti pembayaran", { id: toastId });
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan saat unggah bukti", { id: toastId });
    } finally {
      setUploadingBukti(false);
      e.target.value = "";
    }
  };

  const openEditModal = (p: any) => {
    setEditingPart(p);
    setEditForm({
      name: p.name || "",
      gender: p.gender || "L",
      birthDate: p.birthDate ? p.birthDate.split("T")[0] : "",
      nisn: (p.nisn && p.nisn !== "-") ? p.nisn : (p.nisn === "-" ? "-" : ""),
      noKta: (p.noKta && p.noKta !== "-") ? p.noKta : (p.noKta === "-" ? "-" : ""),
      kontingen: p.kontingen !== "-" ? p.kontingen : "",
      whatsapp: p.whatsapp !== "-" ? p.whatsapp : "",
      email: p.email !== "-" ? p.email : "",
      asalSekolah: (p.sekolah && p.sekolah !== "-") ? p.sekolah : (p.asalSekolah && p.asalSekolah !== "-" ? p.asalSekolah : ""),
      provinsi: p.provinsi !== "-" ? p.provinsi : "",
      kabupatenKota: p.kabupatenKota !== "-" ? p.kabupatenKota : "",
      evaluationTag: p.evaluationTag || "",
      status: p.primaryStatus || "LUNAS",
      hadir: p.primaryHadir || false,
      orderId: p.orderId !== "-" ? p.orderId : "",
      koordinatorName: p.koordinatorName !== "-" ? p.koordinatorName : "",
      koordinatorWhatsapp: p.koordinatorWhatsapp !== "-" ? p.koordinatorWhatsapp : "",
      koordinatorEmail: p.koordinatorEmail !== "-" ? p.koordinatorEmail : "",
      koordinatorKlub: p.koordinatorKlub !== "-" ? p.koordinatorKlub : "",
      koordinatorProvinsi: p.koordinatorProvinsi !== "-" ? p.koordinatorProvinsi : "",
      koordinatorKabupatenKota: p.koordinatorKabupatenKota !== "-" ? p.koordinatorKabupatenKota : "",
      updateAllInOrder: false,
      updateAllCategoriesStatus: false,
    });
    setSelectedNewCat("");
    setIsNewCatFreePass(false);
    setNewCatStatus("PENDING");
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
      const catPaymentStatus = isNewCatFreePass ? "LUNAS" : newCatStatus;
      const res = await fetchApi(`/admin/participants/${editingPart.id}/categories`, {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedNewCat,
          paymentStatus: catPaymentStatus,
          isFreePass: isNewCatFreePass,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        // Refresh local categories inside modal with actual pCatId
        const targetCat = categories.find((c) => c.id === selectedNewCat);
        if (targetCat) {
          setEditingPart({
            ...editingPart,
            categories: [
              ...(editingPart.categories || []),
              {
                pCatId: res.pCatId || res.participantCategory?.id || `new-${Date.now()}`,
                categoryId: targetCat.id,
                categoryName: targetCat.name,
                categorySlug: targetCat.slug,
                paymentStatus: catPaymentStatus,
                hadir: editForm.hadir,
                gbtLabel: "-",
                isFreePass: isNewCatFreePass,
              },
            ],
          });
        }
        setSelectedNewCat("");
        setIsNewCatFreePass(false);
        setNewCatStatus("PENDING");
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
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-lg shadow-red-950/30 transition-all cursor-pointer"
            title="Tambah Peserta atau Official Manual ke Order yang Ada atau Baru"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Tambah Peserta / Official</span>
          </button>

          <Link
            href="/category-sheet"
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
            title="Buka tampilan tabel spreadsheet per kategori beserta nilai 3-tahap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sheet per Kategori</span>
          </Link>


          <button
            onClick={loadData}
            disabled={loading}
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
            <option value="PENDING">Pending (Belum Bayar)</option>
            <option value="MENUNGGU_VALIDASI">Menunggu Validasi</option>
            <option value="REVISI_BUKTI">Pengajuan Ulang</option>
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
                    <span>Kategori & G-BT</span>
                    {sortField === "category" ? (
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
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    Memuat data atlet...
                  </td>
                </tr>
              ) : sortedParticipants.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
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
                        <div className="font-mono text-[11px] text-slate-400 mt-0.5 flex items-center gap-1" title="Order ID Tagihan">
                          <span className="text-slate-600">ORD:</span>
                          <span className="text-slate-300">{p.orderId}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{p.name}</div>
                      {p.whatsapp && p.whatsapp !== "-" && (
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                          <span className="text-slate-500">WA Atlet:</span>
                          <a
                            href={`https://wa.me/${p.whatsapp.replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:underline hover:text-emerald-300"
                          >
                            {p.whatsapp}
                          </a>
                        </div>
                      )}
                      {p.koordinatorName && p.koordinatorName !== "-" && (
                        <div className="text-xs text-slate-400 font-sans mt-1 p-1.5 rounded bg-slate-950/60 border border-slate-800/80">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 text-[11px] font-medium">Koord:</span>
                            <span className="text-slate-200 font-medium">{p.koordinatorName}</span>
                            {p.registrationType === "Kolektif" && (
                              <span className="text-[10px] bg-blue-900/60 text-blue-300 px-1.5 py-0.2 rounded border border-blue-700/50 font-medium">
                                Kolektif ({p.orderMembersCount || 1})
                              </span>
                            )}
                          </div>
                          {p.koordinatorWhatsapp && p.koordinatorWhatsapp !== "-" && p.koordinatorWhatsapp !== p.whatsapp && (
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              WA Koord: <span className="text-emerald-400/90">{p.koordinatorWhatsapp}</span>
                            </div>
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
                      {p.noKta && p.noKta !== "-" && (
                        <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                          KTA: {p.noKta}
                        </div>
                      )}
                      {p.evaluationTag && p.evaluationTag !== "-" && (
                        <div className="mt-1">
                          <span className="text-[10px] font-bold bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded border border-blue-700/50">
                            🏷️ {p.evaluationTag}
                          </span>
                        </div>
                      )}
                      {p.kabupatenKota && p.kabupatenKota !== "-" && (
                        <div className="text-xs text-slate-500 font-sans mt-0.5">
                          {p.kabupatenKota}{p.provinsi && p.provinsi !== "-" ? `, ${p.provinsi}` : ""}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5">
                        {p.categories && p.categories.length > 0 ? (
                          p.categories.map((c: any) => {
                            const hasGbt = c.gbtLabel && c.gbtLabel !== "-";
                            return (
                              <div
                                key={c.pCatId || c.categoryId}
                                className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs"
                              >
                                <span className="font-semibold text-white">{c.categoryName}</span>

                                {c.isFreePass && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
                                    🎁 Free Pass
                                  </span>
                                )}

                                {c.isOfficial && (
                                  <span className="text-[10px] bg-indigo-900/60 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-700/50 font-semibold">
                                    Official
                                  </span>
                                )}

                                <span
                                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded border font-bold ${
                                    hasGbt
                                      ? "text-amber-400 bg-amber-500/10 border-amber-500/30"
                                      : "text-slate-500 bg-slate-900 border-slate-800"
                                  }`}
                                  title={`Nomor Bantalan G-BT Kualifikasi untuk ${c.categoryName}`}
                                >
                                  GBT: {c.gbtLabel || "-"}
                                </span>
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-slate-500 text-xs">-</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5 items-start">
                        {p.primaryStatus === "LUNAS" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                            <CheckCircle className="w-3 h-3" />
                            <span>Lunas</span>
                          </span>
                        ) : p.primaryStatus === "DITOLAK" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20">
                            <XCircle className="w-3 h-3" />
                            <span>Ditolak</span>
                          </span>
                        ) : p.primaryStatus === "REVISI_BUKTI" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                            <Clock className="w-3 h-3" />
                            <span>Pengajuan Ulang</span>
                          </span>
                        ) : p.primaryStatus === "MENUNGGU_VALIDASI" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                            <Clock className="w-3 h-3" />
                            <span>Validasi</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full border border-slate-700">
                            <span>Pending</span>
                          </span>
                        )}

                        {/* Bukti Bayar Button */}
                        {(() => {
                          const activeBukti = p.buktiUrl || p.categories?.find((c: any) => c.buktiUrl)?.buktiUrl;
                          if (activeBukti) {
                            return (
                              <button
                                type="button"
                                onClick={() => setBuktiModal({ isOpen: true, participant: p, currentUrl: activeBukti })}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/50 px-2 py-0.5 rounded border border-cyan-800/60 transition-colors cursor-pointer"
                                title="Lihat / Ganti Bukti Pembayaran"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Bukti Bayar</span>
                              </button>
                            );
                          }
                          return (
                            <button
                              type="button"
                              onClick={() => setBuktiModal({ isOpen: true, participant: p, currentUrl: "" })}
                              className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-dashed border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
                              title="Unggah Bukti Pembayaran Manual"
                            >
                              <Upload className="w-2.5 h-2.5" />
                              <span>+ Bukti</span>
                            </button>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        {(() => {
                          const isOfficial = p.isOfficial || p.categories?.some((c: any) => c.isOfficial);
                          const fotoAbsen = p.fotoAbsenUrl || p.categories?.find((c: any) => c.fotoAbsenUrl)?.fotoAbsenUrl;

                          if (isOfficial) {
                            return (
                              <div className="flex flex-col gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (p.fotoUrl) {
                                      setPhotoModal({
                                        isOpen: true,
                                        title: `Foto Official Pass — ${p.name}`,
                                        subtitle: `Klub: ${p.kontingen || "-"} • ID: ${p.uniqueId}`,
                                        url: p.fotoUrl,
                                      });
                                    } else {
                                      toast.info("Official ini belum mengunggah foto pass");
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border transition-all ${
                                    p.fotoUrl
                                      ? "bg-purple-950/50 text-purple-300 border-purple-800/60 hover:bg-purple-900/60 cursor-pointer"
                                      : "bg-slate-900 text-slate-400 border-slate-800 cursor-default"
                                  }`}
                                  title={p.fotoUrl ? "Klik untuk melihat Foto Official Pass" : "Foto pass belum diunggah"}
                                >
                                  <Camera className="w-3 h-3 text-purple-400" />
                                  <span>Official Pass</span>
                                  {p.fotoUrl && <span className="text-[9px] bg-purple-800/60 px-1 rounded">Foto</span>}
                                </button>
                                <span className={`text-[10px] font-medium px-1.5 py-0.2 rounded self-start ${
                                  p.primaryHadir
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "text-slate-500"
                                }`}>
                                  {p.primaryHadir ? "✓ Hadir" : "Belum Hadir"}
                                </span>
                              </div>
                            );
                          }

                          // Regular Athlete
                          if (p.primaryHadir) {
                            return (
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                  Hadir
                                </span>
                                {fotoAbsen && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPhotoModal({
                                        isOpen: true,
                                        title: `Foto Absensi Lapangan — ${p.name}`,
                                        subtitle: `Klub: ${p.kontingen || "-"} • ID: ${p.uniqueId}`,
                                        url: fotoAbsen,
                                      })
                                    }
                                    className="p-1 rounded bg-indigo-950/60 hover:bg-indigo-900/70 text-indigo-300 border border-indigo-800/50 transition-colors cursor-pointer"
                                    title="Lihat Foto Absen Atlet"
                                  >
                                    <Camera className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            );
                          }

                          return <span className="text-xs text-slate-500">-</span>;
                        })()}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Tombol Dashboard Peserta (Individual) */}
                        <a
                          href={`${getScoreViewerBaseUrl()}/dashboard?peserta=${encodeURIComponent(p.uniqueId)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/70 text-cyan-400 hover:text-cyan-200 transition-all border border-cyan-800/60"
                          title={`Buka Dashboard Peserta (${p.uniqueId} — ${p.name})`}
                        >
                          <User className="w-3.5 h-3.5" />
                        </a>

                        {/* Tombol Dashboard Kolektif (Jika Kolektif / Multi-Order) */}
                        {(p.registrationType === "Kolektif" || (p.orderMembersCount && p.orderMembersCount > 1)) && p.orderId && p.orderId !== "-" && (
                          <a
                            href={`${getScoreViewerBaseUrl()}/dashboard?kolektif=${encodeURIComponent(p.orderId)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-indigo-950/50 hover:bg-indigo-900/70 text-indigo-400 hover:text-indigo-200 transition-all border border-indigo-800/60"
                            title={`Buka Dashboard Kolektif (${p.orderId})`}
                          >
                            <Users className="w-3.5 h-3.5" />
                          </a>
                        )}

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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header (Fixed) */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-red-400" />
                  <span>Full Edit Peserta & Kategori</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  {editingPart.uniqueId} — <strong className="text-slate-200">{editingPart.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPart(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveEdit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

                  <div>
                    <label className="block text-slate-400 mb-1">No. KTA (FESPATI)</label>
                    <input
                      type="text"
                      value={editForm.noKta}
                      onChange={(e) => setEditForm({ ...editForm, noKta: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="No. KTA atau -"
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

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Tag Evaluasi / Penjaringan</label>
                    <input
                      type="text"
                      value={editForm.evaluationTag}
                      onChange={(e) => setEditForm({ ...editForm, evaluationTag: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                      placeholder="Contoh: SELEKCAB (Opsional)"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Kosongkan jika peserta reguler. Isi dengan tag khusus untuk keperluan evaluasi kontingen.</p>
                  </div>
                </div>
              </div>

              {/* SECTION 2: INFORMASI ORDER & KOORDINATOR */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-blue-400" />
                    <span>2. Informasi Order & Koordinator</span>
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {editingPart.orderMembersCount || 1} Peserta di Order ini
                  </span>
                </div>

                <div className="p-3 bg-blue-950/20 border border-blue-800/40 rounded-lg text-[11px] text-blue-300 leading-relaxed">
                  💡 <strong>Penggabungan / Pindah Order:</strong> Anda dapat mengubah <strong>Order ID</strong> untuk memindahkan atau menggabungkan peserta ini ke grup/invoice lain. Koordinator akan otomatis menyesuaikan dengan Order tujuan, sedangkan Klub & Lokasi atlet di atas <u>tidak akan terhapus</u>.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">
                      Order ID (Grup Tagihan)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editForm.orderId}
                        onChange={(e) => setEditForm({ ...editForm, orderId: e.target.value })}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                        placeholder="Contoh: ORD-XXXXXX"
                      />
                      <select
                        value={ordersSummary.some((o) => o.orderId === editForm.orderId) ? editForm.orderId : ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const targetOrder = ordersSummary.find((o) => o.orderId === val);
                          if (targetOrder) {
                            setEditForm((prev) => ({
                              ...prev,
                              orderId: targetOrder.orderId,
                              koordinatorName: targetOrder.koordinatorName !== "-" ? targetOrder.koordinatorName : "",
                              koordinatorWhatsapp: targetOrder.koordinatorWhatsapp !== "-" ? targetOrder.koordinatorWhatsapp : "",
                              koordinatorEmail: targetOrder.koordinatorEmail !== "-" ? targetOrder.koordinatorEmail : "",
                              koordinatorKlub: targetOrder.koordinatorKlub !== "-" ? targetOrder.koordinatorKlub : "",
                              koordinatorProvinsi: targetOrder.koordinatorProvinsi !== "-" ? targetOrder.koordinatorProvinsi : "",
                              koordinatorKabupatenKota: targetOrder.koordinatorKabupatenKota !== "-" ? targetOrder.koordinatorKabupatenKota : "",
                            }));
                            toast.success(
                              `Order ${targetOrder.orderId} dipilih. Data koordinator diselaraskan ke: ${targetOrder.koordinatorName}`
                            );
                          }
                        }}
                        className="bg-slate-900 border border-slate-700 text-slate-300 text-xs rounded-lg px-2 focus:outline-none focus:border-blue-500 max-w-[150px] cursor-pointer"
                        title="Pilih dari Order yang ada untuk digabungkan"
                      >
                        <option value="">-- Pilih Order Tujuan --</option>
                        {ordersSummary.map((o) => (
                          <option key={o.orderId} value={o.orderId}>
                            {o.orderId} — {o.koordinatorName} ({o.koordinatorKlub || "No Club"})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Banner Info Order Terpilih */}
                    {(() => {
                      const selected = ordersSummary.find((o) => o.orderId === editForm.orderId);
                      if (!selected) return null;
                      return (
                        <div className="mt-2 p-2.5 bg-blue-950/30 border border-blue-800/40 rounded-lg text-[11px] flex items-center justify-between">
                          <div className="text-blue-300">
                            <span className="font-semibold text-white">Order Terpilih:</span>{" "}
                            {selected.orderId} — {selected.koordinatorName} ({selected.koordinatorKlub || "No Club"})
                          </div>
                          <span className="text-[10px] bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded font-mono font-semibold">
                            {selected.count} Peserta
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Nama Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorName}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">WhatsApp Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorWhatsapp}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorWhatsapp: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Email Koordinator</label>
                    <input
                      type="email"
                      value={editForm.koordinatorEmail}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorEmail: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Klub Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorKlub}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorKlub: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Kabupaten/Kota Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorKabupatenKota}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorKabupatenKota: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Provinsi Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorProvinsi}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorProvinsi: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Checkbox Terapkan ke semua di Order ini */}
                <div className="pt-2 border-t border-slate-800/80">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editForm.updateAllInOrder}
                      onChange={(e) => setEditForm({ ...editForm, updateAllInOrder: e.target.checked })}
                      className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4 mt-0.5"
                    />
                    <div>
                      <span className="text-slate-200 font-semibold text-xs">
                        Terapkan perubahan Koordinator ke SEMUA peserta dalam Order ini ({editingPart.orderMembersCount || 1} peserta)
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Jika dicentang, nama, WA, email, klub, dan domisili koordinator di atas akan diperbarui serentak untuk seluruh peserta di grup {editForm.orderId || editingPart.orderId}.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* SECTION 3: MANAJEMEN KATEGORI YANG DIIKUTI */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    3. Kategori Perlombaan yang Diikuti
                  </h3>
                  <span className="text-[10px] text-slate-500">
                    {editingPart.categories?.length || 0} Kategori Aktif
                  </span>
                </div>

                {/* List Badges Kategori Saat Ini */}
                <div className="flex flex-col gap-2">
                  {editingPart.categories && editingPart.categories.length > 0 ? (
                    editingPart.categories.map((c: any) => (
                      <div
                        key={c.categoryId || c.pCatId}
                        className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 text-slate-200 p-2.5 rounded-lg text-xs"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <Tag className="w-3.5 h-3.5 text-red-400" />
                          <span className="font-semibold text-white">{c.categoryName}</span>
                          
                          <select
                            value={c.paymentStatus || "PENDING"}
                            disabled={!c.pCatId || c.pCatId.startsWith("new-") || updatingCatStatusId === c.pCatId}
                            onChange={(e) => handleChangeCategoryStatus(c.pCatId, e.target.value)}
                            className={`text-[11px] font-bold rounded px-2 py-0.5 border cursor-pointer ${
                              c.paymentStatus === "LUNAS"
                                ? "bg-emerald-950/70 text-emerald-300 border-emerald-600/70"
                                : c.paymentStatus === "MENUNGGU_VALIDASI" || c.paymentStatus === "REVISI_BUKTI"
                                ? "bg-amber-950/70 text-amber-300 border-amber-600/70"
                                : c.paymentStatus === "DITOLAK"
                                ? "bg-rose-950/70 text-rose-300 border-rose-600/70"
                                : "bg-slate-950 text-slate-300 border-slate-700"
                            }`}
                            title="Ubah status pembayaran hanya untuk kategori ini"
                          >
                            <option value="LUNAS">LUNAS</option>
                            <option value="PENDING">PENDING</option>
                            <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                            <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                            <option value="DITOLAK">DITOLAK</option>
                          </select>

                          {c.gbtLabel && c.gbtLabel !== "-" && (
                            <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 font-bold">
                              GBT: {c.gbtLabel}
                            </span>
                          )}
                          {c.isFreePass && (
                            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
                              🎁 Free Pass
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 ml-auto">
                          {c.pCatId && (
                            <button
                              type="button"
                              disabled={!c.pCatId || c.pCatId.startsWith("new-") || togglingFreePassCatId === c.pCatId}
                              onClick={() => handleToggleCategoryFreePass(c.pCatId, !c.isFreePass)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-all cursor-pointer disabled:opacity-50 ${
                                c.isFreePass
                                  ? "bg-amber-950/50 text-amber-300 border-amber-700/60 hover:bg-amber-900/60"
                                  : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                              }`}
                              title={c.isFreePass ? "Batalkan status Free Pass" : "Jadikan kategori ini Free Pass (Rp 0)"}
                            >
                              {togglingFreePassCatId === c.pCatId
                                ? "Memproses..."
                                : c.isFreePass
                                ? "Batalkan Free Pass"
                                : "⭐ Jadikan Free Pass"}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={removingCatId === c.categoryId}
                            onClick={() => handleRemoveCategory(c.categoryId, c.categoryName)}
                            className="text-slate-400 hover:text-red-400 hover:bg-red-500/10 p-1.5 rounded transition-colors cursor-pointer"
                            title={`Hapus dari ${c.categoryName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-500 italic">Belum terdaftar di kategori apapun.</span>
                  )}
                </div>

                {/* Form Tambah Kategori Baru */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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

                    <select
                      value={newCatStatus}
                      onChange={(e) => setNewCatStatus(e.target.value)}
                      disabled={isNewCatFreePass}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                      title="Status pembayaran awal kategori ini"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="LUNAS">LUNAS</option>
                      <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                      <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                      <option value="DITOLAK">DITOLAK</option>
                    </select>

                    <button
                      type="button"
                      disabled={!selectedNewCat || addingCat}
                      onClick={handleAddCategory}
                      className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{addingCat ? "Menambah..." : "Tambah Kategori"}</span>
                    </button>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] text-slate-300">
                    <input
                      type="checkbox"
                      checked={isNewCatFreePass}
                      onChange={(e) => setIsNewCatFreePass(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <span>Daftarkan kategori baru ini sebagai <strong className="text-amber-400">Free Pass (Rp 0 & LUNAS)</strong></span>
                  </label>
                </div>
              </div>

              {/* SECTION 4: STATUS PEMBAYARAN & ABSEN */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  4. Status Pembayaran & Kehadiran
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Status Pembayaran Global</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    >
                      <option value="LUNAS">LUNAS</option>
                      <option value="PENDING">PENDING</option>
                      <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                      <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                      <option value="DITOLAK">DITOLAK</option>
                    </select>
                    <label className="flex items-start gap-2 mt-2 cursor-pointer select-none text-[11px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={editForm.updateAllCategoriesStatus || false}
                        onChange={(e) => setEditForm({ ...editForm, updateAllCategoriesStatus: e.target.checked })}
                        className="rounded border-slate-700 text-red-600 focus:ring-red-500 w-3.5 h-3.5 mt-0.5"
                      />
                      <span>Terapkan status di atas ke <strong>SEMUA kategori</strong> atlet ini saat tombol simpan ditekan</span>
                    </label>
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
            </div>

            {/* ACTION BUTTONS (Fixed Footer) */}
              <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDeleteParticipant(editingPart)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-200 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Peserta</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingPart(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50 cursor-pointer"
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

      {/* Modal Tambah Peserta / Official Manual */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header (Fixed) */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-red-500" />
                  <span>Tambah Peserta / Official Manual</span>
                </h2>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                    Event: {eventName || eventSlug || "Event Aktif"}
                  </span>
                  <span className="text-xs text-slate-400">
                    Daftarkan atlet atau official baru langsung ke dalam sistem.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleAddSubmit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
                {/* SECTION 1: TARGET ORDER & KOORDINATOR */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-blue-400" />
                  <span>1. Tujuan Order / Faktur</span>
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAddForm({ ...addForm, targetMode: "EXISTING_ORDER" })}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      addForm.targetMode === "EXISTING_ORDER"
                        ? "bg-blue-950/40 border-blue-500 text-white"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      <span>Gabung ke Order yang Ada</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Satukan peserta/official ini dengan tagihan order kolektif lain.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddForm({ ...addForm, targetMode: "NEW_ORDER" })}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      addForm.targetMode === "NEW_ORDER"
                        ? "bg-red-950/40 border-red-500 text-white"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-red-400" />
                      <span>Buat Order Baru</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Buat faktur & Order ID mandiri baru (Individu / Kolektif baru).
                    </div>
                  </button>
                </div>

                {addForm.targetMode === "EXISTING_ORDER" ? (
                  <div className="space-y-2 pt-2">
                    <label className="block text-slate-400 text-xs font-semibold">
                      Cari & Pilih Order ID / Koordinator Tujuan
                    </label>

                    {/* Search Input */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Ketik nomor Order ID, nama koordinator, atau klub..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-8 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                      />
                      {orderSearch && (
                        <button
                          type="button"
                          onClick={() => setOrderSearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Filtered Order Options List */}
                    {(() => {
                      const filteredOrders = ordersSummary.filter((o) => {
                        if (!orderSearch.trim()) return true;
                        const q = orderSearch.toLowerCase();
                        return (
                          o.orderId.toLowerCase().includes(q) ||
                          (o.koordinatorName || "").toLowerCase().includes(q) ||
                          (o.koordinatorKlub || "").toLowerCase().includes(q) ||
                          (o.koordinatorWhatsapp || "").includes(q)
                        );
                      });

                      const selectOrder = (selected: any) => {
                        setAddForm((prev) => ({
                          ...prev,
                          orderId: selected.orderId,
                          koordinatorName: selected?.koordinatorName !== "-" ? selected?.koordinatorName || "" : "",
                          koordinatorWhatsapp: selected?.koordinatorWhatsapp !== "-" ? selected?.koordinatorWhatsapp || "" : "",
                          koordinatorEmail: selected?.koordinatorEmail !== "-" ? selected?.koordinatorEmail || "" : "",
                          koordinatorKlub: selected?.koordinatorKlub !== "-" ? selected?.koordinatorKlub || "" : "",
                          koordinatorProvinsi: selected?.koordinatorProvinsi !== "-" ? selected?.koordinatorProvinsi || "" : "",
                          koordinatorKabupatenKota: selected?.koordinatorKabupatenKota !== "-" ? selected?.koordinatorKabupatenKota || "" : "",
                        }));
                        toast.success(`Order ${selected.orderId} dipilih (${selected.koordinatorName})`);
                      };

                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                            <span>
                              {orderSearch
                                ? `Ditemukan ${filteredOrders.length} dari ${ordersSummary.length} Order`
                                : `Menampilkan Order (${ordersSummary.length} total)`}
                            </span>
                            {addForm.orderId && (
                              <span className="text-blue-400 font-mono font-bold">
                                Terpilih: {addForm.orderId}
                              </span>
                            )}
                          </div>

                          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 divide-y divide-slate-900 pr-1">
                            {filteredOrders.length === 0 ? (
                              <div className="p-4 text-center text-xs text-slate-500">
                                Tidak ada Order ID atau koordinator yang cocok dengan &quot;{orderSearch}&quot;
                              </div>
                            ) : (
                              filteredOrders.map((o) => {
                                const isSelected = addForm.orderId === o.orderId;
                                return (
                                  <div
                                    key={o.orderId}
                                    onClick={() => selectOrder(o)}
                                    className={`p-2.5 cursor-pointer transition-all flex items-center justify-between gap-3 text-xs ${
                                      isSelected
                                        ? "bg-blue-950/50 text-white font-medium border-l-4 border-l-blue-500"
                                        : "hover:bg-slate-900/80 text-slate-300"
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-blue-400 font-semibold text-[11px]">
                                          {o.orderId}
                                        </span>
                                        <span className="font-bold text-white truncate">
                                          {o.koordinatorName}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                        {o.koordinatorKlub || "Tanpa Klub"} • WA: {o.koordinatorWhatsapp || "-"} • {o.koordinatorKabupatenKota || o.koordinatorProvinsi || ""}
                                      </div>
                                    </div>
                                    <div className="shrink-0 flex items-center gap-2">
                                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">
                                        {o.count} Peserta
                                      </span>
                                      {isSelected && (
                                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                      )}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Selected Order Info Box */}
                    {(() => {
                      const selected = ordersSummary.find((o) => o.orderId === addForm.orderId);
                      if (!selected) return null;
                      return (
                        <div className="mt-2 p-3 bg-blue-950/20 border border-blue-900/50 rounded-lg text-[11px] space-y-1">
                          <div className="text-slate-200 font-semibold flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-green-500" />
                              Koordinator Terpilih: <strong className="text-white">{selected.koordinatorName}</strong>
                            </span>
                            <span className="text-blue-400 font-mono font-bold">{selected.orderId}</span>
                          </div>
                          <div className="text-slate-400 flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
                            <span>WA: <strong className="text-slate-300">{selected.koordinatorWhatsapp}</strong></span>
                            <span>Klub: <strong className="text-slate-300">{selected.koordinatorKlub || "-"}</strong></span>
                            <span>Domisili: <strong className="text-slate-300">{selected.koordinatorKabupatenKota || "-"}, {selected.koordinatorProvinsi || "-"}</strong></span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Custom Order ID (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.orderId}
                          onChange={(e) => setAddForm({ ...addForm, orderId: e.target.value })}
                          placeholder="Kosongkan untuk otomatis ORD-ADM-..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Nama Koordinator (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.koordinatorName}
                          onChange={(e) => setAddForm({ ...addForm, koordinatorName: e.target.value })}
                          placeholder="Kosongkan jika sama dengan nama peserta"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">WhatsApp Koordinator (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.koordinatorWhatsapp}
                          onChange={(e) => setAddForm({ ...addForm, koordinatorWhatsapp: e.target.value })}
                          placeholder="08..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Klub / Lembaga Koordinator (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.koordinatorKlub}
                          onChange={(e) => setAddForm({ ...addForm, koordinatorKlub: e.target.value })}
                          placeholder="Asal klub koordinator..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: BIODATA PESERTA / OFFICIAL */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  2. Biodata Peserta / Official
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      value={addForm.name}
                      onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                      placeholder="Nama lengkap..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">WhatsApp Atlet/Official</label>
                    <input
                      type="text"
                      value={addForm.whatsapp}
                      onChange={(e) => setAddForm({ ...addForm, whatsapp: e.target.value })}
                      placeholder="08..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Jenis Kelamin</label>
                    <select
                      value={addForm.gender}
                      onChange={(e) => setAddForm({ ...addForm, gender: e.target.value })}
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
                      value={addForm.birthDate}
                      onChange={(e) => setAddForm({ ...addForm, birthDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">NISN (Jika Pelajar)</label>
                    <input
                      type="text"
                      value={addForm.nisn}
                      onChange={(e) => setAddForm({ ...addForm, nisn: e.target.value })}
                      placeholder="10 digit atau -"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Klub / Kontingen Atlet</label>
                    <input
                      type="text"
                      value={addForm.kontingen}
                      onChange={(e) => setAddForm({ ...addForm, kontingen: e.target.value })}
                      placeholder="Kosongkan jika sama dengan koordinator"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Asal Sekolah (Jika Pelajar)</label>
                    <input
                      type="text"
                      value={addForm.asalSekolah}
                      onChange={(e) => setAddForm({ ...addForm, asalSekolah: e.target.value })}
                      placeholder="Contoh: SMA Negeri 1..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">No. KTA (FESPATI)</label>
                    <input
                      type="text"
                      value={addForm.noKta}
                      onChange={(e) => setAddForm({ ...addForm, noKta: e.target.value })}
                      placeholder="No. KTA atau -"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Kabupaten / Kota Atlet</label>
                    <input
                      type="text"
                      value={addForm.kabupatenKota}
                      onChange={(e) => setAddForm({ ...addForm, kabupatenKota: e.target.value })}
                      placeholder="Kosongkan jika sama dengan koordinator"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Provinsi Atlet</label>
                    <input
                      type="text"
                      value={addForm.provinsi}
                      onChange={(e) => setAddForm({ ...addForm, provinsi: e.target.value })}
                      placeholder="Kosongkan jika sama dengan koordinator"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Tag Evaluasi / Penjaringan</label>
                    <input
                      type="text"
                      value={addForm.evaluationTag}
                      onChange={(e) => setAddForm({ ...addForm, evaluationTag: e.target.value })}
                      placeholder="Contoh: SELEKCAB (Opsional)"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Kosongkan jika peserta reguler. Isi dengan tag khusus untuk keperluan evaluasi kontingen.</p>
                  </div>
                </div>
              </div>

              {/* SECTION 3: KATEGORI & STATUS PEMBAYARAN */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    3. Pilih Kategori Perlombaan / Official *
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    {addForm.categoryIds.length} Kategori Dipilih
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {categories.map((c) => {
                    const isSelected = addForm.categoryIds.includes(c.id);
                    const isFreePass = addFreePassCategoryIds.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-lg border transition-all space-y-1.5 ${
                          isSelected
                            ? "bg-red-950/30 border-red-500/80 text-white"
                            : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div
                          onClick={() => toggleCategoryInAdd(c.id)}
                          className="flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${
                                isSelected
                                  ? "bg-red-600 border-red-500 text-white"
                                  : "border-slate-700 bg-slate-950"
                              }`}
                            >
                              {isSelected ? "✓" : ""}
                            </div>
                            <span className="font-medium text-xs truncate">{c.name}</span>
                          </div>
                          {c.isOfficial && (
                            <span className="text-[10px] bg-amber-900/50 text-amber-300 px-1.5 py-0.5 rounded border border-amber-700/50 font-semibold shrink-0">
                              Official
                            </span>
                          )}
                        </div>

                        {isSelected && (
                          <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between pl-6">
                            <label
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 cursor-pointer text-[10px] text-amber-300 select-none"
                            >
                              <input
                                type="checkbox"
                                checked={isFreePass}
                                onChange={() => toggleFreePassInAdd(c.id)}
                                className="rounded border-amber-700 text-amber-500 focus:ring-amber-500 w-3 h-3"
                              />
                              <span>Free Pass (Rp 0)</span>
                            </label>
                            {isFreePass && (
                              <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded font-bold">
                                GRATIS
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <label className="block text-slate-400 mb-1 font-medium">Status Pembayaran</label>
                  <select
                    value={addForm.paymentStatus}
                    onChange={(e) => setAddForm({ ...addForm, paymentStatus: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="LUNAS">LUNAS (Langsung Diberi Akses & G-BT)</option>
                    <option value="PENDING">PENDING (Menunggu Pembayaran)</option>
                    <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                    <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                    <option value="DITOLAK">DITOLAK</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS (Fixed Footer) */}
              <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{submittingAdd ? "Menyimpan..." : "Simpan Peserta / Official"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bukti Pembayaran Modal */}
      {buktiModal.isOpen && buktiModal.participant && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-cyan-400" />
                  <span>Bukti Pembayaran</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {buktiModal.participant.name} ({buktiModal.participant.uniqueId}) • Order:{" "}
                  <span className="font-mono text-cyan-300 font-semibold">{buktiModal.participant.orderId || "-"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuktiModal({ isOpen: false, participant: null, currentUrl: "" })}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 flex flex-col items-center">
              {buktiModal.currentUrl ? (
                <div className="w-full space-y-3">
                  {buktiModal.currentUrl.split(",").map((urlItem: string, idx: number) => {
                    const fullUrl = getPhotoUrl(urlItem.trim());
                    if (!fullUrl) return null;
                    return (
                      <div key={idx} className="space-y-2">
                        <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center max-h-[360px]">
                          <img
                            src={fullUrl}
                            alt={`Bukti #${idx + 1}`}
                            className="max-h-[360px] w-auto object-contain rounded-lg"
                            onError={(e: any) => {
                              e.target.style.display = "none";
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                          <span>Bukti Transfer {buktiModal.currentUrl.includes(",") ? `#${idx + 1}` : ""}</span>
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Buka Ukuran Asli</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-500 space-y-2">
                  <ImageIcon className="w-12 h-12 mx-auto text-slate-700" />
                  <p className="text-xs">Belum ada bukti pembayaran yang diunggah untuk order ini.</p>
                </div>
              )}

              {/* Upload / Ganti Bukti Form */}
              <div className="w-full pt-4 border-t border-slate-800 mt-2 space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  {buktiModal.currentUrl ? "Ganti / Unggah Bukti Baru" : "Unggah Bukti Pembayaran"}
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-colors cursor-pointer disabled:opacity-50">
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{uploadingBukti ? "Mengunggah..." : "Pilih File Foto Bukti"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingBukti}
                      onChange={handleUploadBukti}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[10px] text-slate-500">
                  Format file gambar (JPG, PNG, WEBP). Bukti akan disimpan dan terhubung dengan Order {buktiModal.participant.orderId}.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setBuktiModal({ isOpen: false, participant: null, currentUrl: "" })}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Preview Modal (Foto Absen & Official Pass) */}
      {photoModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-purple-400" />
                  <span>{photoModal.title}</span>
                </h2>
                {photoModal.subtitle && (
                  <p className="text-xs text-slate-400 mt-0.5">{photoModal.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPhotoModal({ isOpen: false, title: "", subtitle: "", url: "" })}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-center">
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center max-h-[420px] w-full">
                <img
                  src={getPhotoUrl(photoModal.url)}
                  alt={photoModal.title}
                  className="max-h-[420px] w-auto object-contain rounded-lg shadow-inner"
                  onError={(e: any) => {
                    e.target.style.display = "none";
                  }}
                />
              </div>
              <div className="w-full flex items-center justify-between mt-3 text-xs text-slate-400">
                <span>Pratinjau Foto</span>
                <a
                  href={getPhotoUrl(photoModal.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-400 hover:text-purple-300 hover:underline flex items-center gap-1 text-[11px]"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Buka Ukuran Penuh</span>
                </a>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setPhotoModal({ isOpen: false, title: "", subtitle: "", url: "" })}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
