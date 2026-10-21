"use client";

import React from "react";
import { Search, Download, RefreshCw, AlertTriangle, MapPin } from "lucide-react";
import { ProvinceItem } from "./types";

interface SebaranSectionProps {
  search: string;
  setSearch: (s: string) => void;
  filteredProvinces: ProvinceItem[];
  loading: boolean;
  onExport: () => void;
}

export function SebaranSection({
  search,
  setSearch,
  filteredProvinces,
  loading,
  onExport,
}: SebaranSectionProps) {
  return (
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
            onClick={onExport}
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
                      {(p as any).isUnfilled ? (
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
                            (p as any).isUnfilled
                              ? "bg-red-500"
                              : idx === 0
                              ? "bg-gradient-to-r from-blue-500 to-indigo-500"
                              : "bg-blue-500"
                          }`}
                          style={{ width: `${Math.max(Number(p.percentage), 2)}%` }}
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
  );
}
