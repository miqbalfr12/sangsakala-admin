"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import { BarChart3, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import {
  TabType,
  PelajarFilter,
  FreePassView,
  RecapData,
} from "./_components/types";
import {
  cleanPhoneForWa,
  exportToCsv,
  formatDateTime,
} from "./_components/utils";
import { RecapSummaryCards } from "./_components/RecapSummaryCards";
import { RecapTabs } from "./_components/RecapTabs";
import { SebaranSection } from "./_components/SebaranSection";
import { PelajarAuditSection } from "./_components/PelajarAuditSection";
import { DewasaAuditSection } from "./_components/DewasaAuditSection";
import { OfficialAuditSection } from "./_components/OfficialAuditSection";
import { LunasNoProofSection } from "./_components/LunasNoProofSection";
import { FreePassSection } from "./_components/FreePassSection";

export default function RecapPage() {
  const [activeTab, setActiveTab] = useState<TabType>("sebaran");
  const [pelajarSubFilter, setPelajarSubFilter] = useState<PelajarFilter>("ALL");
  const [freePassSubView, setFreePassSubView] = useState<FreePassView>("LIST");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(true);

  const [data, setData] = useState<RecapData | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchApi("/admin/recap");
      if (res.success) {
        setData(res.data);
      } else {
        toast.error(res.message || "Gagal mengambil data rekapitulasi");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered Sebaran Provinsi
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
      list = list.filter((p: any) => p.subtype === pelajarSubFilter);
    }

    if (selectedCategory) {
      list = list.filter(
        (p) => p.kategori && p.kategori.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.uniqueId.toLowerCase().includes(q) ||
          p.orderId.toLowerCase().includes(q) ||
          p.asalSekolah.toLowerCase().includes(q) ||
          (p.kontingen && p.kontingen.toLowerCase().includes(q)) ||
          (p.nisn && p.nisn.includes(q)) ||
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
      list = list.filter(
        (p) => p.kategori && p.kategori.toLowerCase().includes(selectedCategory.toLowerCase())
      );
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
      list = list.filter(
        (p) => p.kategori && p.kategori.toLowerCase().includes(selectedCategory.toLowerCase())
      );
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
      list = list.filter(
        (p) =>
          p.categoryName && p.categoryName.toLowerCase().includes(selectedCategory.toLowerCase())
      );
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
    const headers = [
      "No",
      "Provinsi",
      "Jumlah Peserta",
      "Persentase (%)",
      "Varian Teks Input Peserta",
    ];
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
    exportToCsv(
      `rekap_pelajar_belum_lengkap_${pelajarSubFilter.toLowerCase()}`,
      headers,
      rows
    );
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
      "Kontak WA",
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
      "Belum Upload Pasfoto",
      p.paymentStatus,
    ]);
    exportToCsv("rekap_official_belum_upload_foto", headers, rows);
    toast.success("File CSV Official Tanpa Foto berhasil diunduh");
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
      "Kontak WA",
      "Status Bayar",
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
      (p as any).isFreeBypass ? "Free Bypass Order" : "Free Pass Kategori",
      p.paymentStatus,
      (p as any).paymentSeq || "-",
      formatDateTime((p as any).verifiedAt),
      p.kontingen,
      p.koordinatorName,
      (p as any).contactWa,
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
      (l as any).isFreePass ? "Diaktifkan (Free)" : "Dibatalkan",
      l.ipAddress,
    ]);
    exportToCsv("log_audit_trail_free_pass", headers, rows);
    toast.success("File CSV Log Audit Free Pass berhasil diunduh");
  };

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
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Rekapitulasi Data Peserta
              </h1>
              <p className="text-xs text-slate-400">
                Pusat monitoring sebaran provinsi, pengecekan kelengkapan data atlet, dan audit log free pass IHC 2026
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <RecapSummaryCards
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSearch={setSearch}
        summary={data?.summary}
        data={data}
      />

      {/* Main Tab Navigation */}
      <RecapTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setSearch={setSearch}
        data={data}
      />

      {/* TAB 1: SEBARAN PROVINSI */}
      {activeTab === "sebaran" && (
        <SebaranSection
          search={search}
          setSearch={setSearch}
          filteredProvinces={filteredProvinces}
          loading={loading}
          onExport={handleExportProvinces}
        />
      )}

      {/* TAB 2: PELAJAR BELUM LENGKAP DATA */}
      {activeTab === "pelajar" && (
        <PelajarAuditSection
          pelajarSubFilter={pelajarSubFilter}
          setPelajarSubFilter={setPelajarSubFilter}
          summary={data?.summary}
          search={search}
          setSearch={setSearch}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          filteredPelajar={filteredPelajar}
          loading={loading}
          onExport={handleExportPelajar}
          onOpenWaChat={openWaChat}
        />
      )}

      {/* TAB 3: DEWASA BELUM LENGKAP WILAYAH */}
      {activeTab === "dewasa" && (
        <DewasaAuditSection
          search={search}
          setSearch={setSearch}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          filteredDewasa={filteredDewasa}
          loading={loading}
          onExport={handleExportDewasa}
          onOpenWaChat={openWaChat}
        />
      )}

      {/* TAB 4: OFFICIAL BELUM UPLOAD FOTO */}
      {activeTab === "official" && (
        <OfficialAuditSection
          search={search}
          setSearch={setSearch}
          filteredOfficial={filteredOfficial}
          loading={loading}
          onExport={handleExportOfficial}
          onOpenWaChat={openWaChat}
        />
      )}

      {/* TAB 5: LUNAS TANPA BUKTI BAYAR */}
      {activeTab === "lunas_no_proof" && (
        <LunasNoProofSection
          search={search}
          setSearch={setSearch}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          filteredLunasNoProof={filteredLunasNoProof}
          loading={loading}
          onExport={handleExportLunasNoProof}
          onOpenWaChat={openWaChat}
        />
      )}

      {/* TAB 6: AUDIT LOG FREE PASS */}
      {activeTab === "freepass" && (
        <FreePassSection
          freePassSubView={freePassSubView}
          setFreePassSubView={setFreePassSubView}
          search={search}
          setSearch={setSearch}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          filteredFreePassList={filteredFreePassList}
          filteredFreePassLogs={filteredFreePassLogs}
          loading={loading}
          totalFreePassCount={data?.freePassList?.length || 0}
          totalLogsCount={data?.freePassLogs?.length || 0}
          onExportList={handleExportFreePassList}
          onExportLogs={handleExportFreePassLogs}
        />
      )}
    </div>
  );
}
