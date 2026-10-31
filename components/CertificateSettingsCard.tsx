"use client";

import React, { useState, useEffect, useRef } from "react";
import { fetchApi, getStoredToken } from "@/lib/api";
import { io, Socket } from "socket.io-client";
import {
  Award,
  Upload,
  Image as ImageIcon,
  CheckCircle,
  Clock,
  Zap,
  Save,
  Trash2,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface CertificateConfig {
  eventCode: string;
  period: string;
  bgCert: string;
  qrLogoUrl: string;
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
  eventDateLocation?: string;
  signerPelaksana: {
    name: string;
    title: string;
    event: string;
    date: string;
    logoUrl: string;
  };
  signerPengcab: {
    name: string;
    title: string;
    event: string;
    date: string;
    logoUrl: string;
  };
  signerJuri: {
    name: string;
    title: string;
    event: string;
    date: string;
    logoUrl: string;
  };
}

interface Props {
  activeEventSlug: string;
  eventName: string;
}

export default function CertificateSettingsCard({ activeEventSlug, eventName }: Props) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [certRelease, setCertRelease] = useState<"pending" | "loading" | "done">("pending");

  const isSelekcab = activeEventSlug.includes("selekcab") || activeEventSlug.includes("scoring-day");

  const [config, setConfig] = useState<CertificateConfig>({
    eventCode: isSelekcab ? "SDSG" : "IHC",
    period: isSelekcab ? "X-2026" : "IX-2026",
    bgCert: "",
    qrLogoUrl: isSelekcab ? "/logo-fespati-garut.png" : "/logo-ihc.png",
    eventTitle: isSelekcab ? "SCORING DAY & SELEKCAB FESPATI GARUT 2026" : "INDONESIA HORSEBOW COMPETITION 2026",
    eventDate: isSelekcab ? "17 Oktober 2026" : "19 September 2026",
    eventLocation: isSelekcab ? "Lapangan Panahan Fespati Garut SOR Raa Adiwijaya, Kabupaten Garut" : "Stadion Sepakbola Jayaraga, Kabupaten Garut",
    eventDateLocation: isSelekcab ? "yang diselenggarakan pada tanggal 17 Oktober 2026 di Lapangan Panahan Fespati Garut SOR Raa Adiwijaya, Kabupaten Garut" : "yang diselenggarakan pada tanggal 19 September 2026 di Stadion Sepakbola Jayaraga, Kabupaten Garut",
    signerPelaksana: {
      name: isSelekcab ? "" : "LIA NURLAELA",
      title: "Ketua Pelaksana",
      event: isSelekcab ? "Scoring Day & SELEKCAB FESPATI Garut 2026" : "Indonesia Horsebow Competition 2026",
      date: isSelekcab ? "17 Oktober 2026" : "19 September 2026",
      logoUrl: isSelekcab ? "/logo-fespati-garut.png" : "/logo-ihc.png",
    },
    signerPengcab: {
      name: "ALIF FIRMANSYAH",
      title: "Ketua Pengcab FESPATI Garut",
      event: "Pengurus Cabang FESPATI Kabupaten Garut",
      date: isSelekcab ? "17 Oktober 2026" : "19 September 2026",
      logoUrl: "/logo-fespati-garut.png",
    },
    signerJuri: {
      name: isSelekcab ? "" : "NASIR ANAS",
      title: isSelekcab ? "Komite Wasit / Juri Pertandingan" : "Steering Commeette / Komite Wasit Pertandingan",
      event: isSelekcab ? "Bidang Perwasitan & Penjurian Selekcab Garut 2026" : "Bidang Perwasitan & Penjurian IHC 2026",
      date: isSelekcab ? "17 Oktober 2026" : "19 September 2026",
      logoUrl: isSelekcab ? "/logo-fespati-garut.png" : "/logo-ihc.png",
    },
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Load config from backend
  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await fetchApi(`/admin/certificate-config?eventSlug=${activeEventSlug}`);
      if (res.success && res.certificate) {
        setConfig(res.certificate);
      }
    } catch {
      toast.error("Gagal memuat konfigurasi sertifikat");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, [activeEventSlug]);

  // Connect to Socket for Release State
  useEffect(() => {
    const defaultSocketUrl =
      typeof window !== "undefined" && window.location.hostname.includes("sangsakala.com")
        ? "https://socket.sangsakala.com"
        : "http://localhost:3002";
    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || defaultSocketUrl;

    const s: Socket = io(SOCKET_URL, {
      query: { event: activeEventSlug },
      auth: { token: getStoredToken() || "" },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    s.on("connect", () => {
      setIsSocketConnected(true);
      s.emit("join_event", activeEventSlug);
    });

    s.on("disconnect", () => {
      setIsSocketConnected(false);
    });

    const parseStage = (val: any): "pending" | "loading" | "done" => {
      if (val === "done" || val === true) return "done";
      if (val === "loading") return "loading";
      return "pending";
    };

    s.on("sync_global_state", (state: any) => {
      if (state && typeof state.sertifikat !== "undefined") {
        setCertRelease(parseStage(state.sertifikat));
      }
    });

    s.on("global_state_changed", (state: any) => {
      if (state && typeof state.sertifikat !== "undefined") {
        setCertRelease(parseStage(state.sertifikat));
      }
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [activeEventSlug]);

  const handleSetCertRelease = (status: "pending" | "loading" | "done") => {
    setCertRelease(status);
    if (socket) {
      socket.emit("set_global_state", { eventSlug: activeEventSlug, sertifikat: status, token: getStoredToken() || "" });
    }
    const label =
      status === "done"
        ? "✅ Selesai (E-Sertifikat Dirilis ke Seluruh Peserta)"
        : status === "loading"
        ? "⚡ Sedang Jalan (Verifikasi)"
        : "⏳ Menunggu (Ditutup)";
    toast.success(`Status E-Sertifikat diubah: ${label}`);
  };

  const handleSave = async () => {
    setSaving(true);
    const toastId = toast.loading("Menyimpan konfigurasi E-Sertifikat...");
    try {
      const res = await fetchApi("/admin/certificate-config", {
        method: "PATCH",
        body: JSON.stringify({
          eventSlug: activeEventSlug,
          certificate: config,
        }),
      });
      if (res.success) {
        toast.success(res.message || "Konfigurasi E-Sertifikat berhasil disimpan!", { id: toastId });
      } else {
        toast.error(res.message || "Gagal menyimpan konfigurasi", { id: toastId });
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan", { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "bgCert" | "qrLogoUrl" | "logoPelaksana" | "logoPengcab" | "logoJuri"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Hanya file gambar (JPG/PNG) yang diperbolehkan");
      return;
    }

    setUploadingField(field);
    const toastId = toast.loading("Mengunggah & menyimpan gambar ke database...");

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = reader.result as string;
          const res = await fetchApi("/admin/certificate-upload", {
            method: "POST",
            body: JSON.stringify({
              fileBase64: base64,
              fileName: file.name,
              mimeType: file.type,
            }),
          });

          if (res.success && res.url) {
            const fullUrl = res.url.startsWith("http") ? res.url : `https://api.sangsakala.com${res.url}`;
            
            let updatedConfig = { ...config };
            if (field === "bgCert") {
              updatedConfig = { ...updatedConfig, bgCert: fullUrl };
            } else if (field === "qrLogoUrl") {
              updatedConfig = { ...updatedConfig, qrLogoUrl: fullUrl };
            } else if (field === "logoPelaksana") {
              updatedConfig = {
                ...updatedConfig,
                signerPelaksana: { ...updatedConfig.signerPelaksana, logoUrl: fullUrl },
              };
            } else if (field === "logoPengcab") {
              updatedConfig = {
                ...updatedConfig,
                signerPengcab: { ...updatedConfig.signerPengcab, logoUrl: fullUrl },
              };
            } else if (field === "logoJuri") {
              updatedConfig = {
                ...updatedConfig,
                signerJuri: { ...updatedConfig.signerJuri, logoUrl: fullUrl },
              };
            }
            setConfig(updatedConfig);

            // AUTO-SAVE langsung ke database agar saat di-refresh TIDAK HILANG!
            const saveRes = await fetchApi("/admin/certificate-config", {
              method: "PATCH",
              body: JSON.stringify({
                eventSlug: activeEventSlug,
                certificate: updatedConfig,
              }),
            });

            if (saveRes.success) {
              toast.success("Gambar berhasil diunggah & tersimpan permanen! ✅", { id: toastId });
            } else {
              toast.success("Gambar berhasil diunggah! Silakan klik 'Simpan Konfigurasi' untuk memastikan.", { id: toastId });
            }
          } else {
            toast.error(res.message || "Gagal mengunggah gambar", { id: toastId });
          }
        } catch {
          toast.error("Terjadi kesalahan saat mengunggah file", { id: toastId });
        } finally {
          setUploadingField(null);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error("Gagal membaca file gambar", { id: toastId });
      setUploadingField(null);
    }
  };

  const handleRemoveBg = async () => {
    const updatedConfig = { ...config, bgCert: "" };
    setConfig(updatedConfig);
    const toastId = toast.loading("Menghapus background...");
    try {
      const res = await fetchApi("/admin/certificate-config", {
        method: "PATCH",
        body: JSON.stringify({
          eventSlug: activeEventSlug,
          certificate: updatedConfig,
        }),
      });
      if (res.success) {
        toast.success("Background berhasil dihapus & tersimpan! ✅", { id: toastId });
      } else {
        toast.error("Gagal memperbarui database", { id: toastId });
      }
    } catch {
      toast.error("Kesalahan jaringan", { id: toastId });
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl relative overflow-hidden">
      {/* Glow Effect */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/5 rounded-full blur-3xl pointer-events-none" />

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 ring-2 ring-amber-500/20 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-bold text-white text-base">
                Pengaturan E-Sertifikat & Penandatangan Resmi
              </h2>
              <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700 font-semibold">
                {activeEventSlug}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Atur format nomor surat, latar belakang HD, tanda tangan wasit, dan status rilis sertifikat.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadConfig}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
            title="Muat ulang"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-red-600/20 cursor-pointer active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Menyimpan..." : "Simpan Konfigurasi"}</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. RELEASE CONTROLLER (REAL-TIME SOCKET)                 */}
      {/* ========================================================= */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Status Release E-Sertifikat
              </span>
              <span className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
                <span className={`w-2 h-2 rounded-full ${isSocketConnected ? "bg-emerald-400 animate-pulse" : "bg-rose-500"}`} />
                {isSocketConnected ? "Socket Live" : "Offline"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Sama seperti tombol di Controller. Saat status <strong>Selesai</strong>, tab E-Sertifikat terbuka otomatis di dashboard peserta.
            </p>
          </div>

          <div>
            {certRelease === "done" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-xs font-bold">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>DIRILIS KE PESERTA</span>
              </span>
            )}
            {certRelease === "loading" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full text-xs font-bold animate-pulse">
                <Zap className="w-3.5 h-3.5" />
                <span>SEDANG BERJALAN</span>
              </span>
            )}
            {certRelease === "pending" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800 text-slate-400 border border-slate-700 rounded-full text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>MENUNGGU (DITUTUP)</span>
              </span>
            )}
          </div>
        </div>

        {/* 3-State Segmented Control */}
        <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => handleSetCertRelease("pending")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              certRelease === "pending"
                ? "bg-slate-800 text-white shadow border border-slate-600"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
            }`}
          >
            <span>⏳</span>
            <span>Menunggu</span>
          </button>

          <button
            type="button"
            onClick={() => handleSetCertRelease("loading")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              certRelease === "loading"
                ? "bg-amber-600 text-white shadow-lg shadow-amber-900/50 border border-amber-400 animate-pulse"
                : "text-amber-400/80 hover:text-amber-300 hover:bg-amber-950/30"
            }`}
          >
            <span>⚡</span>
            <span>Sedang Jalan</span>
          </button>

          <button
            type="button"
            onClick={() => handleSetCertRelease("done")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              certRelease === "done"
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-900/50 border border-emerald-400"
                : "text-emerald-400/80 hover:text-emerald-300 hover:bg-emerald-950/30"
            }`}
          >
            <span>✅</span>
            <span>Selesai (Release)</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. IDENTITAS & FORMAT NOMOR SURAT                         */}
      {/* ========================================================= */}
      <div className="space-y-4 bg-slate-950/40 p-4 rounded-xl border border-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Kode Surat Event
            </label>
            <input
              type="text"
              value={config.eventCode}
              onChange={(e) => setConfig({ ...config, eventCode: e.target.value.toUpperCase() })}
              placeholder="misal: SDSG atau IHC"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:border-red-500 focus:outline-none"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Digunakan pada nomor sertifikat: contoh <code>001/{config.eventCode || "IHC"}/...</code>
            </span>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Periode Surat (Bulan Romawi & Tahun)
            </label>
            <input
              type="text"
              value={config.period}
              onChange={(e) => setConfig({ ...config, period: e.target.value.toUpperCase() })}
              placeholder="misal: X-2026 atau IX-2026"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:border-red-500 focus:outline-none"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Format Preview: <strong className="text-amber-400">001/{config.eventCode || "CODE"}/P-XXXXXX/{config.period || "PERIOD"}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Judul Event (Baris Utama Sertifikat)
            </label>
            <input
              type="text"
              value={config.eventTitle || ""}
              onChange={(e) => setConfig({ ...config, eventTitle: e.target.value })}
              placeholder="INDONESIA HORSEBOW COMPETITION 2026"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-bold focus:border-red-500 focus:outline-none"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Teks tebal di atas lokasi/tanggal pada sertifikat.
            </span>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Tanggal Pelaksanaan Kejuaraan
            </label>
            <input
              type="text"
              value={config.eventDate || ""}
              onChange={(e) => setConfig({ ...config, eventDate: e.target.value })}
              placeholder="15 Agustus 2026"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Diformat otomatis: yang diselenggarakan pada tanggal [Tanggal]
            </span>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Tempat / Lokasi Kejuaraan
            </label>
            <input
              type="text"
              value={config.eventLocation || ""}
              onChange={(e) => setConfig({ ...config, eventLocation: e.target.value })}
              placeholder="Lapangan Panahan Fespati Garut SOR Raa Adiwijaya, Kabupaten Garut"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Diformat otomatis: di [Tempat/Lokasi] (Baris ke-2)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. LATAR BELAKANG SERTIFIKAT HD (bgCert)                 */}
      {/* ========================================================= */}
      <div className="space-y-3 bg-slate-950/40 p-5 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-red-500" />
              <span>Latar Belakang Sertifikat HD (Template Cetak A4)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Jika dikosongkan, dashboard peserta akan menampilkan kartu informasi bahwa sertifikat sedang dipersiapkan.
            </p>
          </div>
          {config.bgCert && (
            <button
              type="button"
              onClick={handleRemoveBg}
              className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Latar</span>
            </button>
          )}
        </div>

        {config.bgCert ? (
          <div className="space-y-3">
            <div className="relative w-full max-w-lg aspect-[297/210] rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shadow-lg group">
              <img
                src={config.bgCert}
                alt="Background Preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <a
                  href={config.bgCert}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka HD Asli</span>
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={config.bgCert}
                onChange={(e) => setConfig({ ...config, bgCert: e.target.value })}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
                placeholder="Path atau URL gambar latar"
              />
              <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-4 py-2 rounded-xl border border-slate-700 shrink-0 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Ganti Gambar HD</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, "bgCert")}
                  disabled={uploadingField === "bgCert"}
                />
              </label>
            </div>
          </div>
        ) : (
          <label className="border-2 border-dashed border-slate-800 hover:border-slate-600 rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer bg-slate-950/60 hover:bg-slate-950 transition-all">
            <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-400">
              <Upload className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-white">
              {uploadingField === "bgCert" ? "Sedang Mengunggah Gambar HD..." : "Klik untuk Unggah Background Sertifikat HD (PNG / JPG)"}
            </span>
            <span className="text-[11px] text-slate-500">
              Rekomendasi rasio A4 Landscape (297mm x 210mm atau 3508 x 2480 piksel)
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => handleFileUpload(e, "bgCert")}
              disabled={uploadingField === "bgCert"}
            />
          </label>
        )}
      </div>

      {/* ========================================================= */}
      {/* 4. 3 PENANDATANGAN RESMI & LOGO QR                        */}
      {/* ========================================================= */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Pejabat Penandatangan Resmi & Logo QR Code</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* SIGNER 1: KETUA PELAKSANA */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400">1. Ketua Pelaksana</span>
              {config.signerPelaksana?.logoUrl && (
                <div className="w-6 h-6 rounded-full bg-white p-0.5 border border-slate-600">
                  <img src={config.signerPelaksana.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={config.signerPelaksana?.name || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerPelaksana: { ...config.signerPelaksana, name: e.target.value.toUpperCase() },
                  })
                }
                placeholder="misal: LIA NURLAELA"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Jabatan</label>
              <input
                type="text"
                value={config.signerPelaksana?.title || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerPelaksana: { ...config.signerPelaksana, title: e.target.value },
                  })
                }
                placeholder="misal: KETUA PELAKSANA"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Tanggal Pengesahan</label>
              <input
                type="text"
                value={config.signerPelaksana?.date || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerPelaksana: { ...config.signerPelaksana, date: e.target.value },
                  })
                }
                placeholder="17 Oktober 2026"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Logo di Tengah QR</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={config.signerPelaksana?.logoUrl || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signerPelaksana: { ...config.signerPelaksana, logoUrl: e.target.value },
                    })
                  }
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 font-mono"
                  placeholder="/logo-fespati-garut.png"
                />
                <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white p-1.5 rounded-lg border border-slate-700 text-xs">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "logoPelaksana")}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* SIGNER 2: KETUA PENGCAB */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400">2. Ketua Pengcab</span>
              {config.signerPengcab?.logoUrl && (
                <div className="w-6 h-6 rounded-full bg-white p-0.5 border border-slate-600">
                  <img src={config.signerPengcab.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={config.signerPengcab?.name || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerPengcab: { ...config.signerPengcab, name: e.target.value.toUpperCase() },
                  })
                }
                placeholder="ALIF FIRMANSYAH"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Jabatan</label>
              <input
                type="text"
                value={config.signerPengcab?.title || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerPengcab: { ...config.signerPengcab, title: e.target.value },
                  })
                }
                placeholder="KETUA PENGCAB FESPATI GARUT"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Tanggal Pengesahan</label>
              <input
                type="text"
                value={config.signerPengcab?.date || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerPengcab: { ...config.signerPengcab, date: e.target.value },
                  })
                }
                placeholder="17 Oktober 2026"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Logo di Tengah QR</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={config.signerPengcab?.logoUrl || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signerPengcab: { ...config.signerPengcab, logoUrl: e.target.value },
                    })
                  }
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 font-mono"
                  placeholder="/logo-fespati-garut.png"
                />
                <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white p-1.5 rounded-lg border border-slate-700 text-xs">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "logoPengcab")}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* SIGNER 3: KOMITE WASIT / DEWAN JURI */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400">3. Wasit / Juri (Halaman Skor)</span>
              {config.signerJuri?.logoUrl && (
                <div className="w-6 h-6 rounded-full bg-white p-0.5 border border-slate-600">
                  <img src={config.signerJuri.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={config.signerJuri?.name || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerJuri: { ...config.signerJuri, name: e.target.value.toUpperCase() },
                  })
                }
                placeholder="misal: NASIR ANAS"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Jabatan</label>
              <input
                type="text"
                value={config.signerJuri?.title || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerJuri: { ...config.signerJuri, title: e.target.value },
                  })
                }
                placeholder="KOMITE WASIT & JURI PERTANDINGAN"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Tanggal Pengesahan</label>
              <input
                type="text"
                value={config.signerJuri?.date || ""}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    signerJuri: { ...config.signerJuri, date: e.target.value },
                  })
                }
                placeholder="17 Oktober 2026"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Logo di Tengah QR</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={config.signerJuri?.logoUrl || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      signerJuri: { ...config.signerJuri, logoUrl: e.target.value },
                    })
                  }
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 font-mono"
                  placeholder="/logo-fespati-garut.png"
                />
                <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white p-1.5 rounded-lg border border-slate-700 text-xs">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "logoJuri")}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ACTION BAR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Gambar background & logo yang diunggah otomatis tersimpan ke cloud database.</span>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all shadow-lg shadow-red-600/20 cursor-pointer active:scale-95"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Menyimpan Konfigurasi..." : "Simpan Seluruh Konfigurasi E-Sertifikat"}</span>
        </button>
      </div>
    </div>
  );
}
