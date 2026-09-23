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
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

// Helper konversi index angka ke huruf kolom Excel (0 -> A, 25 -> Z, 26 -> AA, dst)
function getColumnLetter(colIndex: number): string {
  let letter = "";
  colIndex++; // 1-indexed
  while (colIndex > 0) {
    const rem = (colIndex - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    colIndex = Math.floor((colIndex - 1) / 26);
  }
  return letter;
}

export default function CategorySheetPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [sheetData, setSheetData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewStage, setViewStage] = useState<"all" | "kualifikasi" | "eliminasi" | "aduan">("all");
  const [sortBy, setSortBy] = useState<"gbt" | "reg_asc" | "rank_kual" | "name">("gbt");

  // Load Categories list
  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        const sorted = sortCategoriesCanonical(res.categories);
        setCategories(sorted);
        if (!selectedCatId && sorted.length > 0) {
          setSelectedCatId(sorted[0].id);
        }
      } else if (res.message) {
        toast.error(res.message);
      }
    } catch (err: any) {
      console.error("Gagal memuat kategori:", err);
      toast.error(err?.message || "Gagal memuat kategori");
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

  const activeCategory = sheetData?.category || categories.find((c) => c.id === selectedCatId);
  const numRambahanKual = activeCategory?.rambahanKualifikasi || 6;
  const numRambahanElim = activeCategory?.rambahanEliminasi || 6;

  // Filtered & Sorted rows based on search, status & sort option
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
          r.sekolah.toLowerCase().includes(q) ||
          (r.nisn && r.nisn.toLowerCase().includes(q)) ||
          (r.noKta && r.noKta.toLowerCase().includes(q)) ||
          (r.provinsi && r.provinsi.toLowerCase().includes(q)) ||
          (r.kabupatenKota && r.kabupatenKota.toLowerCase().includes(q))
      );
    }

    if (filterStatus === "LUNAS") {
      list = list.filter((r) => r.status === "LUNAS");
    } else if (filterStatus === "PENDING") {
      list = list.filter((r) => r.status !== "LUNAS");
    } else if (filterStatus === "HADIR") {
      list = list.filter((r) => r.hadir);
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === "reg_asc") {
        return (a.regOrder ?? 0) - (b.regOrder ?? 0);
      }
      if (sortBy === "rank_kual") {
        const rA = a.kualifikasi?.rank ?? 9999;
        const rB = b.kualifikasi?.rank ?? 9999;
        if (rA !== rB) return rA - rB;
        const tA = a.kualifikasi?.total ?? -1;
        const tB = b.kualifikasi?.total ?? -1;
        return tB - tA;
      }
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      // Default: "gbt"
      const gA = typeof a.gelombang === "number" ? a.gelombang : 999;
      const gB = typeof b.gelombang === "number" ? b.gelombang : 999;
      if (gA !== gB) return gA - gB;

      const bA = typeof a.bantalan === "number" ? a.bantalan : 999;
      const bB = typeof b.bantalan === "number" ? b.bantalan : 999;
      if (bA !== bB) return bA - bB;

      const tA = a.target && a.target !== "-" ? a.target : "Z";
      const tB = b.target && b.target !== "-" ? b.target : "Z";
      if (tA !== tB) return tA.localeCompare(tB);

      return (a.regOrder ?? 0) - (b.regOrder ?? 0);
    });

    return list;
  }, [sheetData, search, filterStatus, sortBy]);

  // Download as Excel (.xlsx) dengan SheetJS (xlsx)
  const handleExportExcel = async () => {
    if (!sheetData || !filteredRows.length) {
      toast.error("Tidak ada data untuk diekspor");
      return;
    }

    const cat = sheetData.category;
    const headers = [
      "No",
      "No Urut Daftar",
      "ID Peserta",
      "Nama Atlet",
      "Jenis Kelamin",
      "Tanggal Lahir",
      "Umur",
      "Klub / Kontingen",
      "Asal Sekolah",
      "NISN",
      "No. KTA",
      "Kabupaten/Kota",
      "Provinsi",
      "Gelombang",
      "No Bantalan",
      "Face Target",
      "Slot G-BT",
    ];

    // Tambah Rambahan Kualifikasi
    for (let i = 1; i <= numRambahanKual; i++) {
      headers.push(`R${i} (Kual)`);
    }
    headers.push(
      "Total Kualifikasi",
      "Jml 5 (Kual)",
      "Jml 6 (Kual)",
      "Jml + (Kual)",
      "Rank Kualifikasi"
    );

    // Tambah Rambahan Eliminasi
    for (let i = 1; i <= numRambahanElim; i++) {
      headers.push(`R${i} (Elim)`);
    }
    headers.push("Total Eliminasi", "Rank Eliminasi", "Lolos Aduan");

    // Tambah Babak Aduan Lengkap (5 Babak + Seed + Medali)
    headers.push(
      "Seed Aduan",
      "Babak 1/16",
      "Babak 1/8",
      "Quarter Final (1/4)",
      "Semi Final (1/2)",
      "Final / Juara 3",
      "Hasil Medali Aduan",
      "Status Tagihan",
      "Kehadiran",
      "WhatsApp",
      "Email",
      "No. Surat",
      "Gelar Juara"
    );

    const dataRows = filteredRows.map((r, i) => {
      const row: (string | number)[] = [
        i + 1,
        r.regOrder ?? (i + 1),
        r.uniqueId || "",
        r.name || "",
        r.gender || "",
        r.birthDate || "",
        r.age ?? "",
        r.kontingen || "",
        r.sekolah || "",
        r.nisn && r.nisn !== "-" ? r.nisn : "-",
        r.noKta && r.noKta !== "-" ? r.noKta : "-",
        r.kabupatenKota || "-",
        r.provinsi || "-",
        r.gelombang ?? "",
        r.bantalan ?? "",
        r.target || "",
        r.gbt || "",
      ];

      // Kualifikasi rambahan
      for (let k = 0; k < numRambahanKual; k++) {
        row.push(r.kualifikasi?.rambahanTotals?.[k] ?? "");
      }
      row.push(
        r.kualifikasi?.total ?? "",
        r.kualifikasi?.jml5 ?? "",
        r.kualifikasi?.jml6 ?? "",
        r.kualifikasi?.jmlPlus ?? "",
        r.kualifikasi?.rank ?? ""
      );

      // Eliminasi rambahan
      for (let e = 0; e < numRambahanElim; e++) {
        row.push(r.eliminasi?.rambahanTotals?.[e] ?? "");
      }
      row.push(
        r.eliminasi?.total ?? "",
        r.eliminasi?.rank ?? "",
        r.eliminasi?.isPass ? "YA" : "TIDAK"
      );

      // Aduan 5 Babak + Status
      row.push(
        r.aduan?.seed ?? "",
        r.aduan?.r16 || "",
        r.aduan?.r8 || "",
        r.aduan?.r4 || "",
        r.aduan?.r2 || "",
        r.aduan?.finalJ3 || "",
        r.aduan?.result || "",
        r.status || "",
        r.hadir ? "Hadir" : "Belum",
        r.whatsapp ? String(r.whatsapp) : "",
        r.email || "",
        r.certificateNumber || "-",
        r.juaraLabel || "-"
      );

      return row;
    });

    try {
      const XLSX = await import("xlsx");
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
      const workbook = XLSX.utils.book_new();
      const sheetName = (cat.name || "Sheet").slice(0, 31).replace(/[:\\/?*\[\]]/g, " ");
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      
      const fileName = `Sheet_${cat.slug || "kategori"}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(workbook, fileName);
      toast.success(`Berhasil mengunduh Excel (.xlsx) ${cat.name}`);
    } catch (err) {
      console.error("Gagal ekspor Excel:", err);
      toast.error("Gagal membuat file Excel");
    }
  };

  // Download as CSV (Include all rambahan scores + 5 aduan rounds + global registration order)
  const handleExportCSV = () => {
    if (!sheetData || !filteredRows.length) {
      toast.error("Tidak ada data untuk diekspor");
      return;
    }

    const cat = sheetData.category;
    const headers = [
      "No",
      "No Urut Daftar",
      "ID Peserta",
      "Nama Atlet",
      "Jenis Kelamin",
      "Tanggal Lahir",
      "Umur",
      "Klub / Kontingen",
      "Asal Sekolah",
      "NISN",
      "No. KTA",
      "Kabupaten/Kota",
      "Provinsi",
      "Gelombang",
      "No Bantalan",
      "Face Target",
      "Slot G-BT",
    ];

    // Tambah Rambahan Kualifikasi
    for (let i = 1; i <= numRambahanKual; i++) {
      headers.push(`R${i} (Kual)`);
    }
    headers.push(
      "Total Kualifikasi",
      "Jml 5 (Kual)",
      "Jml 6 (Kual)",
      "Jml + (Kual)",
      "Rank Kualifikasi"
    );

    // Tambah Rambahan Eliminasi
    for (let i = 1; i <= numRambahanElim; i++) {
      headers.push(`R${i} (Elim)`);
    }
    headers.push("Total Eliminasi", "Rank Eliminasi", "Lolos Aduan");

    // Tambah Babak Aduan Lengkap (5 Babak + Seed + Medali)
    headers.push(
      "Seed Aduan",
      "Babak 1/16",
      "Babak 1/8",
      "Quarter Final (1/4)",
      "Semi Final (1/2)",
      "Final / Juara 3",
      "Hasil Medali Aduan",
      "Status Tagihan",
      "Kehadiran",
      "WhatsApp",
      "Email",
      "No. Surat",
      "Gelar Juara"
    );

    const csvRows = filteredRows.map((r, i) => {
      const row: (string | number)[] = [
        i + 1,
        r.regOrder ?? (i + 1),
        `"${r.uniqueId}"`,
        `"${r.name}"`,
        r.gender,
        `"${r.birthDate}"`,
        r.age,
        `"${r.kontingen}"`,
        `"${r.sekolah}"`,
        r.nisn && r.nisn !== "-" ? `'${r.nisn}` : `"-"`,
        r.noKta && r.noKta !== "-" ? `'${r.noKta}` : `"-"`,
        `"${r.kabupatenKota || "-"}"`,
        `"${r.provinsi || "-"}"`,
        r.gelombang,
        r.bantalan,
        r.target,
        `"${r.gbt}"`,
      ];

      // Kualifikasi rambahan
      for (let k = 0; k < numRambahanKual; k++) {
        row.push(r.kualifikasi?.rambahanTotals?.[k] ?? "");
      }
      row.push(
        r.kualifikasi?.total ?? "",
        r.kualifikasi?.jml5 ?? "",
        r.kualifikasi?.jml6 ?? "",
        r.kualifikasi?.jmlPlus ?? "",
        r.kualifikasi?.rank ?? ""
      );

      // Eliminasi rambahan
      for (let e = 0; e < numRambahanElim; e++) {
        row.push(r.eliminasi?.rambahanTotals?.[e] ?? "");
      }
      row.push(
        r.eliminasi?.total ?? "",
        r.eliminasi?.rank ?? "",
        r.eliminasi?.isPass ? "YA" : "TIDAK"
      );

      // Aduan 5 Babak + Status
      row.push(
        r.aduan?.seed ?? "",
        `"${r.aduan?.r16 || ""}"`,
        `"${r.aduan?.r8 || ""}"`,
        `"${r.aduan?.r4 || ""}"`,
        `"${r.aduan?.r2 || ""}"`,
        `"${r.aduan?.finalJ3 || ""}"`,
        `"${r.aduan?.result || ""}"`,
        r.status,
        r.hadir ? "Hadir" : "Belum",
        `'${r.whatsapp}`,
        `"${r.email}"`,
        `"${r.certificateNumber || "-"}"`,
        `"${r.juaraLabel || "-"}"`
      );

      return row;
    });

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

  // Visibility Flags
  const showGBT = viewStage === "all" || viewStage === "kualifikasi";
  const showKual = viewStage === "all" || viewStage === "kualifikasi";
  const showElim = viewStage === "all" || viewStage === "eliminasi";
  const showAduan = viewStage === "all" || viewStage === "aduan";

  // Hitung total kolom untuk membuat Header Huruf Excel (A, B, C...)
  const totalColsCount =
    11 + // Identitas & Wilayah (Row, No. Urut, ID, Nama, Gender, Klub, Sekolah, NISN, No. KTA, Kab/Kota, Provinsi)
    (showGBT ? 4 : 0) + // G-BT (Gel, Btl, Tgt, Slot)
    (showKual ? numRambahanKual + 5 : 0) + // Kual (R1..RN, Total, Jml 5, 6, +, Rank)
    (showElim ? numRambahanElim + 3 : 0) + // Elim (R1..RN, Total, Rank, Lolos)
    (showAduan ? 7 : 0) + // Aduan (Seed, 1/16, 1/8, 1/4, 1/2, Final/J3, Medali)
    5; // Status & Kontak + Sertifikat (Tagihan, Absen, WA, No. Surat, Juara)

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
                Tampilan tabular menyeluruh data atlet, nomor bantalan G-BT, serta skor Kualifikasi, Eliminasi, dan 5 Babak Aduan
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcel}
            disabled={loading || !filteredRows.length}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-3.5 py-2 rounded-lg text-xs font-bold shadow-md shadow-emerald-950/40 transition-all cursor-pointer disabled:opacity-50"
            title="Download file Excel resmi (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={loading || !filteredRows.length}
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
            =SHEET(&quot;{activeCategory?.name}&quot;; Total: {filteredRows.length} Atlet; Kual: {numRambahanKual} Rambahan; Elim: {numRambahanElim} Rambahan; Aduan: 5 Babak)
          </span>
        </div>

        {/* View Mode, Sort & Search */}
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
              <Trophy className="w-3 h-3" />
              <span>Eliminasi</span>
            </button>
            <button
              onClick={() => setViewStage("aduan")}
              className={`px-2.5 py-1 rounded font-medium transition-all flex items-center gap-1 ${
                viewStage === "aduan" ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Swords className="w-3 h-3" />
              <span>Aduan (5 Babak)</span>
            </button>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
              title="Pilih Urutan Tampilan"
            >
              <option value="gbt" className="bg-slate-900 text-white">Urutkan: Posisi Bantalan (G-BT)</option>
              <option value="reg_asc" className="bg-slate-900 text-white">Urutkan: No. Urut Pendaftaran Asli</option>
              <option value="rank_kual" className="bg-slate-900 text-white">Urutkan: Ranking Kualifikasi</option>
              <option value="name" className="bg-slate-900 text-white">Urutkan: Nama Atlet (A-Z)</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500 outline-none cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="LUNAS">Hanya Lunas</option>
            <option value="PENDING">Belum Lunas</option>
            <option value="HADIR">Telah Hadir (Absen)</option>
          </select>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari atlet / ID / klub / bantalan..."
              className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 w-52"
            />
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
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
            {/* Row 0: Column Letters (Google Sheets Style: A, B, C, D... AA, AB...) */}
            <thead className="bg-slate-950 text-slate-500 font-mono text-[10px] select-none border-b border-slate-800 sticky top-0 z-30">
              <tr>
                <th className="w-10 text-center border-r border-slate-800 py-1 bg-slate-950">#</th>
                {[...Array(totalColsCount - 1)].map((_, colIdx) => (
                  <th
                    key={colIdx}
                    className="text-center border-r border-slate-800 py-1 bg-slate-950 font-semibold"
                  >
                    {getColumnLetter(colIdx)}
                  </th>
                ))}
              </tr>
            </thead>

            {/* Row 1: Merged Stage Group Headers */}
            <thead className="sticky top-6 z-20 font-bold uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="bg-slate-950 border-r border-slate-800 py-2.5 px-2 text-center" colSpan={11}>
                  IDENTITAS ATLET, SEKOLAH & WILAYAH
                </th>

                {showGBT && (
                  <th className="bg-slate-900 border-r border-slate-800 py-2.5 px-2 text-center text-slate-300" colSpan={4}>
                    NOMOR BANTALAN (G-BT)
                  </th>
                )}

                {showKual && (
                  <th
                    className="bg-emerald-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-emerald-300"
                    colSpan={numRambahanKual + 5}
                  >
                    1. TAHAP KUALIFIKASI ({numRambahanKual} RAMBAHAN)
                  </th>
                )}

                {showElim && (
                  <th
                    className="bg-amber-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-amber-300"
                    colSpan={numRambahanElim + 3}
                  >
                    2. TAHAP ELIMINASI ({numRambahanElim} RAMBAHAN)
                  </th>
                )}

                {showAduan && (
                  <th className="bg-blue-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-blue-300" colSpan={7}>
                    3. TAHAP ADUAN (BAGAN 5 BABAK)
                  </th>
                )}

                <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={3}>
                  STATUS & KONTAK
                </th>
                <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={2}>
                  SERTIFIKAT
                </th>
              </tr>

              {/* Row 2: Detailed Column Titles */}
              <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase font-semibold border-b border-slate-800">
                <th className="py-2 px-2 text-center border-r border-slate-800">Row</th>
                <th className="py-2 px-2 text-center border-r border-slate-800 text-slate-300" title="Nomor Urut Pendaftaran Global Master Spreadsheet">
                  No. Urut
                </th>
                <th className="py-2 px-2.5 border-r border-slate-800 text-slate-200">ID Peserta</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-100">Nama Atlet</th>
                <th className="py-2 px-2 text-center border-r border-slate-800">L/P</th>
                <th className="py-2 px-3 border-r border-slate-800">Klub / Kontingen</th>
                <th className="py-2 px-3 border-r border-slate-800">Asal Sekolah</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-mono whitespace-nowrap">NISN</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-mono whitespace-nowrap">No. KTA</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-medium whitespace-nowrap">Kabupaten / Kota</th>
                <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-medium whitespace-nowrap">Provinsi</th>

                {/* G-BT Columns */}
                {showGBT && (
                  <>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Gel.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Btl.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800">Tgt.</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 font-bold text-slate-200">G-BT Slot</th>
                  </>
                )}

                {/* Kualifikasi Columns with Dynamic Rambahan */}
                {showKual && (
                  <>
                    {[...Array(numRambahanKual)].map((_, idx) => (
                      <th
                        key={idx}
                        className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400/90 font-mono"
                        title={`Skor Rambahan ${idx + 1}`}
                      >
                        R{idx + 1}
                      </th>
                    ))}
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold bg-emerald-950/40">
                      Total Skor
                    </th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 5</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 6</th>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml +</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold bg-emerald-950/40">
                      Rank
                    </th>
                  </>
                )}

                {/* Eliminasi Columns with Dynamic Rambahan */}
                {showElim && (
                  <>
                    {[...Array(numRambahanElim)].map((_, idx) => (
                      <th
                        key={idx}
                        className="py-2 px-1 text-center border-r border-slate-800 text-amber-400/90 font-mono"
                        title={`Skor Rambahan ${idx + 1}`}
                      >
                        R{idx + 1}
                      </th>
                    ))}
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold bg-amber-950/40">
                      Total Elim.
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold">
                      Rank Elim.
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300">
                      Lolos Aduan
                    </th>
                  </>
                )}

                {/* Aduan Columns: 5 Babak + Seed + Medali */}
                {showAduan && (
                  <>
                    <th className="py-2 px-1 text-center border-r border-slate-800 text-blue-300">Seed</th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Babak 1/16 (32 Besar)">
                      1/16
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Babak 1/8 (16 Besar)">
                      1/8
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Quarter Final (Perempat Final)">
                      1/4 (QF)
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Semi Final">
                      1/2 (SF)
                    </th>
                    <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Final & Perebutan Juara 3">
                      Final / J3
                    </th>
                    <th className="py-2 px-3 text-center border-r border-slate-800 text-blue-300 font-bold bg-blue-950/40">
                      Hasil / Medali
                    </th>
                  </>
                )}

                {/* Status & Kontak Columns */}
                <th className="py-2 px-2 text-center border-r border-slate-800">Tagihan</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800">Absen</th>
                  <th className="py-2 px-2 border-r border-slate-800">WhatsApp</th>
                  <th className="py-2 px-2 border-r border-slate-800">No. Surat</th>
                  <th className="py-2 px-2 border-r border-slate-800">Gelar Juara</th>
              </tr>
            </thead>

            {/* Table Body (Spreadsheet Cells) */}
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {loading ? (
                <tr>
                  <td colSpan={totalColsCount} className="py-16 text-center text-slate-500 font-sans">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    <span>Memuat lembar spreadsheet kategori...</span>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={totalColsCount} className="py-16 text-center text-slate-500 font-sans">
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

                      {/* No. Urut Pendaftaran Global Master Spreadsheet */}
                      <td className="py-1.5 px-2 text-center text-slate-300 border-r border-slate-800/80 font-bold" title="Nomor Urut Pendaftaran Global Master">
                        {r.regOrder ?? r.no}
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

                      {/* NISN */}
                      <td className="py-1.5 px-3 font-mono text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.nisn && r.nisn !== "-" ? (
                          r.nisn
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* No. KTA */}
                      <td className="py-1.5 px-3 font-mono text-emerald-400 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.noKta && r.noKta !== "-" ? (
                          r.noKta
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* Kabupaten / Kota */}
                      <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.kabupatenKota && r.kabupatenKota !== "-" ? (
                          r.kabupatenKota
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* Provinsi */}
                      <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                        {r.provinsi && r.provinsi !== "-" ? (
                          r.provinsi
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      {/* G-BT Columns */}
                      {showGBT && (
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

                      {/* Kualifikasi: Rambahan 1..N + Total + Detail */}
                      {showKual && (
                        <>
                          {[...Array(numRambahanKual)].map((_, kIdx) => {
                            const val = r.kualifikasi?.rambahanTotals?.[kIdx];
                            return (
                              <td
                                key={kIdx}
                                className="py-1.5 px-1 text-center border-r border-slate-800/80 text-emerald-400/90"
                              >
                                {val !== undefined && val !== null ? val : "-"}
                              </td>
                            );
                          })}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300 bg-emerald-950/20">
                            {r.kualifikasi?.total !== null && r.kualifikasi?.total !== undefined
                              ? r.kualifikasi.total
                              : "-"}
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
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300 bg-emerald-950/20">
                            {r.kualifikasi?.rank ? `#${r.kualifikasi.rank}` : "-"}
                          </td>
                        </>
                      )}

                      {/* Eliminasi: Rambahan 1..N + Total + Detail */}
                      {showElim && (
                        <>
                          {[...Array(numRambahanElim)].map((_, eIdx) => {
                            const val = r.eliminasi?.rambahanTotals?.[eIdx];
                            return (
                              <td
                                key={eIdx}
                                className="py-1.5 px-1 text-center border-r border-slate-800/80 text-amber-400/90"
                              >
                                {val !== undefined && val !== null ? val : "-"}
                              </td>
                            );
                          })}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-amber-300 bg-amber-950/20">
                            {r.eliminasi?.total !== null && r.eliminasi?.total !== undefined
                              ? r.eliminasi.total
                              : "-"}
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

                      {/* Aduan (Bagan) 5 Babak + Seed + Medali */}
                      {showAduan && (
                        <>
                          {/* Seed */}
                          <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-blue-300 font-mono">
                            {r.aduan?.seed ? `#${r.aduan.seed}` : "-"}
                          </td>

                          {/* Babak 1/16 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {r.aduan?.r16 || "-"}
                          </td>

                          {/* Babak 1/8 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {r.aduan?.r8 || "-"}
                          </td>

                          {/* Quarter Final 1/4 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {r.aduan?.r4 || "-"}
                          </td>

                          {/* Semi Final 1/2 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                            {r.aduan?.r2 || "-"}
                          </td>

                          {/* Final / Juara 3 */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-semibold text-blue-200 font-mono text-[10px]">
                            {r.aduan?.finalJ3 || "-"}
                          </td>

                          {/* Hasil / Medali */}
                          <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold font-sans">
                            {r.aduan?.result && r.aduan.result !== "-" ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] ${
                                  r.aduan.result.includes("Juara 1") || r.aduan.result.includes("🥇")
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                    : r.aduan.result.includes("Juara 2") || r.aduan.result.includes("🥈")
                                    ? "bg-slate-300/20 text-slate-200 border border-slate-300/40"
                                    : r.aduan.result.includes("Juara 3") || r.aduan.result.includes("🥉")
                                    ? "bg-amber-700/20 text-amber-400 border border-amber-700/40"
                                    : "text-blue-300"
                                }`}
                              >
                                {r.aduan.result}
                              </span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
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
                      <td className="py-1.5 px-2 text-slate-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                        {r.whatsapp}
                      </td>
                      <td className="py-1.5 px-2 text-amber-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                        {r.certificateNumber || "-"}
                      </td>
                      <td className="py-1.5 px-2 text-emerald-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                        {r.juaraLabel || "-"}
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
