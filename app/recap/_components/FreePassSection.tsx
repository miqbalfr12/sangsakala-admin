"use client";

import React from "react";
import Link from "next/link";
import {
  Search,
  Download,
  RefreshCw,
  Gift,
  History,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from "lucide-react";
import { FreePassView, FreePassItem, FreePassLogItem } from "./types";
import { formatDateTime } from "./utils";

interface FreePassSectionProps {
  freePassSubView: FreePassView;
  setFreePassSubView: (v: FreePassView) => void;
  search: string;
  setSearch: (s: string) => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  filteredFreePassList: FreePassItem[];
  filteredFreePassLogs: FreePassLogItem[];
  loading: boolean;
  totalFreePassCount: number;
  totalLogsCount: number;
  onExportList: () => void;
  onExportLogs: () => void;
}

export function FreePassSection({
  freePassSubView,
  setFreePassSubView,
  search,
  setSearch,
  selectedCategory,
  setSelectedCategory,
  filteredFreePassList,
  filteredFreePassLogs,
  loading,
  totalFreePassCount,
  totalLogsCount,
  onExportList,
  onExportLogs,
}: FreePassSectionProps) {
  return (
    <div className="space-y-4">
      {/* Sub-View Switcher (List vs Logs) */}
      <div className="flex items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-xl border border-slate-800 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFreePassSubView("LIST")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              freePassSubView === "LIST"
                ? "bg-emerald-600 text-white shadow"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Daftar Peserta Free Pass ({totalFreePassCount})</span>
          </button>

          <button
            onClick={() => setFreePassSubView("LOGS")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              freePassSubView === "LOGS"
                ? "bg-blue-600 text-white shadow"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat Log Audit Trail ({totalLogsCount})</span>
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
                className="w-full sm:w-48 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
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
                onClick={onExportList}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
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
                      <tr key={`${(p as any).id}-${(p as any).pCatId || idx}`} className="hover:bg-slate-800/40 transition-colors">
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
                          {(p as any).isFreeBypass ? (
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
                          {formatDateTime((p as any).verifiedAt || (p as any).createdAt)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {p.paymentStatus || "LUNAS"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Link
                            href={`/participants?q=${encodeURIComponent(p.uniqueId)}`}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] border border-slate-700 transition-all cursor-pointer"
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
                onClick={onExportLogs}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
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
                          {(l as any).isFreePass ? (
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
  );
}
