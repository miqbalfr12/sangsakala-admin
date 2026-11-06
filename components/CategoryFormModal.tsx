"use client";

import { useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  X,
  Save,
  Trash2,
  AlertTriangle,
  Target,
  DollarSign,
  Users,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  category?: any | null; // null jika mode tambah, object jika edit
  onSuccess: () => void;
}

export default function CategoryFormModal({
  isOpen,
  onClose,
  category,
  onSuccess,
}: Props) {
  if (!isOpen) return null;

  const isEdit = Boolean(category?.id);

  const [name, setName] = useState(category?.name || "");
  const [slug, setSlug] = useState(category?.slug || "");
  const [price, setPrice] = useState(category?.price || 185000);
  const [targetFaceType, setTargetFaceType] = useState(category?.targetFaceType || "RING_6");
  const [gender, setGender] = useState(category?.gender || "All");
  const [maxAge, setMaxAge] = useState<string>(category?.maxAge ? String(category.maxAge) : "");
  const [isOfficial, setIsOfficial] = useState(Boolean(category?.isOfficial));
  const [quotaKualifikasi, setQuotaKualifikasi] = useState<string>(
    category?.quotaKualifikasi ? String(category.quotaKualifikasi) : ""
  );
  const [quotaEliminasi, setQuotaEliminasi] = useState<number>(category?.quotaEliminasi || 32);
  const [quotaAduan, setQuotaAduan] = useState<number>(category?.quotaAduan || 16);

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error("Nama kategori dan slug wajib diisi");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        price: Number(price),
        targetFaceType,
        gender,
        maxAge: maxAge ? Number(maxAge) : null,
        isOfficial,
        quotaKualifikasi: quotaKualifikasi ? Number(quotaKualifikasi) : null,
        quotaEliminasi: Number(quotaEliminasi),
        quotaAduan: Number(quotaAduan),
      };

      const res = isEdit
        ? await fetchApi(`/admin/categories/${category.id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await fetchApi("/admin/categories", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      if (res.success) {
        toast.success(res.message || "Kategori berhasil disimpan!");
        onSuccess();
        onClose();
      } else {
        toast.error(res.message || "Gagal menyimpan kategori");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!category?.id) return;
    if (!confirm(`PERINGATAN:\n\nApakah Anda yakin ingin menghapus kategori '${category.name}'?`)) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetchApi(`/admin/categories/${category.id}`, {
        method: "DELETE",
      });

      if (res.success) {
        toast.success(res.message || "Kategori berhasil dihapus!");
        onSuccess();
        onClose();
      } else {
        toast.error(res.message || "Gagal menghapus kategori");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan saat menghapus");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl overflow-y-auto max-h-[90vh]">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                {isEdit ? "Edit Pengaturan Kategori & Harga" : "Tambah Kategori Baru"}
              </h3>
              <p className="text-[11px] text-slate-400">PostgreSQL 16 Multi-Tenant SSOT</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">Nama Kategori:</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: U9 Putra"
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">Slug (Kode Unik URL):</label>
              <input
                type="text"
                required
                disabled={isEdit}
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                placeholder="u9-pa"
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono disabled:opacity-50"
              />
            </div>
          </div>

          {/* Harga Pendaftaran (Rupiah) */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <label className="text-emerald-400 font-bold flex items-center gap-1.5 text-xs">
              <DollarSign className="w-4 h-4" />
              Biaya / Harga Pendaftaran (Rp):
            </label>
            <input
              type="number"
              required
              min={0}
              step={1000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white font-mono font-bold text-sm rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
            <p className="text-[10px] text-slate-500">
              Nominal yang akan ditagihkan kepada peserta saat checkout pendaftaran online.
            </p>
          </div>

          {/* Gender & Batasan Usia */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">Jenis Kelamin:</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="All">Semua (Campuran / Official)</option>
                <option value="L">Laki-laki (Putra)</option>
                <option value="P">Perempuan (Putri)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-slate-300 font-semibold">Maksimal Usia (Tahun):</label>
              <input
                type="number"
                min={1}
                max={99}
                value={maxAge}
                onChange={(e) => setMaxAge(e.target.value)}
                placeholder="Kosongkan jika Dewasa/Bebas"
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Target Face */}
          <div className="space-y-1">
            <label className="text-slate-300 font-semibold">Tipe Sasaran (Target Face):</label>
            <select
              value={targetFaceType}
              onChange={(e) => setTargetFaceType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-semibold text-emerald-400"
            >
              <option value="RING_6">RING_6 (Standar FESPATI: + bernilai 6 prioritas #1, 6, 5, 4, 3, 2, 1)</option>
              <option value="RING_5">RING_5 (Tradisional: + bernilai 5 prioritas #1, 5, 4, 3, 2, 1)</option>
              <option value="MEGA_MENDUNG">MEGA_MENDUNG (10 Nilai: 10 s/d 1)</option>
              <option value="RING_PUTA">RING_PUTA (2 Poin)</option>
              <option value="PUTA">PUTA (Hit / Miss)</option>
            </select>
          </div>

          {/* Kuota Eliminasi & Aduan */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-slate-400 text-[11px]">Kuota Lolos Eliminasi:</label>
              <select
                value={quotaEliminasi}
                onChange={(e) => setQuotaEliminasi(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
              >
                <option value={64}>64 Besar</option>
                <option value={32}>32 Besar</option>
                <option value={16}>16 Besar</option>
                <option value={8}>8 Besar</option>
                <option value={0}>Tanpa Eliminasi</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-slate-400 text-[11px]">Kuota Bagan Aduan 1v1:</label>
              <select
                value={quotaAduan}
                onChange={(e) => setQuotaAduan(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
              >
                <option value={32}>32 Atlet (1/16 Final)</option>
                <option value={16}>16 Atlet (1/8 Final)</option>
                <option value={8}>8 Atlet (Perempat Final)</option>
                <option value={4}>4 Atlet (Semifinal Langsung)</option>
              </select>
            </div>
          </div>

          {/* Checkbox Official */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isOfficial"
              checked={isOfficial}
              onChange={(e) => setIsOfficial(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-emerald-500 focus:ring-0 cursor-pointer"
            />
            <label htmlFor="isOfficial" className="text-slate-300 cursor-pointer">
              Kategori Pendamping / Official (Non-Tanding)
            </label>
          </div>

          {/* Modal Action Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            {isEdit ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-1.5 px-3 py-2 bg-red-950/40 hover:bg-red-900 text-red-400 hover:text-white rounded-xl font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? "Menghapus..." : "Hapus Kategori"}</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Save className={`w-3.5 h-3.5 ${submitting ? "animate-spin" : ""}`} />
                <span>{submitting ? "Menyimpan..." : isEdit ? "Perbarui Kategori" : "Buat Kategori"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
