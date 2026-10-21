"use client";

import React from "react";
import Link from "next/link";
import { Search, RefreshCw, UserPlus, FileSpreadsheet } from "lucide-react";

interface ParticipantsToolbarProps {
  search: string;
  setSearch: (val: string) => void;
  handleSearchSubmit: (e: React.FormEvent) => void;
  selectedCat: string;
  setSelectedCat: (val: string) => void;
  categories: Array<{ id: string; name: string }>;
  selectedStatus: string;
  setSelectedStatus: (val: string) => void;
  loading: boolean;
  onRefresh: () => void;
  onOpenAddModal: () => void;
}

export function ParticipantsToolbar({
  search,
  setSearch,
  handleSearchSubmit,
  selectedCat,
  setSelectedCat,
  categories,
  selectedStatus,
  setSelectedStatus,
  loading,
  onRefresh,
  onOpenAddModal,
}: ParticipantsToolbarProps) {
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
            onClick={onOpenAddModal}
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
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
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
    </div>
  );
}
