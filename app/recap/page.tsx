"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import {
  MapPin,
  GraduationCap,
  Users,
  Camera,
  Search,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MessageCircle,
  Filter,
  BarChart3,
  School,
  Gift,
  History,
  ShieldAlert,
  FileX,
} from "lucide-react";
import { toast } from "sonner";

type TabType = "sebaran" | "pelajar" | "dewasa" | "official" | "lunas_no_proof" | "freepass";
type PelajarFilter = "ALL" | "NO_NISN_NO_WILAYAH" | "NO_NISN_HAS_WILAYAH" | "HAS_NISN_NO_WILAYAH";
type FreePassView = "LIST" | "LOGS";

function cleanPhoneForWa(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/[^0-9]/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (digits.startsWith("8")) {
    digits = "62" + digits;
  }
  return digits.length >= 10 ? digits : null;
}

function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number | null | undefined) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };

  const csvContent =
    "\uFEFF" +
    [
      headers.map(escapeCell).join(","),
      ...rows.map((row) => row.map(escapeCell).join(",")),
    ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatDateTime(isoStr: string | null | undefined): string {
  if (!isoStr) return "-";
  try {
    const d = new Date(isoStr);
    return d.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoStr;
  }
}

export default function RecapPage() {
  const [activeTab, setActiveTab] = useState<TabType>("sebaran");
  const [pelajarSubFilter, setPelajarSubFilter] = useState<PelajarFilter>("ALL");
  const [freePassSubView, setFreePassSubView] = useState<FreePassView>("LIST");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(true);

  const [data, setData] = useState<{
    summary?: {
      totalPeserta: number;
      totalProvinsi: number;
      totalPelajar: number;
      totalPelajarIncomplete: number;
      pelajarNoNisnNoWilayahCount: number;
      pelajarNoNisnHasWilayahCount: number;
      pelajarHasNisnNoWilayahCount: number;
      totalDewasa: number;
      dewasaIncompleteCount: number;
      totalOfficial: number;
      officialNoPhotoCount: number;
      totalFreePass?: number;
      totalLunasNoProof?: number;
    };
    provinces?: any[];
    pelajarIncomplete?: any[];
    dewasaIncomplete?: any[];
    officialNoPhoto?: any[];
    lunasNoProof?: any[];
    freePassList?: any[];
    freePassLogs?: any[];
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchApi("/admin/recap");
      if (res.success) {
        setData(res);
      } else {
        toast.error(res.message || "Gagal memuat data rekapitulasi");
      }
    } catch (err: any) {
      toast.error("Gagal terhubung ke server API");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered Provinces
  const filteredProvinces = useMemo(() => {
    if (!data?.provinces) return [];
    if (!search.trim()) return data.provinces;
    const q = search.toLowerCase();
    return data.provinces.filter(
      (p) =>
        p.province.toLowerCase().includes(q) ||
        (p.rawVariants && p.rawVariants.some((v: string) => v.toLowerCase().includes(q)))
    );
  }, [data?.provinces, search]);

  // Filtered Pelajar
  const filteredPelajar = useMemo(() => {
    if (!data?.pelajarIncomplete) return [];
    let list = data.pelajarIncomplete;

    if (pelajarSubFilter !== "ALL") {
      list = list.filter((p) => p.subtype === pelajarSubFilter);
    }

    if (selectedCategory) {
      list = list.filter((p) => p.kategori && p.kategori.toLowerCase().includes(selectedCategory.toLowerCase()));
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.uniqueId.toLowerCase().includes(q) ||
          p.orderId.toLowerCase().includes(q) ||
          (p.asalSekolah && p.asalSekolah.toLowerCase().includes(q)) ||
          (p.kontingen && p.kontingen.toLowerCase().includes(q)) ||
          (p.nisn && p.nisn.toLowerCase().includes(q)) ||
          (p.provinsi && p.provinsi.toLowerCase().includes(q)) ||
          (p.kabupatenKota && p.kabupatenKota.toLowerCase().includes(q)) ||
          (p.koordinatorName && p.koordinatorName.toLowerCase().includes(q))
      );
    }

    return list;
  }, [data?.pelajarIncomplete, pelajarSubFilter, selectedCategory, search]);

  // Filtered Dewasa
  const filteredDewasa = useMemo(() => {
    if (!data?.dewasaIncomplete) return [];
    let list = data.dewasaIncomplete;

    if (selectedCategory) {
      list = list.filter((p) => p.kategori && p.kategori.toLowerCase().includes(selectedCategory.toLowerCase()));
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.uniqueId.toLowerCase().includes(q) ||
          p.orderId.toLowerCase().includes(q) ||
          (p.kontingen && p.kontingen.toLowerCase().includes(q)) ||
          (p.provinsi && p.provinsi.toLowerCase().includes(q)) ||
          (p.kabupatenKota && p.kabupatenKota.toLowerCase().includes(q)) ||
          (p.koordinatorName && p.koordinatorName.toLowerCase().includes(q))
      );
    }

    return list;
  }, [data?.dewasaIncomplete, selectedCategory, search]);

  // Filtered Official
  const filteredOfficial = useMemo(() => {
    if (!data?.officialNoPhoto) return [];
    let list = data.officialNoPhoto;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.uniqueId.toLowerCase().includes(q) ||
          p.orderId.toLowerCase().includes(q) ||
          (p.kontingen && p.kontingen.toLowerCase().includes(q)) ||
          (p.koordinatorName && p.koordinatorName.toLowerCase().includes(q)) ||
          (p.contactWa && p.contactWa.includes(q))
      );
    }

    return list;
  }, [data?.officialNoPhoto, search]);

  // Filtered Lunas Tanpa Bukti Bayar
  const filteredLunasNoProof = useMemo(() => {
    if (!data?.lunasNoProof) return [];
    let list = data.lunasNoProof;

    if (selectedCategory) {
      list = list.filter((p) => p.kategori && p.kategori.toLowerCase().includes(selectedCategory.toLowerCase()));
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.uniqueId.toLowerCase().includes(q) ||
          p.orderId.toLowerCase().includes(q) ||
          (p.kontingen && p.kontingen.toLowerCase().includes(q)) ||
          (p.koordinatorName && p.koordinatorName.toLowerCase().includes(q)) ||
          (p.contactWa && p.contactWa.includes(q))
      );
    }

    return list;
  }, [data?.lunasNoProof, selectedCategory, search]);

  // Filtered Free Pass List
  const filteredFreePassList = useMemo(() => {
    if (!data?.freePassList) return [];
    let list = data.freePassList;

    if (selectedCategory) {
      list = list.filter((p) => p.categoryName && p.categoryName.toLowerCase().includes(selectedCategory.toLowerCase()));
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.uniqueId.toLowerCase().includes(q) ||
          p.orderId.toLowerCase().includes(q) ||
          (p.kontingen && p.kontingen.toLowerCase().includes(q)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q)) ||
          (p.koordinatorName && p.koordinatorName.toLowerCase().includes(q))
      );
    }

    return list;
  }, [data?.freePassList, selectedCategory, search]);

  // Filtered Free Pass Logs
  const filteredFreePassLogs = useMemo(() => {
    if (!data?.freePassLogs) return [];
    let list = data.freePassLogs;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (l) =>
          (l.userName && l.userName.toLowerCase().includes(q)) ||
          (l.participantName && l.participantName.toLowerCase().includes(q)) ||
          (l.uniqueId && l.uniqueId.toLowerCase().includes(q)) ||
          (l.orderId && l.orderId.toLowerCase().includes(q)) ||
          (l.categoryName && l.categoryName.toLowerCase().includes(q)) ||
          (l.ipAddress && l.ipAddress.includes(q))
      );
    }

    return list;
  }, [data?.freePassLogs, search]);

  // Handlers Export CSV
  const handleExportProvinces = () => {
    if (!filteredProvinces.length) return;
    const headers = ["No", "Provinsi", "Jumlah Peserta", "Persentase (%)", "Varian Teks Input Peserta"];
    const rows = filteredProvinces.map((p, idx) => [
      idx + 1,
      p.province,
      p.count,
      `${p.percentage}%`,
      p.rawVariants?.join("; ") || "-",
    ]);
    exportToCsv("rekapitulasi_sebaran_provinsi_ihc2026", headers, rows);
    toast.success("File CSV Sebaran Provinsi berhasil diunduh");
  };

  const handleExportPelajar = () => {
    if (!filteredPelajar.length) return;
    const headers = [
      "No",
      "ID Peserta",
      "Order ID",
      "Nama Atlet",
      "Gender",
      "Kategori",
      "Asal Sekolah",
      "Kontingen",
      "NISN",
      "Provinsi",
      "Kabupaten/Kota",
      "Bagian Kosong",
      "Koordinator",
      "No Kontak WA",
      "Status Bayar",
    ];
    const rows = filteredPelajar.map((p, idx) => [
      idx + 1,
      p.uniqueId,
      p.orderId,
      p.name,
      p.gender,
      p.kategori,
      p.asalSekolah,
      p.kontingen,
      p.nisn,
      p.provinsi,
      p.kabupatenKota,
      p.missing,
      p.koordinatorName,
      p.contactWa,
      p.paymentStatus,
    ]);
    exportToCsv(`rekap_pelajar_belum_lengkap_${pelajarSubFilter.toLowerCase()}`, headers, rows);
    toast.success("File CSV Pelajar Belum Lengkap berhasil diunduh");
  };

  const handleExportDewasa = () => {
    if (!filteredDewasa.length) return;
    const headers = [
      "No",
      "ID Peserta",
      "Order ID",
      "Nama Atlet",
      "Gender",
      "Kategori",
      "Kontingen",
      "Provinsi",
      "Kabupaten/Kota",
      "Bagian Kosong",
      "Koordinator",
      "No Kontak WA",
      "Status Bayar",
    ];
    const rows = filteredDewasa.map((p, idx) => [
      idx + 1,
      p.uniqueId,
      p.orderId,
      p.name,
      p.gender,
      p.kategori,
      p.kontingen,
      p.provinsi,
      p.kabupatenKota,
      p.missing,
      p.koordinatorName,
      p.contactWa,
      p.paymentStatus,
    ]);
    exportToCsv("rekap_dewasa_belum_lengkap_wilayah", headers, rows);
    toast.success("File CSV Dewasa Belum Lengkap Wilayah berhasil diunduh");
  };

  const handleExportOfficial = () => {
    if (!filteredOfficial.length) return;
    const headers = [
      "No",
      "ID Peserta",
      "Order ID",
      "Nama Official",
      "Kategori",
      "Kontingen",
      "Koordinator",
      "No Kontak WA",
      "Status Foto",
      "Status Bayar",
    ];
    const rows = filteredOfficial.map((p, idx) => [
      idx + 1,
      p.uniqueId,
      p.orderId,
      p.name,
      p.kategori,
      p.kontingen,
      p.koordinatorName,
      p.contactWa,
      "Belum Upload Foto",
      p.paymentStatus,
    ]);
    exportToCsv("rekap_official_belum_upload_foto", headers, rows);
    toast.success("File CSV Official Belum Upload Foto berhasil diunduh");
  };

  const handleExportLunasNoProof = () => {
    if (!filteredLunasNoProof.length) return;
    const headers = [
      "No",
      "ID Peserta",
      "Order ID",
      "Nama Peserta",
      "Kategori",
      "Kontingen",
      "Provinsi",
      "Kabupaten/Kota",
      "Koordinator",
      "No Kontak WA",
      "Status Bayar",
      "Bukti Pembayaran",
    ];
    const rows = filteredLunasNoProof.map((p, idx) => [
      idx + 1,
      p.uniqueId,
      p.orderId,
      p.name,
      p.kategori,
      p.kontingen,
      p.provinsi,
      p.kabupatenKota,
      p.koordinatorName,
      p.contactWa,
      p.paymentStatus,
      "Tanpa Bukti Transfer",
    ]);
    exportToCsv("rekap_lunas_tanpa_bukti_pembayaran", headers, rows);
    toast.success("File CSV Peserta Lunas Tanpa Bukti Pembayaran berhasil diunduh");
  };

  const handleExportFreePassList = () => {
    if (!filteredFreePassList.length) return;
    const headers = [
      "No",
      "ID Peserta",
      "Order ID",
      "Nama Atlet",
      "Kategori",
      "Jenis Free Pass",
      "Status Bayar",
      "Nomor Urut Lunas",
      "Tanggal Verifikasi",
      "Kontingen",
      "Koordinator",
      "Kontak WA",
    ];
    const rows = filteredFreePassList.map((p, idx) => [
      idx + 1,
      p.uniqueId,
      p.orderId,
      p.name,
      p.categoryName,
      p.isFreeBypass ? "Free Bypass Order" : "Free Pass Kategori",
      p.paymentStatus,
      p.paymentSeq || "-",
      formatDateTime(p.verifiedAt),
      p.kontingen,
      p.koordinatorName,
      p.contactWa,
    ]);
    exportToCsv("daftar_peserta_free_pass", headers, rows);
    toast.success("File CSV Peserta Free Pass berhasil diunduh");
  };

  const handleExportFreePassLogs = () => {
    if (!filteredFreePassLogs.length) return;
    const headers = [
      "No",
      "Waktu Log",
      "Akun Panitia (User)",
      "Aksi",
      "Nama Peserta",
      "ID Peserta",
      "Order ID",
      "Kategori",
      "Status Free Pass",
      "Alamat IP",
    ];
    const rows = filteredFreePassLogs.map((l, idx) => [
      idx + 1,
      formatDateTime(l.createdAt),
      l.userName,
      l.action,
      l.participantName,
      l.uniqueId,
      l.orderId,
      l.categoryName,
      l.isFreePass ? "Diaktifkan (Free)" : "Dibatalkan",
      l.ipAddress,
    ]);
    exportToCsv("log_audit_trail_free_pass", headers, rows);
    toast.success("File CSV Log Audit Free Pass berhasil diunduh");
  };

  // WhatsApp reminder message builder
  const openWaChat = (name: string, uniqueId: string, phone: string, issue: string) => {
    const cleanPhone = cleanPhoneForWa(phone);
    if (!cleanPhone) {
      toast.error("Nomor WhatsApp tidak valid atau kosong");
      return;
    }
    const message = `Halo Kak ${name} (${uniqueId}), kami dari Panitia Sangsakala Indonesia Horsebow Competition 2026 ingin mengonfirmasi terkait data pendaftaran Anda yang masih belum lengkap: ${issue}. Mohon untuk dapat melengkapi data tersebut. Terima kasih!`;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-600/10 border border-red-500/20 text-red-400 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Rekapitulasi Data Peserta</h1>
              <p className="text-xs text-slate-400">
                Pusat monitoring sebaran provinsi, pengecekan kelengkapan data atlet, dan audit log free pass IHC 2026
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      {/* KPI Cards Grid (5 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* 1. Sebaran Provinsi */}
        <div
          onClick={() => {
            setActiveTab("sebaran");
            setSearch("");
          }}
          className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
            activeTab === "sebaran"
              ? "border-blue-500/60 ring-1 ring-blue-500/40 bg-blue-950/10"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Sebaran Wilayah</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {summary?.totalProvinsi || 0} <span className="text-sm font-normal text-slate-400">Provinsi</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Total {summary?.totalPeserta || 0} atlet & official terdaftar
          </p>
        </div>

        {/* 2. Pelajar Belum Lengkap Data */}
        <div
          onClick={() => {
            setActiveTab("pelajar");
            setSearch("");
          }}
          className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
            activeTab === "pelajar"
              ? "border-amber-500/60 ring-1 ring-amber-500/40 bg-amber-950/10"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Pelajar Belum Lengkap</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-400 mt-2">
            {summary?.totalPelajarIncomplete || 0}{" "}
            <span className="text-sm font-normal text-slate-400">/ {summary?.totalPelajar || 0}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {summary?.pelajarNoNisnNoWilayahCount || 0} Tanpa NISN & Wilayah
          </p>
        </div>

        {/* 3. Dewasa Belum Lengkap Wilayah */}
        <div
          onClick={() => {
            setActiveTab("dewasa");
            setSearch("");
          }}
          className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
            activeTab === "dewasa"
              ? "border-orange-500/60 ring-1 ring-orange-500/40 bg-orange-950/10"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-orange-400 uppercase tracking-wider">Dewasa Tanpa Wilayah</span>
            <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-orange-400 mt-2">
            {summary?.dewasaIncompleteCount || 0}{" "}
            <span className="text-sm font-normal text-slate-400">/ {summary?.totalDewasa || 0}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Provinsi / Kota belum diisi</p>
        </div>

        {/* 4. Official Belum Upload Foto */}
        <div
          onClick={() => {
            setActiveTab("official");
            setSearch("");
          }}
          className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
            activeTab === "official"
              ? "border-rose-500/60 ring-1 ring-rose-500/40 bg-rose-950/10"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">Official Tanpa Foto</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-400 mt-2">
            {summary?.officialNoPhotoCount || 0}{" "}
            <span className="text-sm font-normal text-slate-400">/ {summary?.totalOfficial || 0}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Belum ada pasfoto ID Card</p>
        </div>

        {/* 5. Lunas Tanpa Bukti Bayar */}
        <div
          onClick={() => {
            setActiveTab("lunas_no_proof");
            setSearch("");
          }}
          className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
            activeTab === "lunas_no_proof"
              ? "border-purple-500/60 ring-1 ring-purple-500/40 bg-purple-950/10"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Lunas Tanpa Bukti</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <FileX className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-purple-400 mt-2">
            {summary?.totalLunasNoProof || data?.lunasNoProof?.length || 0}{" "}
            <span className="text-sm font-normal text-slate-400">Peserta</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Status LUNAS, Bukti Kosong</p>
        </div>

        {/* 6. Free Pass Audit */}
        <div
          onClick={() => {
            setActiveTab("freepass");
            setSearch("");
          }}
          className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
            activeTab === "freepass"
              ? "border-emerald-500/60 ring-1 ring-emerald-500/40 bg-emerald-950/10"
              : "border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Log Free Pass</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Gift className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2">
            {summary?.totalFreePass || data?.freePassList?.length || 0}{" "}
            <span className="text-sm font-normal text-slate-400">Peserta</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {data?.freePassLogs?.length || 0} riwayat audit log
          </p>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => {
            setActiveTab("sebaran");
            setSearch("");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "sebaran"
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>Sebaran Provinsi</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-blue-900/60 text-blue-200">
            {data?.provinces?.length || 0}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("pelajar");
            setSearch("");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "pelajar"
              ? "bg-amber-600 text-white shadow-md shadow-amber-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Pelajar Belum Lengkap</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-900/60 text-amber-200">
            {data?.pelajarIncomplete?.length || 0}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("dewasa");
            setSearch("");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "dewasa"
              ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Dewasa Belum Lengkap Wilayah</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-orange-900/60 text-orange-200">
            {data?.dewasaIncomplete?.length || 0}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("official");
            setSearch("");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "official"
              ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Official Tanpa Foto</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-rose-900/60 text-rose-200">
            {data?.officialNoPhoto?.length || 0}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("lunas_no_proof");
            setSearch("");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "lunas_no_proof"
              ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <FileX className="w-4 h-4" />
          <span>Lunas Tanpa Bukti Bayar</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-purple-900/60 text-purple-200">
            {data?.lunasNoProof?.length || 0}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("freepass");
            setSearch("");
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === "freepass"
              ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>Log & Daftar Free Pass</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-900/60 text-emerald-200">
            {data?.freePassList?.length || 0}
          </span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: SEBARAN PROVINSI */}
      {/* ======================================================== */}
      {activeTab === "sebaran" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari provinsi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <span className="text-xs text-slate-400">
                Menampilkan <strong className="text-white">{filteredProvinces.length}</strong> entitas wilayah
              </span>
              <button
                onClick={handleExportProvinces}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4">Provinsi</th>
                    <th className="py-3 px-4">Distribusi & Proporsi</th>
                    <th className="py-3 px-4 text-center">Jumlah Peserta</th>
                    <th className="py-3 px-4 text-center">Persentase</th>
                    <th className="py-3 px-4">Varian Penulisan Peserta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-400" />
                        <span>Memuat data sebaran wilayah...</span>
                      </td>
                    </tr>
                  ) : filteredProvinces.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        Tidak ada data provinsi yang cocok
                      </td>
                    </tr>
                  ) : (
                    filteredProvinces.map((p, idx) => (
                      <tr key={p.province} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 text-center text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-3 px-4 font-semibold text-white">
                          {p.isUnfilled ? (
                            <span className="inline-flex items-center gap-1.5 text-red-400">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {p.province}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                              {p.province}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 min-w-[180px]">
                          <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                p.isUnfilled
                                  ? "bg-red-500"
                                  : idx === 0
                                  ? "bg-gradient-to-r from-blue-500 to-indigo-500"
                                  : "bg-blue-500"
                              }`}
                              style={{ width: `${Math.max(p.percentage, 2)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-white text-sm">
                          {p.count}{" "}
                          <span className="text-[11px] font-normal text-slate-400">atlet</span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-medium text-slate-300">
                          {p.percentage}%
                        </td>
                        <td className="py-3 px-4 text-slate-400 text-[11px]">
                          {p.rawVariants && p.rawVariants.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {p.rawVariants.map((v: string) => (
                                <span
                                  key={v}
                                  className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-300 border border-slate-700"
                                >
                                  {v}
                                </span>
                              ))}
                            </div>
                          ) : (
                            "-"
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: PELAJAR BELUM LENGKAP DATA (U9, U12, U15) */}
      {/* ======================================================== */}
      {activeTab === "pelajar" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" /> Filter Kelengkapan:
            </span>

            <button
              onClick={() => setPelajarSubFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                pelajarSubFilter === "ALL"
                  ? "bg-amber-600 text-white shadow"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              Semua Belum Lengkap ({data?.summary?.totalPelajarIncomplete || 0})
            </button>

            <button
              onClick={() => setPelajarSubFilter("NO_NISN_NO_WILAYAH")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                pelajarSubFilter === "NO_NISN_NO_WILAYAH"
                  ? "bg-red-600 text-white shadow"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              Belum NISN & Belum Wilayah ({data?.summary?.pelajarNoNisnNoWilayahCount || 0})
            </button>

            <button
              onClick={() => setPelajarSubFilter("NO_NISN_HAS_WILAYAH")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                pelajarSubFilter === "NO_NISN_HAS_WILAYAH"
                  ? "bg-amber-600 text-white shadow"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              Belum NISN (Wilayah Sudah Ada) ({data?.summary?.pelajarNoNisnHasWilayahCount || 0})
            </button>

            <button
              onClick={() => setPelajarSubFilter("HAS_NISN_NO_WILAYAH")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                pelajarSubFilter === "HAS_NISN_NO_WILAYAH"
                  ? "bg-orange-600 text-white shadow"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              Belum Wilayah (NISN Ada) ({data?.summary?.pelajarHasNisnNoWilayahCount || 0})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama, ID, sekolah, kontingen..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-44 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="">Semua Kategori U</option>
                <option value="U9 Putra">U9 Putra</option>
                <option value="U9 Putri">U9 Putri</option>
                <option value="U12 Putra">U12 Putra</option>
                <option value="U12 Putri">U12 Putri</option>
                <option value="U15 Putra">U15 Putra</option>
                <option value="U15 Putri">U15 Putri</option>
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <span className="text-xs text-slate-400">
                Ditemukan <strong className="text-white">{filteredPelajar.length}</strong> peserta
              </span>
              <button
                onClick={handleExportPelajar}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">No</th>
                    <th className="py-3 px-3">ID & Order</th>
                    <th className="py-3 px-3">Nama Atlet & Kategori</th>
                    <th className="py-3 px-3">Asal Sekolah & Klub</th>
                    <th className="py-3 px-3 text-center">NISN</th>
                    <th className="py-3 px-3">Wilayah (Prov / Kota)</th>
                    <th className="py-3 px-3">Masalah Data</th>
                    <th className="py-3 px-3">Kontak & Follow-up</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-400" />
                        <span>Memuat data pelajar...</span>
                      </td>
                    </tr>
                  ) : filteredPelajar.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-400">
                        Tidak ada data pelajar yang sesuai dengan kriteria filter
                      </td>
                    </tr>
                  ) : (
                    filteredPelajar.map((p, idx) => (
                      <tr key={p.id || p.uniqueId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-amber-400">{p.uniqueId}</span>
                          <div className="text-[10px] text-slate-500 font-mono">{p.orderId}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-slate-300">
                              {p.kategori}
                            </span>
                            <span className="text-[10px] text-slate-500">({p.gender})</span>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-slate-300 flex items-center gap-1">
                            <School className="w-3 h-3 text-slate-500 flex-shrink-0" />
                            <span className="truncate max-w-[160px]">{p.asalSekolah}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                            {p.kontingen}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {p.hasNisn ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-[11px]">
                              <CheckCircle2 className="w-3 h-3" />
                              {p.nisn}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 text-[11px]">
                              <XCircle className="w-3 h-3" />
                              Kosong
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-slate-300 text-[11px]">
                            {p.provinsi !== "-" ? p.provinsi : <span className="text-red-400">Prov: -</span>}
                          </div>
                          <div className="text-slate-400 text-[10px]">
                            {p.kabupatenKota !== "-" ? p.kabupatenKota : <span className="text-red-400">Kota: -</span>}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium border ${
                              p.subtype === "NO_NISN_NO_WILAYAH"
                                ? "bg-red-500/10 text-red-400 border-red-500/30"
                                : p.subtype === "NO_NISN_HAS_WILAYAH"
                                ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                                : "bg-orange-500/10 text-orange-300 border-orange-500/30"
                            }`}
                          >
                            {p.missing}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <div>
                              <div className="text-[11px] text-slate-300 font-mono">{p.contactWa}</div>
                              {p.koordinatorName && p.koordinatorName !== "-" && (
                                <div className="text-[10px] text-slate-500 truncate max-w-[120px]">
                                  Koor: {p.koordinatorName}
                                </div>
                              )}
                            </div>
                            {p.contactWa && p.contactWa !== "-" && (
                              <button
                                onClick={() => openWaChat(p.name, p.uniqueId, p.contactWa, p.missing)}
                                title="Kirim Pesan WhatsApp Pengingat"
                                className="p-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all border border-emerald-600/30 flex-shrink-0"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                              p.paymentStatus === "LUNAS"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            {p.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Link
                            href={`/participants?q=${encodeURIComponent(p.uniqueId)}`}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all"
                          >
                            <span>Edit</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: DEWASA BELUM LENGKAP WILAYAH */}
      {/* ======================================================== */}
      {activeTab === "dewasa" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama, ID, kontingen..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-orange-500"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-44 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-orange-500"
              >
                <option value="">Semua Kategori Dewasa</option>
                <option value="Dewasa Putra">Dewasa Putra</option>
                <option value="Dewasa Putri">Dewasa Putri</option>
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <span className="text-xs text-slate-400">
                Ditemukan <strong className="text-white">{filteredDewasa.length}</strong> peserta dewasa
              </span>
              <button
                onClick={handleExportDewasa}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-orange-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">No</th>
                    <th className="py-3 px-3">ID & Order</th>
                    <th className="py-3 px-3">Nama Atlet & Kategori</th>
                    <th className="py-3 px-3">Kontingen</th>
                    <th className="py-3 px-3">Wilayah Saat Ini</th>
                    <th className="py-3 px-3">Masalah Data</th>
                    <th className="py-3 px-3">Kontak & Follow-up</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-orange-400" />
                        <span>Memuat data peserta dewasa...</span>
                      </td>
                    </tr>
                  ) : filteredDewasa.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        Semua peserta dewasa telah mengisi data wilayah dengan lengkap!
                      </td>
                    </tr>
                  ) : (
                    filteredDewasa.map((p, idx) => (
                      <tr key={p.id || p.uniqueId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-orange-400">{p.uniqueId}</span>
                          <div className="text-[10px] text-slate-500 font-mono">{p.orderId}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-slate-300">
                              {p.kategori}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-300">{p.kontingen}</td>
                        <td className="py-3 px-3">
                          <div className="text-slate-300 text-[11px]">
                            {p.provinsi !== "-" ? p.provinsi : <span className="text-red-400">Prov: Belum Ada</span>}
                          </div>
                          <div className="text-slate-400 text-[10px]">
                            {p.kabupatenKota !== "-" ? p.kabupatenKota : <span className="text-red-400">Kota: Belum Ada</span>}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/30">
                            {p.missing}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <div>
                              <div className="text-[11px] text-slate-300 font-mono">{p.contactWa}</div>
                              {p.koordinatorName && p.koordinatorName !== "-" && (
                                <div className="text-[10px] text-slate-500 truncate max-w-[120px]">
                                  Koor: {p.koordinatorName}
                                </div>
                              )}
                            </div>
                            {p.contactWa && p.contactWa !== "-" && (
                              <button
                                onClick={() => openWaChat(p.name, p.uniqueId, p.contactWa, p.missing)}
                                title="Kirim Pesan WhatsApp Pengingat"
                                className="p-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all border border-emerald-600/30 flex-shrink-0"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                              p.paymentStatus === "LUNAS"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            {p.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Link
                            href={`/participants?q=${encodeURIComponent(p.uniqueId)}`}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all"
                          >
                            <span>Edit</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: OFFICIAL / PENDAMPING BELUM UPLOAD FOTO */}
      {/* ======================================================== */}
      {activeTab === "official" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama official, order ID, klub..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <span className="text-xs text-slate-400">
                Ditemukan <strong className="text-white">{filteredOfficial.length}</strong> official tanpa foto
              </span>
              <button
                onClick={handleExportOfficial}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-rose-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">No</th>
                    <th className="py-3 px-3">ID & Order</th>
                    <th className="py-3 px-3">Nama Official</th>
                    <th className="py-3 px-3">Kategori</th>
                    <th className="py-3 px-3">Kontingen / Klub</th>
                    <th className="py-3 px-3 text-center">Status Foto</th>
                    <th className="py-3 px-3">Kontak & Follow-up</th>
                    <th className="py-3 px-3 text-center">Status Bayar</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-rose-400" />
                        <span>Memuat data official...</span>
                      </td>
                    </tr>
                  ) : filteredOfficial.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        Semua official telah mengunggah pasfoto!
                      </td>
                    </tr>
                  ) : (
                    filteredOfficial.map((p, idx) => (
                      <tr key={p.id || p.uniqueId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-rose-400">{p.uniqueId}</span>
                          <div className="text-[10px] text-slate-500 font-mono">{p.orderId}</div>
                        </td>
                        <td className="py-3 px-3 font-semibold text-white">{p.name}</td>
                        <td className="py-3 px-3 text-slate-300">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">
                            {p.kategori || "Official / Pendamping"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-300">{p.kontingen}</td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px]">
                            <Camera className="w-3 h-3" />
                            Belum Ada Foto
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <div>
                              <div className="text-[11px] text-slate-300 font-mono">{p.contactWa}</div>
                              {p.koordinatorName && p.koordinatorName !== "-" && (
                                <div className="text-[10px] text-slate-500 truncate max-w-[120px]">
                                  Koor: {p.koordinatorName}
                                </div>
                              )}
                            </div>
                            {p.contactWa && p.contactWa !== "-" && (
                              <button
                                onClick={() =>
                                  openWaChat(
                                    p.name,
                                    p.uniqueId,
                                    p.contactWa,
                                    "Belum Mengunggah Pasfoto ID Card"
                                  )
                                }
                                title="Kirim Pesan WhatsApp Pengingat"
                                className="p-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all border border-emerald-600/30 flex-shrink-0"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                              p.paymentStatus === "LUNAS"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            {p.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Link
                            href={`/participants?q=${encodeURIComponent(p.uniqueId)}`}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all"
                          >
                            <span>Upload</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: LUNAS TANPA BUKTI PEMBAYARAN */}
      {/* ======================================================== */}
      {activeTab === "lunas_no_proof" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama, ID, order, klub..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-48 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-500"
              >
                <option value="">Semua Kategori</option>
                <option value="U9">Kategori U9</option>
                <option value="U12">Kategori U12</option>
                <option value="U15">Kategori U15</option>
                <option value="Dewasa">Kategori Dewasa</option>
                <option value="Official">Official / Pendamping</option>
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <span className="text-xs text-slate-400">
                Menampilkan <strong className="text-white">{filteredLunasNoProof.length}</strong> peserta
              </span>
              <button
                onClick={handleExportLunasNoProof}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-purple-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">No</th>
                    <th className="py-3 px-3">ID & Order</th>
                    <th className="py-3 px-3">Nama Peserta</th>
                    <th className="py-3 px-3">Kategori</th>
                    <th className="py-3 px-3">Kontingen / Klub</th>
                    <th className="py-3 px-3">Wilayah (Prov / Kab)</th>
                    <th className="py-3 px-3">Kontak & WA</th>
                    <th className="py-3 px-3 text-center">Bukti Bayar</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-purple-400" />
                        <span>Memuat data peserta lunas tanpa bukti...</span>
                      </td>
                    </tr>
                  ) : filteredLunasNoProof.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-400">
                        Tidak ada peserta dengan status LUNAS tanpa bukti pembayaran
                      </td>
                    </tr>
                  ) : (
                    filteredLunasNoProof.map((p, idx) => (
                      <tr key={p.id || p.uniqueId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-purple-400">{p.uniqueId}</span>
                          <div className="text-[10px] text-slate-500 font-mono">{p.orderId}</div>
                        </td>
                        <td className="py-3 px-3 font-semibold text-white">{p.name}</td>
                        <td className="py-3 px-3 text-slate-300">
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">
                            {p.kategori || "-"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-300">{p.kontingen}</td>
                        <td className="py-3 px-3 text-slate-400 text-[11px]">
                          <div>{p.provinsi}</div>
                          <div className="text-[10px] text-slate-500">{p.kabupatenKota}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <div>
                              <div className="text-[11px] text-slate-300 font-mono">{p.contactWa}</div>
                              {p.koordinatorName && p.koordinatorName !== "-" && (
                                <div className="text-[10px] text-slate-500 truncate max-w-[120px]">
                                  Koor: {p.koordinatorName}
                                </div>
                              )}
                            </div>
                            {p.contactWa && p.contactWa !== "-" && (
                              <button
                                onClick={() =>
                                  openWaChat(
                                    p.name,
                                    p.uniqueId,
                                    p.contactWa,
                                    "Status Pendaftaran LUNAS tetapi Bukti Pembayaran Belum Terunggah"
                                  )
                                }
                                title="Kirim Pesan WhatsApp Pengingat"
                                className="p-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all border border-emerald-600/30 flex-shrink-0"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[11px]">
                            <FileX className="w-3 h-3" />
                            Tanpa Bukti
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {p.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Link
                            href={`/participants?q=${encodeURIComponent(p.uniqueId)}`}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all"
                          >
                            <span>Kelola</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: LOG & DAFTAR FREE PASS */}
      {/* ======================================================== */}
      {activeTab === "freepass" && (
        <div className="space-y-4">
          {/* Sub-View Switcher (List vs Logs) */}
          <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-xl border border-slate-800 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFreePassSubView("LIST")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  freePassSubView === "LIST"
                    ? "bg-emerald-600 text-white shadow"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Daftar Peserta Free Pass ({data?.freePassList?.length || 0})</span>
              </button>

              <button
                onClick={() => setFreePassSubView("LOGS")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  freePassSubView === "LOGS"
                    ? "bg-blue-600 text-white shadow"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Riwayat Log Audit Trail ({data?.freePassLogs?.length || 0})</span>
              </button>
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>Transparansi Pemberian Tiket Gratis (Rp 0)</span>
            </div>
          </div>

          {/* Sub-View 1: Daftar Peserta Free Pass */}
          {freePassSubView === "LIST" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari nama, ID, order, klub..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full sm:w-48 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">Semua Kategori</option>
                    <option value="U9">Kategori U9</option>
                    <option value="U12">Kategori U12</option>
                    <option value="U15">Kategori U15</option>
                    <option value="Dewasa">Kategori Dewasa</option>
                    <option value="Official">Official / Pendamping</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                  <span className="text-xs text-slate-400">
                    Total <strong className="text-white">{filteredFreePassList.length}</strong> peserta Free Pass
                  </span>
                  <button
                    onClick={handleExportFreePassList}
                    className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-3 px-3 w-10 text-center">No</th>
                        <th className="py-3 px-3">ID & Order</th>
                        <th className="py-3 px-3">Nama Atlet / Official</th>
                        <th className="py-3 px-3">Kategori</th>
                        <th className="py-3 px-3">Jenis Free</th>
                        <th className="py-3 px-3">Kontingen / Klub</th>
                        <th className="py-3 px-3">Waktu Verifikasi</th>
                        <th className="py-3 px-3 text-center">Status</th>
                        <th className="py-3 px-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {loading ? (
                        <tr>
                          <td colSpan={9} className="text-center py-12 text-slate-400">
                            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-400" />
                            <span>Memuat data peserta free pass...</span>
                          </td>
                        </tr>
                      ) : filteredFreePassList.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="text-center py-12 text-slate-400">
                            Tidak ada data peserta Free Pass yang cocok
                          </td>
                        </tr>
                      ) : (
                        filteredFreePassList.map((p, idx) => (
                          <tr key={`${p.id}-${p.pCatId || idx}`} className="hover:bg-slate-800/40 transition-colors">
                            <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                            <td className="py-3 px-3">
                              <span className="font-mono font-bold text-emerald-400">{p.uniqueId}</span>
                              <div className="text-[10px] text-slate-500 font-mono">{p.orderId}</div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-white">{p.name}</div>
                              {p.koordinatorName && p.koordinatorName !== "-" && (
                                <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                                  Koor: {p.koordinatorName}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-300">
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200">
                                {p.categoryName}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              {p.isFreeBypass ? (
                                <span className="inline-block px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[10px] font-medium">
                                  Free Bypass Order
                                </span>
                              ) : (
                                <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-medium">
                                  Free Pass Kategori
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-300">{p.kontingen}</td>
                            <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">
                              {formatDateTime(p.verifiedAt || p.createdAt)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                {p.paymentStatus || "LUNAS"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <Link
                                href={`/participants?q=${encodeURIComponent(p.uniqueId)}`}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all"
                              >
                                <span>Lihat</span>
                                <ExternalLink className="w-3 h-3 text-slate-400" />
                              </Link>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Sub-View 2: Log Riwayat Audit Trail Free Pass */}
          {freePassSubView === "LOGS" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari akun panitia, peserta, ID, IP..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                  <span className="text-xs text-slate-400">
                    Menampilkan <strong className="text-white">{filteredFreePassLogs.length}</strong> catatan log
                  </span>
                  <button
                    onClick={handleExportFreePassLogs}
                    className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-400" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-3 px-3 w-10 text-center">No</th>
                        <th className="py-3 px-3">Waktu Log</th>
                        <th className="py-3 px-3">Akun Panitia (Pelaku)</th>
                        <th className="py-3 px-3">Tindakan / Aksi</th>
                        <th className="py-3 px-3">Peserta / Order Target</th>
                        <th className="py-3 px-3">Kategori</th>
                        <th className="py-3 px-3 text-center">Alamat IP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {loading ? (
                        <tr>
                          <td colSpan={7} className="text-center py-12 text-slate-400">
                            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-400" />
                            <span>Memuat catatan log audit...</span>
                          </td>
                        </tr>
                      ) : filteredFreePassLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-12 text-slate-400">
                            Tidak ada catatan riwayat audit log
                          </td>
                        </tr>
                      ) : (
                        filteredFreePassLogs.map((l, idx) => (
                          <tr key={l.id || idx} className="hover:bg-slate-800/40 transition-colors">
                            <td className="py-3 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>
                            <td className="py-3 px-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                              {formatDateTime(l.createdAt)}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-white flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                                {l.userName}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              {l.isFreePass ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Free Pass Diaktifkan
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/30 text-[10px] font-semibold">
                                  <XCircle className="w-3 h-3" />
                                  Free Pass Dibatalkan
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-medium text-slate-200">{l.participantName}</div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                {l.uniqueId !== "-" ? l.uniqueId : ""} {l.orderId !== "-" ? `(${l.orderId})` : ""}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-slate-300">{l.categoryName}</td>
                            <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-400">
                              {l.ipAddress}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
