"use client";

import {
  FileSpreadsheet,
  Search,
  Download,
  Printer,
  RefreshCw,
  ArrowUpDown,
  Filter,
  Plus,
  Edit2,
} from "lucide-react";

interface Props {
  categories: any[];
  selectedCatId: string;
  onSelectCategory: (id: string) => void;
  loading: boolean;
  onRefresh: () => void;
  isSocketConnected: boolean;
  onExportExcel: () => void;
  onExportCSV: () => void;
  hasRows: boolean;

  search: string;
  onSearchChange: (val: string) => void;
  filterStatus: string;
  onFilterStatusChange: (val: string) => void;
  viewStage: "all" | "kualifikasi" | "eliminasi" | "aduan";
  onViewStageChange: (val: "all" | "kualifikasi" | "eliminasi" | "aduan") => void;
  sortBy: "gbt" | "reg_asc" | "rank_kual" | "name";
  onSortByChange: (val: "gbt" | "reg_asc" | "rank_kual" | "name") => void;

  totalAthletes: number;
  filteredCount: number;
  lunasCount: number;
  hadirCount: number;
  onAddCategory?: () => void;
  onEditCategory?: () => void;
}

export function CategorySheetToolbar({
  categories,
  selectedCatId,
  onSelectCategory,
  loading,
  onRefresh,
  isSocketConnected,
  onExportExcel,
  onExportCSV,
  hasRows,
  search,
  onSearchChange,
  filterStatus,
  onFilterStatusChange,
  viewStage,
  onViewStageChange,
  sortBy,
  onSortByChange,
  totalAthletes,
  filteredCount,
  lunasCount,
  hadirCount,
  onAddCategory,
  onEditCategory,
}: Props) {
  return (
    <div className="space-y-4 print:hidden">
      {/* Top Bar / Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>Sheet Pendaftar & Nilai per Kategori</span>
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-normal">
                  Spreadsheet View
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                Tampilan tabular menyeluruh data atlet, nomor bantalan G-BT, serta skor Kualifikasi, Eliminasi, dan 5 Babak Aduan
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Socket Connection Indicator */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg text-xs shadow-sm">
            <span className="relative flex h-2 w-2">
              {isSocketConnected ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </>
              ) : (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </>
              )}
            </span>
            <span className={isSocketConnected ? "text-emerald-400 font-medium" : "text-amber-400 font-medium"}>
              {isSocketConnected ? "Live Socket Aktif" : "Menghubungkan Socket..."}
            </span>
          </div>

          <button
            onClick={onExportExcel}
            disabled={loading || !hasRows}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-3.5 py-2 rounded-lg text-xs font-bold shadow-md shadow-emerald-950/40 transition-all cursor-pointer disabled:opacity-50"
            title="Download file Excel resmi (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            onClick={onExportCSV}
            disabled={loading || !hasRows}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
            title="Download CSV untuk dibuka di spreadsheet lain"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            disabled={loading}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak (PDF)</span>
          </button>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Category Tabs (Google Sheets Tabs Style) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin flex-1">
          {categories.map((c) => {
            const isSelected = selectedCatId === c.id;
            const isOfficial = c.isOfficial || c.slug === "official";

            return (
              <button
                key={c.id}
                onClick={() => onSelectCategory(c.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? isOfficial
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                      : "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "bg-slate-950/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                <span>{c.name}</span>
                {isOfficial && (
                  <span className="text-[10px] bg-blue-900/60 text-blue-200 px-1.5 py-0.2 rounded font-mono">
                    Official
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Buttons: Edit Current Category & Add Category */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800 shrink-0">
          {onEditCategory && selectedCatId && (
            <button
              type="button"
              onClick={onEditCategory}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition-colors shadow-sm"
              title="Edit Nama, Biaya Pendaftaran, atau Pengaturan Kategori Ini"
            >
              <Edit2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Edit Kategori</span>
            </button>
          )}

          {onAddCategory && (
            <button
              type="button"
              onClick={onAddCategory}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-700/80 hover:bg-emerald-600 active:scale-95 text-white rounded-lg text-xs font-semibold border border-emerald-600/50 transition-colors shadow-sm"
              title="Tambah Kategori Baru ke Database"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tambah Kategori</span>
            </button>
          )}
        </div>
      </div>

      {/* Toolbar: Filters, View Stage Selector, Search & Stats */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Cari nama, ID, klub, sekolah, G-BT..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Filter Status Tagihan & Hadir */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => onFilterStatusChange("all")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                filterStatus === "all" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Semua Status
            </button>
            <button
              onClick={() => onFilterStatusChange("LUNAS")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                filterStatus === "LUNAS" ? "bg-emerald-900/60 text-emerald-300 font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Lunas
            </button>
            <button
              onClick={() => onFilterStatusChange("PENDING")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                filterStatus === "PENDING" ? "bg-amber-900/60 text-amber-300 font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Pending
            </button>
            <button
              onClick={() => onFilterStatusChange("HADIR")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                filterStatus === "HADIR" ? "bg-blue-900/60 text-blue-300 font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Hadir ({hadirCount})
            </button>
          </div>

          {/* View Stage Selector */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => onViewStageChange("all")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                viewStage === "all" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Semua Babak
            </button>
            <button
              onClick={() => onViewStageChange("kualifikasi")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                viewStage === "kualifikasi" ? "bg-emerald-950 text-emerald-300 font-semibold border border-emerald-800/40" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Kualifikasi
            </button>
            <button
              onClick={() => onViewStageChange("eliminasi")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                viewStage === "eliminasi" ? "bg-amber-950 text-amber-300 font-semibold border border-amber-800/40" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Eliminasi
            </button>
            <button
              onClick={() => onViewStageChange("aduan")}
              className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer ${
                viewStage === "aduan" ? "bg-blue-950 text-blue-300 font-semibold border border-blue-800/40" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Aduan (Bagan)
            </button>
          </div>

          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-300">
            <ArrowUpDown className="w-3 h-3 text-slate-500" />
            <span className="text-[11px] text-slate-400">Urutkan:</span>
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as any)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer pr-1"
            >
              <option value="gbt" className="bg-slate-900 text-white">G-BT Slot (Gel. & Bantalan)</option>
              <option value="reg_asc" className="bg-slate-900 text-white">No. Urut Daftar (1, 2, 3..)</option>
              <option value="rank_kual" className="bg-slate-900 text-white">Ranking Kualifikasi</option>
              <option value="name" className="bg-slate-900 text-white">Nama Atlet (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Stats Badges */}
        <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
          <div>
            Total Atlet: <span className="font-bold text-white">{totalAthletes}</span>
          </div>
          {filteredCount !== totalAthletes && (
            <div>
              Tampil: <span className="font-bold text-emerald-400">{filteredCount}</span>
            </div>
          )}
          <div>
            Lunas: <span className="font-bold text-emerald-400">{lunasCount}</span>
          </div>
          <div>
            Hadir: <span className="font-bold text-blue-400">{hadirCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
