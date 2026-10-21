"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  Download,
  RefreshCw,
  FileX,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { LunasNoProofItem } from "./types";

interface LunasNoProofSectionProps {
  search: string;
  setSearch: (s: string) => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  filteredLunasNoProof: LunasNoProofItem[];
  loading: boolean;
  onExport: () => void;
  onOpenWaChat: (name: string, uniqueId: string, phone: string, issue: string) => void;
}

export function LunasNoProofSection({
  search,
  setSearch,
  selectedCategory,
  setSelectedCategory,
  filteredLunasNoProof,
  loading,
  onExport,
  onOpenWaChat,
}: LunasNoProofSectionProps) {
  return (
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
            className="w-full sm:w-48 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-purple-500 cursor-pointer"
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
            onClick={onExport}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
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
                  <tr key={(p as any).id || p.uniqueId} className="hover:bg-slate-800/40 transition-colors">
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
                              onOpenWaChat(
                                p.name,
                                p.uniqueId,
                                p.contactWa,
                                "Status Pendaftaran LUNAS tetapi Bukti Pembayaran Belum Terunggah"
                              )
                            }
                            title="Kirim Pesan WhatsApp Pengingat"
                            className="p-1 rounded bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all border border-emerald-600/30 flex-shrink-0 cursor-pointer"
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
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all cursor-pointer"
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
  );
}
