"use client";

import React from "react";
import {
  Printer,
  FileText,
  Award,
  CreditCard,
  Target,
  Swords,
  Users,
  Image,
  CheckSquare,
  Square,
  Settings,
} from "lucide-react";
import {
  DocType,
  SelectedTahap,
  AttendanceFilter,
  PhotoFilter,
  SelectedAduanRound,
  SlotItem,
} from "./types";

interface PrintToolbarProps {
  docType: DocType;
  setDocType: (t: DocType) => void;
  selectedCatId: string;
  setSelectedCatId: (id: string) => void;
  categories: any[];
  currentCategory: any;
  selectedGelombang: string;
  setSelectedGelombang: (g: string) => void;
  availableGelombang: (number | string)[];
  slots: SlotItem[];
  selectedTahap: SelectedTahap;
  setSelectedTahap: (t: SelectedTahap) => void;
  attendanceFilter: AttendanceFilter;
  setAttendanceFilter: (f: AttendanceFilter) => void;
  selectedAduanRound: SelectedAduanRound;
  setSelectedAduanRound: (r: SelectedAduanRound) => void;
  namaWasit: string;
  setNamaWasit: (w: string) => void;
  showCertBg: boolean;
  setShowCertBg: (b: boolean) => void;
  setIsCertSettingsOpen: (b: boolean) => void;
  photoFilter: PhotoFilter;
  setPhotoFilter: (f: PhotoFilter) => void;
  selectedEtiketIds: Set<string>;
  handlePickAllEtiket: (list: any[]) => void;
  handleUnpickAllEtiket: (list: any[]) => void;
  handlePrint: () => void;
  handleSyncCert: (syncAllEvent?: boolean) => void;
  handleClearJuara: () => void;
  totalInScope: number;
  totalHadir: number;
  totalTidakHadir: number;
  totalWithPhoto: number;
  totalNoPhoto: number;
  filteredSlotsLength: number;
  gelombangFilteredSlots: SlotItem[];
}

