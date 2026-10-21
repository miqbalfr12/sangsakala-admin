"use client";

import React from "react";
import Link from "next/link";
import {
  Filter,
  Search,
  Download,
  RefreshCw,
  School,
  CheckCircle2,
  XCircle,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { PelajarFilter, PelajarIncompleteItem, SummaryData } from "./types";

interface PelajarAuditSectionProps {
  pelajarSubFilter: PelajarFilter;
  setPelajarSubFilter: (f: PelajarFilter) => void;
  summary?: SummaryData;
  search: string;
  setSearch: (s: string) => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  filteredPelajar: PelajarIncompleteItem[];
  loading: boolean;
  onExport: () => void;
  onOpenWaChat: (name: string, uniqueId: string, phone: string, issue: string) => void;
}

export function PelajarAuditSection({
  pelajarSubFilter,
  setPelajarSubFilter,
  summary,
  search,
  setSearch,
  selectedCategory,
  setSelectedCategory,
  filteredPelajar,
  loading,
  onExport,
  onOpenWaChat,
}: PelajarAuditSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
        <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5" /> Filter Kelengkapan:
        </span>

        <button
          onClick={() => setPelajarSubFilter("ALL")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            pelajarSubFilter === "ALL"
              ? "bg-amber-600 text-white shadow"
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          Semua Belum Lengkap ({summary?.totalPelajarIncomplete || 0})
        </button>

        <button
          onClick={() => setPelajarSubFilter("NO_NISN_NO_WILAYAH")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            pelajarSubFilter === "NO_NISN_NO_WILAYAH"
              ? "bg-red-600 text-white shadow"
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          Belum NISN & Belum Wilayah ({summary?.pelajarNoNisnNoWilayahCount || 0})
        </button>

        <button
          onClick={() => setPelajarSubFilter("NO_NISN_HAS_WILAYAH")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            pelajarSubFilter === "NO_NISN_HAS_WILAYAH"
              ? "bg-amber-600 text-white shadow"
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          Belum NISN (Wilayah Sudah Ada) ({summary?.pelajarNoNisnHasWilayahCount || 0})
        </button>

        <button
          onClick={() => setPelajarSubFilter("HAS_NISN_NO_WILAYAH")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            pelajarSubFilter === "HAS_NISN_NO_WILAYAH"
              ? "bg-orange-600 text-white shadow"
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          Belum Wilayah (NISN Ada) ({summary?.pelajarHasNisnNoWilayahCount || 0})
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
            className="w-full sm:w-44 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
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
            onClick={onExport}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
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
                  <tr key={(p as any).id || p.uniqueId} className="hover:bg-slate-800/40 transition-colors">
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
                      {(p as any).hasNisn ? (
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
                          (p as any).subtype === "NO_NISN_NO_WILAYAH"
                            ? "bg-red-500/10 text-red-400 border-red-500/30"
                            : (p as any).subtype === "NO_NISN_HAS_WILAYAH"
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
                            onClick={() => onOpenWaChat(p.name, p.uniqueId, p.contactWa, p.missing)}
                            title="Kirim Pesan WhatsApp Pengingat"
                            className="p-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all border border-emerald-600/30 flex-shrink-0 cursor-pointer"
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
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all cursor-pointer"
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
  );
}
