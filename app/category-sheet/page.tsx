"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import {
  FileSpreadsheet,
  Search,
  Download,
  Printer,
  RefreshCw,
  Trophy,
  Target,
  Swords,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

export default function CategorySheetPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [sheetData, setSheetData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewStage, setViewStage] = useState<"all" | "kualifikasi" | "eliminasi" | "aduan">("all");

  // Load Categories list
  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        setCategories(res.categories);
        if (!selectedCatId && res.categories.length > 0) {
          setSelectedCatId(res.categories[0].id);
        }
      }
    } catch {
      toast.error("Gagal memuat kategori");
    }
  };

  // Load Sheet Data for selected category
  const loadSheetData = async (catId: string) => {
    if (!catId) return;
    setLoading(true);
    try {
      const res = await fetchApi(`/admin/category-sheet/${catId}`);
      if (res.success) {
        setSheetData(res);
      } else {
        toast.error(res.message || "Gagal memuat data sheet");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedCatId) {
      loadSheetData(selectedCatId);
    }
  }, [selectedCatId]);

  // Filtered rows based on search & status
  const filteredRows = useMemo(() => {
    if (!sheetData?.rows) return [];
    let list = [...sheetData.rows];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.uniqueId.toLowerCase().includes(q) ||
          r.kontingen.toLowerCase().includes(q) ||
          r.gbt.toLowerCase().includes(q) ||
          r.sekolah.toLowerCase().includes(q)
      );
    }

    if (filterStatus === "LUNAS") {
      list = list.filter((r) => r.status === "LUNAS");
    } else if (filterStatus === "PENDING") {
      list = list.filter((r) => r.status !== "LUNAS");
    } else if (filterStatus === "HADIR") {
      list = list.filter((r) => r.hadir);
    }

    return list;
  }, [sheetData, search, filterStatus]);

  // Download as CSV
  const handleExportCSV = () => {
    if (!sheetData || !filteredRows.length) {
      toast.error("Tidak ada data untuk diekspor");
      return;
    }

    const cat = sheetData.category;
    const headers = [
      "No",
      "ID Peserta",
      "Nama Atlet",
      "Jenis Kelamin",
      "Tanggal Lahir",
      "Umur",
      "Klub / Kontingen",
      "Asal Sekolah",
      "Gelombang",
      "No Bantalan",
      "Face Target",
      "Slot G-BT",
      "Total Kualifikasi",
      "Jml 5 (Kual)",
      "Jml 6 (Kual)",
      "Jml + (Kual)",
      "Rank Kualifikasi",
      "Total Eliminasi",
      "Rank Eliminasi",
      "Lolos Aduan",
      "Seed Aduan",
      "Babak Aduan",
      "Hasil Aduan",
      "Status Tagihan",
      "Kehadiran",
      "WhatsApp",
      "Email",
      "Provinsi",
      "Kabupaten/Kota",
    ];

    const csvRows = filteredRows.map((r, i) => [
      i + 1,
      `"${r.uniqueId}"`,
      `"${r.name}"`,
      r.gender,
      `"${r.birthDate}"`,
      r.age,
      `"${r.kontingen}"`,
      `"${r.sekolah}"`,
      r.gelombang,
      r.bantalan,
      r.target,
      `"${r.gbt}"`,
      r.kualifikasi?.total ?? "",
      r.kualifikasi?.jml5 ?? "",
      r.kualifikasi?.jml6 ?? "",
      r.kualifikasi?.jmlPlus ?? "",
      r.kualifikasi?.rank ?? "",
      r.eliminasi?.total ?? "",
      r.eliminasi?.rank ?? "",
      r.eliminasi?.isPass ? "YA" : "TIDAK",
      r.aduan?.seed ?? "",
      `"${r.aduan?.highestRound || ""}"`,
      `"${r.aduan?.result || ""}"`,
      r.status,
      r.hadir ? "Hadir" : "Belum",
      `'${r.whatsapp}`,
      `"${r.email}"`,
      `"${r.provinsi}"`,
      `"${r.kabupatenKota}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...csvRows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Sheet_${cat.slug}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Berhasil mengunduh CSV ${cat.name}`);
  };

  const activeCategory = sheetData?.category || categories.find((c) => c.id === selectedCatId);

  return (
    <div className="space-y-4">
      {/* Top Bar / Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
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
                Tampilan tabular menyeluruh data atlet, nomor bantalan G-BT, serta skor Kualifikasi, Eliminasi, dan Aduan
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            disabled={loading || !filteredRows.length}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-md shadow-emerald-950/40 transition-all cursor-pointer disabled:opacity-50"
            title="Download CSV untuk dibuka di Microsoft Excel atau Google Sheets"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV (Excel)</span>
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
            onClick={() => selectedCatId && loadSheetData(selectedCatId)}
            disabled={loading}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Category Tabs (Google Sheets Tabs Style) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 print:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {categories.map((c) => {
            const isSelected = selectedCatId === c.id;
            const isOfficial = c.isOfficial || c.slug === "official";

            return (
              <button
                key={c.id}
                onClick={() => setSelectedCatId(c.id)}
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
      </div>

      {/* Spreadsheet Formula Bar & Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs print:hidden">
        {/* Formula Bar Look */}
        <div className="flex items-center gap-2 flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 font-mono">
          <span className="text-emerald-400 font-bold select-none">fx</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300 truncate">
            =SHEET(&quot;{activeCategory?.name}&quot;; Total: {filteredRows.length} Atlet; Lunas: {sheetData?.stats?.lunas || 0})
          </span>
        </div>

        {/* View Mode & Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Stage View Selector */}
          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => setViewStage("all")}
              className={`px-2.5 py-1 rounded font-medium transition-all ${
                viewStage === "all" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Semua Kolom
            </button>
            <button
              onClick={() => setViewStage("kualifikasi")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "kualifikasi" ? "bg-emerald-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Target className="w-3 h-3" />
              <span>Kualifikasi</span>
            </button>
            <button
              onClick={() => setViewStage("eliminasi")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "eliminasi" ? "bg-amber-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Swords className="w-3 h-3" />
              <span>Eliminasi</span>
            </button>
            <button
              onClick={() => setViewStage("aduan")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "aduan" ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Trophy className="w-3 h-3" />
              <span>Aduan (Bagan)</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari atlet, klub, ID..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Semua Status</option>
            <option value="LUNAS">Hanya Lunas</option>
            <option value="PENDING">Belum Lunas</option>
            <option value="HADIR">Hadir (Absen)</option>
          </select>
        </div>
      </div>

      {/* Summary Mini Bar */}
      {sheetData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs print:hidden">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Total Pendaftar:</span>
            <strong className="text-white font-mono text-sm">{sheetData.stats?.total || 0} Atlet</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Status LUNAS:</span>
            <strong className="text-emerald-400 font-mono text-sm">{sheetData.stats?.lunas || 0}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Belum Lunas:</span>
            <strong className="text-amber-400 font-mono text-sm">{sheetData.stats?.pending || 0}</strong>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
            <span className="text-slate-400">Telah Hadir (Absen):</span>
            <strong className="text-blue-400 font-mono text-sm">{sheetData.stats?.hadir || 0}</strong>
          </div>
        </div>
      )}

      {/* Spreadsheet Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl print:border-none print:shadow-none">
        <div className="overflow-x-auto max-h-[72vh] scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse font-sans">
            {/* Row 0: Column Letters (Google Sheets Style: A, B, C, D...) */}
            <thead className="bg-slate-950 text-slate-500 font-mono text-[10px] select-none border-b border-slate-800 sticky top-0 z-30">
              <tr>
                <th className="w-10 text-center border-r border-slate-800 py-1 bg-slate-950">#</th>
                <th className="w-12 text-center border-r border-slate-800 py-1 bg-slate-950">A</th>
                <th className="w-24 text-center border-r border-slate-800 py-1 bg-slate-950">B</th>
                <th className="w-48 text-center border-r border-slate-800 py-1 bg-slate-950">C</th>
                <th className="w-10 text-center border-r border-slate-800 py-1 bg-slate-950">D</th>
                <th className="w-40 text-center border-r border-slate-800 py-1 bg-slate-950">E</th>
                <th className="w-36 text-center border-r border-slate-800 py-1 bg-slate-950">F</th>

                {/* Bantalan G-BT Columns */}
                {(viewStage === "all" || viewStage === "kualifikasi") && (
                  <>
                    <th className="w-14 text-center border-r border-slate-800 py-1 bg-slate-950">G</th>
                    <th className="w-14 text-center border-r border-slate-800 py-1 bg-slate-950">H</th>
                    <th className="w-12 text-center border-r border-slate-800 py-1 bg-slate-950">I</th>
                    <th className="w-20 text-center border-r border-slate-800 py-1 bg-slate-950">J</th>
                  </>
                )}

                {/* Kualifikasi Columns */}
                {(viewStage === "all" || viewStage === "kualifikasi") && (
                  <>
                    <th className="w-20 text-center border-r border-slate-800 py-1 bg-emerald-950/40 text-emerald-400">K</th>
                    <th className="w-12 text-center border-r border-slate-800 py-1 bg-emerald-950/40 text-emerald-400">L</th>
                    <th className="w-12 text-center border-r border-slate-800 py-1 bg-emerald-950/40 text-emerald-400">M</th>
                    <th className="w-12 text-center border-r border-slate-800 py-1 bg-emerald-950/40 text-emerald-400">N</th>
                    <th className="w-16 text-center border-r border-slate-800 py-1 bg-emerald-950/40 text-emerald-400">O</th>
                  </>
                )}

                {/* Eliminasi Columns */}
                {(viewStage === "all" || viewStage === "eliminasi") && (
                  <>
                    <th className="w-20 text-center border-r border-slate-800 py-1 bg-amber-950/40 text-amber-400">P</th>
                    <th className="w-16 text-center border-r border-slate-800 py-1 bg-amber-950/40 text-amber-400">Q</th>
                    <th className="w-20 text-center border-r border-slate-800 py-1 bg-amber-950/40 text-amber-400">R</th>
                  </>
                )}

                {/* Aduan Columns */}
                {(viewStage === "all" || viewStage === "aduan") && (
                  <>
                    <th className="w-16 text-center border-r border-slate-800 py-1 bg-blue-950/40 text-blue-400">S</th>
                    <th className="w-24 text-center border-r border-slate-800 py-1 bg-blue-950/40 text-blue-400">T</th>
                    <th className="w-24 text-center border-r border-slate-800 py-1 bg-blue-950/40 text-blue-400">U</th>
                  </>
                )}

                {/* Status Columns */}
                <th className="w-24 text-center border-r border-slate-800 py-1 bg-slate-950">V</th>
                <th className="w-20 text-center border-r border-slate-800 py-1 bg-slate-950">W</th>
                <th className="w-28 text-center border-r border-slate-800 py-1 bg-slate-950">X</th>
              </tr>
            </thead>

            {/* Row 1: Merged Stage Group Headers */}
            <thead className="sticky top-6 z-20 font-bold uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="bg-slate-950 border-r border-slate-800 py-2.5 px-2 text-center" colSpan={7}>
                  IDENTITAS ATLET & SEKOLAH
                </th>

                {(viewStage === "all" || viewStage === "kualifikasi") && (
                  <th className="bg-slate-900 border-r border-slate-800 py-2.5 px-2 text-center text-slate-300" colSpan={4}>
                    NOMOR BANTALAN (G-BT)
                  </th>
                )}

                {(viewStage === "all" || viewStage === "kualifikasi") && (
                  <th className="bg-emerald-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-emerald-300" colSpan={5}>
                    1. TAHAP KUALIFIKASI
                  </th>
                )}

                {(viewStage === "all" || viewStage === "eliminasi") && (
                  <th className="bg-amber-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-amber-300" colSpan={3}>
                    2. TAHAP ELIMINASI
                  </th>
                )}

                {(viewStage === "all" || viewStage === "aduan") && (
                  <th className="bg-blue-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-blue-300" colSpan={3}>
                    3. TAHAP ADUAN (BAGAN)
                  </th>
                )}

                <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={3}>
                  STATUS & KONTAK
                </th>
              </tr>

              {/* Row 2: Detailed Column Titles */}
              <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase font-semibold border-b border-slate-800">
                <th className="py-2 px-2 text-center border-r border-slate-800">Row</th>
                <th className="py-2 px-2 text-center border-r border-slate-800">No. Urut</th>
                <th className="py-2 px-2.5 border-r border-slate-800">ID Peserta</th>
                <th className="py-2 px-3 border-r border-slate-800">Nama Atlet</th>
                <th className="py-2 px-2 text-center border-r border-slate-800">L/P</th>
                <th className="py-2 px-3 border-r border-slate-800">Klub / Kontingen</th>
                <th className="py-2 px-3 border-r border-slate-800">Asal Sekolah</th>

                {(viewStage === "all" || viewStage === "kualifikasi") && (
                  <>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Gel.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Btl.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Tgt.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 font-bold text-slate-200">G-BT Slot</th>
                  </>
                )}

                {(viewStage === "all" || viewStage === "kualifikasi") && (
                  <>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold">Skor Total</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 5</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 6</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml +</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold">Rank</th>
                  </>
                )}

                {(viewStage === "all" || viewStage === "eliminasi") && (
                  <>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold">Skor Elim.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300">Rank Elim.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300">Lolos Aduan</th>
                  </>
                )}

                {(viewStage === "all" || viewStage === "aduan") && (
                  <>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300">Seed</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300">Babak</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-bold">Hasil / Medali</th>
                  </>
                )}

                <th className="py-2 px-2 text-center border-r border-slate-800">Tagihan</th>
                <th className="py-2 px-2 text-center border-r border-slate-800">Absen</th>
                <th className="py-2 px-2 border-r border-slate-800">WhatsApp</th>
              </tr>
            </thead>

            {/* Table Body (Spreadsheet Cells) */}
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {loading ? (
                <tr>
                  <td colSpan={28} className="py-16 text-center text-slate-500 font-sans">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    <span>Memuat lembar spreadsheet kategori...</span>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={28} className="py-16 text-center text-slate-500 font-sans">
                    Tidak ada data peserta ditemukan untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r, idx) => {
                  const isLunas = r.status === "LUNAS";
                  const hasGBT = r.gbt && r.gbt !== "-";

                  return (
                    <tr
                      key={r.pCatId || idx}
                      className="hover:bg-slate-800/50 transition-colors group"
                    >
                      {/* Row Gutter (Spreadsheet Row Number: 1, 2, 3...) */}
                      <td className="py-1.5 px-2 text-center text-slate-600 bg-slate-950/80 border-r border-slate-800 select-none text-[10px]">
                        {idx + 1}
                      </td>

                      {/* No. Urut */}
                      <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                        {r.no}
                      </td>

                      {/* ID Peserta */}
                      <td className="py-1.5 px-2.5 font-bold text-white border-r border-slate-800/80">
                        {r.uniqueId}
                      </td>

                      {/* Nama Atlet */}
                      <td className="py-1.5 px-3 font-sans font-semibold text-slate-100 border-r border-slate-800/80 whitespace-nowrap">
                        {r.name}
                      </td>

                      {/* Gender */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            r.gender === "L"
                              ? "bg-blue-900/40 text-blue-300"
                              : "bg-pink-900/40 text-pink-300"
                          }`}
                        >
                          {r.gender}
                        </span>
                      </td>

                      {/* Klub / Kontingen */}
                      <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap">
                        {r.kontingen}
                      </td>

                      {/* Asal Sekolah */}
                      <td className="py-1.5 px-3 font-sans text-slate-400 border-r border-slate-800/80 whitespace-nowrap">
                        {r.sekolah}
                      </td>

                      {/* G-BT Columns */}
                      {(viewStage === "all" || viewStage === "kualifikasi") && (
                        <>
                          <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                            {r.gelombang}
                          </td>
                          <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                            {r.bantalan}
                          </td>
                          <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80 font-bold">
                            {r.target}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold">
                            {hasGBT ? (
                              <span className="text-red-400 bg-red-950/50 border border-red-800/50 px-2 py-0.5 rounded font-mono">
                                {r.gbt}
                              </span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                        </>
                      )}

                      {/* Kualifikasi Scores */}
                      {(viewStage === "all" || viewStage === "kualifikasi") && (
                        <>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-400 bg-emerald-950/10">
                            {r.kualifikasi?.total !== null ? r.kualifikasi.total : "-"}
                          </td>
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-slate-400">
                            {r.kualifikasi?.jml5 ?? "-"}
                          </td>
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-slate-400">
                            {r.kualifikasi?.jml6 ?? "-"}
                          </td>
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-emerald-400">
                            {r.kualifikasi?.jmlPlus ?? "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300">
                            {r.kualifikasi?.rank ? `#${r.kualifikasi.rank}` : "-"}
                          </td>
                        </>
                      )}

                      {/* Eliminasi Scores */}
                      {(viewStage === "all" || viewStage === "eliminasi") && (
                        <>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-amber-400 bg-amber-950/10">
                            {r.eliminasi?.total !== null ? r.eliminasi.total : "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-amber-300 font-bold">
                            {r.eliminasi?.rank ? `#${r.eliminasi.rank}` : "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                            {r.eliminasi?.isPass ? (
                              <span className="text-emerald-400 font-bold">✓ LOLOS</span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>
                        </>
                      )}

                      {/* Aduan (Bagan) Scores */}
                      {(viewStage === "all" || viewStage === "aduan") && (
                        <>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-blue-300 font-mono">
                            {r.aduan?.seed ? `#${r.aduan.seed}` : "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-sans text-[10px]">
                            {r.aduan?.highestRound || "-"}
                          </td>
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-blue-300 font-sans">
                            {r.aduan?.result || "-"}
                          </td>
                        </>
                      )}

                      {/* Status Tagihan */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isLunas
                              ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/40"
                              : "bg-amber-950/60 text-amber-400 border border-amber-800/40"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>

                      {/* Kehadiran */}
                      <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                        {r.hadir ? (
                          <span className="text-emerald-400 font-bold flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Hadir</span>
                          </span>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>

                      {/* WhatsApp */}
                      <td className="py-1.5 px-2 text-slate-400 border-r border-slate-800/80 whitespace-nowrap">
                        {r.whatsapp}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
