"use client";

import React from "react";
import { Swords, X, Edit3 } from "lucide-react";
import { SelectedMatch } from "./types";

interface AduanMatchModalProps {
  selectedMatch: SelectedMatch | null;
  onClose: () => void;
  onOpenScorecardForMatch: (match: SelectedMatch, roundTitle?: string) => void;
}

export function AduanMatchModal({
  selectedMatch,
  onClose,
  onOpenScorecardForMatch,
}: AduanMatchModalProps) {
  if (!selectedMatch) return null;

  const valid =
    selectedMatch.participants?.filter((p: any) => p.name && p.name !== "BYE") || [];
  const headers: string[] = valid[0]?.details?.map((d: any) => d.header) || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-amber-950/60 to-slate-950">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-amber-500" />
            <div>
              <span className="text-[10px] font-mono text-amber-400 tracking-wider uppercase font-semibold">
                Babak Aduan: {selectedMatch.roundTitle || "Match Details"}
              </span>
              <h3 className="font-bold text-white text-base leading-tight">
                Rincian Skor Pertandingan
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-x-auto">
          {valid.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ada peserta valid pada match ini (BYE).
            </div>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                  <th className="p-3 text-left w-52 font-semibold">Peserta</th>
                  {headers.map((h, i) => (
                    <th
                      key={i}
                      className={`p-2 text-center font-bold ${
                        h.startsWith("R") || h === "SO"
                          ? "bg-slate-900 text-amber-400"
                          : "text-slate-300"
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                  <th className="p-3 text-center font-bold text-amber-400 bg-slate-900 w-24">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono">
                {valid.map((p: any, pIdx: number) => (
                  <tr
                    key={pIdx}
                    className={
                      p.isWinner
                        ? "bg-emerald-950/20 text-white font-semibold"
                        : "bg-slate-900/30 text-slate-300"
                    }
                  >
                    <td className="p-3 text-left font-sans">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white text-sm">{p.name}</span>
                        {p.isWinner && (
                          <span className="text-[9px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30">
                            Menang
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {p.kontingen || "—"}
                      </div>
                    </td>
                    {p.details && p.details.length > 0 ? (
                      p.details.map((d: any, dIdx: number) => {
                        const isRambahan = d.header.startsWith("R") || d.header === "SO";
                        const isPlus = d.value === "+" || String(d.value).toUpperCase() === "X";
                        return (
                          <td
                            key={dIdx}
                            className={`p-2 text-center ${
                              isRambahan
                                ? "font-bold bg-slate-900/60 text-white"
                                : isPlus
                                ? "text-red-400 font-black"
                                : "text-slate-300"
                            }`}
                          >
                            {d.value === "" ? "—" : d.value}
                          </td>
                        );
                      })
                    ) : (
                      <td
                        colSpan={headers.length}
                        className="text-center text-slate-600 italic py-3"
                      >
                        Rincian anak panah belum tercatat
                      </td>
                    )}
                    <td className="p-3 text-center font-bold text-base text-amber-400 bg-slate-900/60">
                      {p.totalScore || "0"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onOpenScorecardForMatch(selectedMatch, selectedMatch.roundTitle);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Buka Validasi & View Scorecard</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
