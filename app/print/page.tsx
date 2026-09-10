"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Printer,
  FileText,
  Award,
  CreditCard,
  Target,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

export default function PrintCenterPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [docType, setDocType] = useState<"scoring" | "certificate" | "etiket">("scoring");
  const [selectedGelombang, setSelectedGelombang] = useState("all");
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stats");
      if (res.success && res.categories) {
        setCategories(res.categories);
        if (res.categories.length > 0) setSelectedCatId(res.categories[0].id);
      }
    } catch (err: any) {
      toast.error("Gagal memuat kategori");
    }
  };

  const loadSlots = async () => {
    if (!selectedCatId) return;
    setLoading(true);
    try {
      const res = await fetchApi(`/admin/gbt/${selectedCatId}`);
      if (res.success) {
        setSlots(res.slots || []);
      }
    } catch (err: any) {
      toast.error("Gagal memuat data atlet");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedCatId) loadSlots();
  }, [selectedCatId]);

  const handlePrint = () => {
    window.print();
  };

  const filteredSlots =
    selectedGelombang === "all"
      ? slots
      : slots.filter((s) => String(s.gelombang) === selectedGelombang);

  const currentCategory = categories.find((c) => c.id === selectedCatId);

  return (
    <div className="space-y-6">
      {/* Non-Printable Configuration Header */}
      <div className="print:hidden space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Pusat Cetak Dokumen</h1>
            <p className="text-sm text-slate-400">
              Generate Scoring Sheet resmi, Sertifikat turnamen, dan E-Tiket siap cetak A4
            </p>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-red-600/30 transition-all self-start active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen Sekarang (Ctrl + P)</span>
          </button>
        </div>

        {/* Configuration Bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Jenis Dokumen</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setDocType("scoring")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                  docType === "scoring" ? "bg-red-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Scoring</span>
              </button>
              <button
                type="button"
                onClick={() => setDocType("certificate")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                  docType === "certificate" ? "bg-red-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Sertifikat</span>
              </button>
              <button
                type="button"
                onClick={() => setDocType("etiket")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                  docType === "etiket" ? "bg-red-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>E-Tiket</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Kategori Turnamen</label>
            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Pilihan Gelombang</label>
            <select
              value={selectedGelombang}
              onChange={(e) => setSelectedGelombang(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
            >
              <option value="all">Semua Gelombang ({slots.length} Atlet)</option>
              <option value="1">Gelombang 1</option>
              <option value="2">Gelombang 2</option>
              <option value="3">Gelombang 3</option>
            </select>
          </div>
        </div>
      </div>

      {/* Printable Sheet View */}
      <div className="print:m-0 space-y-8">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-500">
            Menyiapkan lembar cetak...
          </div>
        ) : filteredSlots.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-500">
            Tidak ada data atlet untuk pilihan filter ini.
          </div>
        ) : docType === "scoring" ? (
          // ==========================================
          // TEMPLATE 1: SCORING SHEET RESMI FESPATI
          // ==========================================
          filteredSlots.map((slot, idx) => (
            <div
              key={slot.pCatId || idx}
              className="bg-white text-black p-8 rounded-xl print:rounded-none shadow-xl print:shadow-none print:m-0 print:p-6 print:break-after-page max-w-3xl mx-auto font-sans border border-slate-300 print:border-none"
            >
              {/* Header Scoring Sheet */}
              <div className="border-b-2 border-black pb-3 mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight uppercase">INDONESIA HORSEBOW COMPETITION 2026</h2>
                  <p className="text-xs text-gray-600 font-semibold tracking-wide">FESPATI — LEMBAR SKOR RESMI KUALIFIKASI</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold bg-black text-white px-2 py-1 rounded">
                    SLOT: {slot.label}
                  </span>
                </div>
              </div>

              {/* Biodata Atlet */}
              <div className="grid grid-cols-2 gap-2 text-xs mb-4 bg-gray-50 p-3 rounded border border-gray-300">
                <div>
                  <p><span className="font-bold text-gray-600">ID Peserta:</span> <strong className="font-mono text-sm">{slot.uniqueId}</strong></p>
                  <p><span className="font-bold text-gray-600">Nama Atlet:</span> <strong className="text-sm">{slot.name}</strong></p>
                </div>
                <div>
                  <p><span className="font-bold text-gray-600">Kategori:</span> <strong>{currentCategory?.name || "-"}</strong></p>
                  <p><span className="font-bold text-gray-600">Klub/Kontingen:</span> <strong>{slot.kontingen}</strong></p>
                </div>
              </div>

              {/* Tabel 6 Rambahan @ 6 Arrow */}
              <table className="w-full text-center border-collapse border border-black text-xs mb-4">
                <thead>
                  <tr className="bg-gray-200">
                    <th className="border border-black p-2 w-12">Ramb.</th>
                    <th className="border border-black p-2" colSpan={6}>Anak Panah (Arrow 1 - 6)</th>
                    <th className="border border-black p-2 w-16">Total</th>
                    <th className="border border-black p-2 w-16">Kumulatif</th>
                    <th className="border border-black p-2 w-10 text-red-600 font-bold">+</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5, 6].map((rambahan) => (
                    <tr key={rambahan} className="h-10">
                      <td className="border border-black font-bold font-mono">{rambahan}</td>
                      <td className="border border-black w-10"></td>
                      <td className="border border-black w-10"></td>
                      <td className="border border-black w-10"></td>
                      <td className="border border-black w-10"></td>
                      <td className="border border-black w-10"></td>
                      <td className="border border-black w-10"></td>
                      <td className="border border-black font-mono font-bold bg-gray-50"></td>
                      <td className="border border-black font-mono font-bold bg-gray-100"></td>
                      <td className="border border-black bg-red-50"></td>
                    </tr>
                  ))}
                  <tr className="h-10 bg-gray-200 font-bold">
                    <td className="border border-black" colSpan={7}>TOTAL SKOR AKHIR</td>
                    <td className="border border-black font-mono text-sm"></td>
                    <td className="border border-black font-mono text-sm bg-gray-300"></td>
                    <td className="border border-black text-red-600 font-mono"></td>
                  </tr>
                </tbody>
              </table>

              {/* Tanda Tangan */}
              <div className="grid grid-cols-2 gap-8 text-center text-xs mt-6 pt-4 border-t border-gray-300">
                <div>
                  <p className="font-semibold text-gray-700">Tanda Tangan Scorer / Wasit</p>
                  <div className="h-14 border-b border-gray-400 mt-2"></div>
                  <p className="text-gray-500 text-[10px] mt-1">( Nama Terang & Paraf )</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Tanda Tangan Atlet / Utusan</p>
                  <div className="h-14 border-b border-gray-400 mt-2"></div>
                  <p className="text-gray-500 text-[10px] mt-1">( {slot.name} )</p>
                </div>
              </div>
            </div>
          ))
        ) : docType === "certificate" ? (
          // ==========================================
          // TEMPLATE 2: SERTIFIKAT TURNAMEN
          // ==========================================
          filteredSlots.map((slot, idx) => (
            <div
              key={slot.pCatId || idx}
              className="bg-amber-50 text-slate-900 p-12 rounded-xl print:rounded-none shadow-xl print:shadow-none print:m-0 print:p-8 print:break-after-page max-w-4xl mx-auto font-serif border-8 border-double border-amber-700 text-center relative"
            >
              <div className="mb-6">
                <span className="text-xs tracking-widest font-sans uppercase font-bold text-amber-900">
                  FEDERASI SENI PANAHAN TRADISIONAL INDONESIA
                </span>
                <h1 className="text-3xl font-bold tracking-wider text-amber-950 mt-1 uppercase">
                  SERTIFIKAT PENGHARGAAN
                </h1>
                <p className="text-xs text-amber-800 font-sans tracking-wide mt-1">
                  Nomor: IHC-2026/{slot.uniqueId}
                </p>
              </div>

              <p className="text-sm italic text-gray-700 font-sans mb-4">Diberikan kepada:</p>
              <h2 className="text-3xl font-bold text-slate-900 underline underline-offset-8 decoration-amber-600 mb-2">
                {slot.name}
              </h2>
              <p className="text-base font-semibold text-gray-800 font-sans mb-6">
                {slot.kontingen}
              </p>

              <p className="text-sm text-gray-700 font-sans leading-relaxed max-w-xl mx-auto mb-8">
                Atas partisipasi dan prestasinya dalam ajang bergengsi{" "}
                <strong>Indonesia Horsebow Competition 2026</strong> pada kategori{" "}
                <strong>{currentCategory?.name || "Horsebow"}</strong>, bertempat di Kabupaten Garut, Jawa Barat.
              </p>

              <div className="grid grid-cols-2 gap-12 text-center text-xs font-sans mt-8 pt-4">
                <div>
                  <p className="text-gray-600">Ketua Pelaksana IHC 2026</p>
                  <div className="h-16"></div>
                  <strong className="text-gray-900 text-sm">Panitia Pelaksana</strong>
                </div>
                <div>
                  <p className="text-gray-600">Ketua FESPATI Garut</p>
                  <div className="h-16"></div>
                  <strong className="text-gray-900 text-sm">Pengcab FESPATI</strong>
                </div>
              </div>
            </div>
          ))
        ) : (
          // ==========================================
          // TEMPLATE 3: E-TIKET & ID CARD
          // ==========================================
          filteredSlots.map((slot, idx) => (
            <div
              key={slot.pCatId || idx}
              className="bg-white text-slate-900 p-6 rounded-xl print:rounded-none shadow-xl print:shadow-none print:m-0 print:p-6 print:break-after-page max-w-md mx-auto border-2 border-red-600"
            >
              <div className="text-center border-b border-red-600 pb-3 mb-4">
                <span className="text-[10px] font-bold tracking-widest uppercase text-red-600">
                  OFFICIAL ATHLETE PASS
                </span>
                <h3 className="text-lg font-black tracking-tight text-slate-900">
                  INDONESIA HORSEBOW COMPETITION 2026
                </h3>
              </div>

              <div className="flex flex-col items-center text-center space-y-2 mb-4">
                <div className="w-24 h-24 bg-gray-100 border border-gray-300 rounded-lg flex items-center justify-center font-mono text-xs font-bold text-gray-500">
                  [QR CODE]
                </div>
                <span className="font-mono text-xs font-bold text-red-600">{slot.uniqueId}</span>
                <h4 className="text-xl font-bold text-slate-900">{slot.name}</h4>
                <p className="text-sm font-semibold text-slate-700">{slot.kontingen}</p>
                <span className="bg-red-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase">
                  {currentCategory?.name}
                </span>
              </div>

              <div className="bg-gray-100 rounded-lg p-3 text-xs flex justify-between text-center font-mono">
                <div>
                  <span className="text-gray-500 block text-[10px]">GELOMBANG</span>
                  <strong className="text-base text-slate-900">{slot.gelombang}</strong>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px]">BANTALAN</span>
                  <strong className="text-base text-slate-900">{slot.bantalan}</strong>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px]">TARGET</span>
                  <strong className="text-base text-red-600">{slot.target}</strong>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px]">SLOT</span>
                  <strong className="text-base text-slate-900">{slot.label}</strong>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