export function PrintToolbar({
  docType,
  setDocType,
  selectedCatId,
  setSelectedCatId,
  categories,
  currentCategory,
  selectedGelombang,
  setSelectedGelombang,
  availableGelombang,
  slots,
  selectedTahap,
  setSelectedTahap,
  attendanceFilter,
  setAttendanceFilter,
  selectedAduanRound,
  setSelectedAduanRound,
  namaWasit,
  setNamaWasit,
  showCertBg,
  setShowCertBg,
  setIsCertSettingsOpen,
  photoFilter,
  setPhotoFilter,
  selectedEtiketIds,
  handlePickAllEtiket,
  handleUnpickAllEtiket,
  handlePrint,
  handleSyncCert,
  handleClearJuara,
  totalInScope,
  totalHadir,
  totalTidakHadir,
  totalWithPhoto,
  totalNoPhoto,
  filteredSlotsLength,
  gelombangFilteredSlots,
}: PrintToolbarProps) {
  return (
    <div className="print:hidden space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Pusat Cetak Dokumen
          </h1>
          <p className="text-sm text-slate-400">
            Generate Scoring Sheet resmi dual-QR, Sertifikat turnamen, dan Pass
            Official siap cetak A4
          </p>
        </div>

        <div className="flex gap-3">
          {docType === "certificate" && (
            <>
              <button
                type="button"
                onClick={() => setIsCertSettingsOpen(true)}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all self-start active:scale-95 shadow-sm cursor-pointer"
                title="Buka Pengaturan E-Sertifikat & Penandatangan Resmi"
              >
                <Settings className="w-4 h-4 text-amber-400" />
                <span>Pengaturan E-Sertifikat</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCertBg(!showCertBg)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all self-start active:scale-95 cursor-pointer ${
                  showCertBg
                    ? "bg-rose-600 text-white"
                    : "bg-slate-800 text-slate-300 border border-slate-700"
                }`}
              >
                <span>{showCertBg ? "Background ON" : "Background OFF"}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-red-600/30 transition-all self-start active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen Sekarang (Ctrl + P)</span>
          </button>
        </div>
      </div>

      {/* Configuration Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Jenis Dokumen */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Jenis Dokumen
            </label>
            <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setDocType("scoring")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  docType === "scoring"
                    ? "bg-red-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Scoring</span>
              </button>
              <button
                type="button"
                onClick={() => setDocType("certificate")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  docType === "certificate"
                    ? "bg-red-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Sertifikat</span>
              </button>
              <button
                type="button"
                onClick={() => setDocType("etiket")}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  docType === "etiket"
                    ? "bg-red-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>E-Tiket</span>
              </button>
            </div>
          </div>

          {/* Kategori Turnamen */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
              <label className="block text-xs font-medium text-slate-400">
                Kategori Turnamen
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSyncCert(true)}
                  className="text-[10px] text-emerald-400 hover:text-emerald-300 underline font-bold px-2 py-0.5 border border-emerald-900 rounded bg-emerald-950/30 cursor-pointer"
                  title="Sinkronkan Nomor Surat seluruh kategori dalam event ini sekaligus secara kontinu (001 s/d selesai)"
                >
                  Sinkronkan Semua Kategori
                </button>
                {selectedCatId && selectedCatId !== "all" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSyncCert(false)}
                      className="text-[10px] text-blue-400 hover:text-blue-300 underline font-bold px-2 py-0.5 border border-blue-900 rounded bg-blue-950/30 cursor-pointer"
                      title="Sinkronkan kategori ini saja (melanjutkan nomor tertinggi yang sudah ada di event ini)"
                    >
                      Kategori Ini Saja
                    </button>
                    <button
                      type="button"
                      onClick={handleClearJuara}
                      className="text-[10px] text-red-400 hover:text-red-300 underline font-bold px-2 py-0.5 border border-red-900 rounded bg-red-950/30 cursor-pointer"
                    >
                      Reset Juara
                    </button>
                  </>
                )}
              </div>
            </div>
            <select
              value={selectedCatId}
              onChange={(e) => {
                setSelectedCatId(e.target.value);
                setSelectedGelombang("all");
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500 cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.isOfficial ? "(Official)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Pilihan Gelombang */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Pilihan Gelombang
            </label>
            <select
              value={selectedGelombang}
              onChange={(e) => setSelectedGelombang(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="all">Semua Gelombang ({slots.length} Atlet)</option>
              {availableGelombang.length > 0 ? (
                availableGelombang.map((g) => (
                  <option key={String(g)} value={String(g)}>
                    Gelombang {g} (
                    {slots.filter((s) => String(s.gelombang) === String(g)).length}{" "}
                    Atlet)
                  </option>
                ))
              ) : (
                <>
                  <option value="1">Gelombang 1</option>
                  <option value="2">Gelombang 2</option>
                  <option value="3">Gelombang 3</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Opsi Tambahan untuk Lembar Skor */}
        {docType === "scoring" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80">
            {/* Tahap Pertandingan */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Tahap Pertandingan yang Dicetak
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTahap("kualifikasi");
                    setSelectedGelombang("all");
                  }}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    selectedTahap === "kualifikasi"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Target className="w-3 h-3" />
                  <span>Kualifikasi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTahap("eliminasi");
                    setSelectedGelombang("all");
                  }}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    selectedTahap === "eliminasi"
                      ? "bg-amber-600 text-white shadow-md shadow-amber-600/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Swords className="w-3 h-3" />
                  <span>Eliminasi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTahap("aduan");
                    setSelectedGelombang("all");
                  }}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    selectedTahap === "aduan"
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Swords className="w-3 h-3" />
                  <span>Aduan 1v1</span>
                </button>
              </div>
            </div>

            {/* Filter Babak Aduan atau Kehadiran */}
            {selectedTahap === "aduan" ? (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Babak Pertandingan Aduan
                </label>
                <select
                  value={selectedAduanRound}
                  onChange={(e) => setSelectedAduanRound(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500 cursor-pointer"
                >
                  <option value="all">Semua Babak Aduan</option>
                  <option value="r32">1/16 Besar (32 Besar)</option>
                  <option value="r16">1/8 Besar (16 Besar)</option>
                  <option value="r8">Perempat Final (8 Besar)</option>
                  <option value="r4">Semifinal</option>
                  <option value="final">Final & Juara 3</option>
                </select>
              </div>
            ) : selectedTahap === "kualifikasi" ? (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Filter Kehadiran (Absensi Lapangan)
                </label>
                <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setAttendanceFilter("hadir")}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      attendanceFilter === "hadir"
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span>Hadir Saja ({totalHadir})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceFilter("all")}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      attendanceFilter === "all"
                        ? "bg-slate-700 text-white shadow-md"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span>Semua ({totalInScope})</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Nama Wasit / Pencatat */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Nama Wasit / Pencatat (Opsional)
              </label>
              <input
                type="text"
                value={namaWasit}
                onChange={(e) => setNamaWasit(e.target.value)}
                placeholder="Kosongkan untuk ditulis manual oleh wasit"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>
        )}

        {/* Opsi Tambahan untuk E-Tiket */}
        {docType === "etiket" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80">
            {/* Filter Foto */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-400">
                  Filter Foto Pass
                </label>
                <span className="text-[10px] text-purple-400 font-semibold">
                  {totalWithPhoto} Ada Foto / {totalNoPhoto} Tanpa Foto
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setPhotoFilter("has_photo")}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    photoFilter === "has_photo"
                      ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title="Hanya tampilkan/cetak pass untuk peserta yang SUDAH memiliki foto"
                >
                  <Image className="w-3.5 h-3.5 text-purple-200" />
                  <span>Ada Foto ({totalWithPhoto})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoFilter("all")}
                  className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    photoFilter === "all"
                      ? "bg-slate-700 text-white shadow-md"
                      : "text-slate-400 hover:text-white"
                  }`}
                  title="Tampilkan semua pass peserta termasuk yang belum mengunggah foto"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Semua ({totalInScope})</span>
                </button>
              </div>
            </div>

            {/* Pick / Select to Print Controls */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Pilih Lembar Cetak (Pick to Print)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePickAllEtiket(gelombangFilteredSlots)}
                  className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  title="Pilih seluruh lembar E-Tiket"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Pick All</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUnpickAllEtiket(gelombangFilteredSlots)}
                  className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  title="Kosongkan semua pilihan lembar E-Tiket"
                >
                  <Square className="w-3.5 h-3.5 text-rose-400" />
                  <span>Unpick All</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Info Banner Cetak */}
      {docType === "scoring" && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full animate-pulse ${
                selectedTahap === "kualifikasi"
                  ? "bg-emerald-500"
                  : selectedTahap === "eliminasi"
                  ? "bg-amber-500"
                  : "bg-blue-500"
              }`}
            />
            <span>
              Menampilkan{" "}
              <strong className="text-white">{filteredSlotsLength}</strong> lembar
              Scoring {selectedTahap.toUpperCase()} siap cetak.
            </span>
          </div>
          {selectedTahap === "kualifikasi" &&
            attendanceFilter === "hadir" &&
            totalTidakHadir > 0 && (
              <span className="text-amber-400 font-medium">
                {totalTidakHadir} atlet tidak hadir otomatis di-skip.
              </span>
            )}
          {selectedTahap === "eliminasi" && (
            <span className="text-amber-400 font-medium">
              Babak Eliminasi (Kuota {currentCategory?.kuotaEliminasi ?? 32} Atlet).
            </span>
          )}
          {selectedTahap === "aduan" && (
            <span className="text-blue-400 font-medium">
              Babak Aduan 1v1 (Kuota {currentCategory?.quotaAduan ?? 16} Atlet).
            </span>
          )}
        </div>
      )}

      {docType === "etiket" && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
            <span>
              Siap cetak{" "}
              <strong className="text-white">{filteredSlotsLength}</strong> dari{" "}
              <strong>{totalInScope}</strong> E-Tiket / Pass.
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            {photoFilter === "has_photo" && totalNoPhoto > 0 && (
              <span className="text-purple-400 font-medium">
                {totalNoPhoto} peserta tanpa foto di-filter out.
              </span>
            )}
            <span className="text-emerald-400 font-bold">
              {selectedEtiketIds.size} Lembar Terpilih untuk Dicetak
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
