"use client";

import React from "react";
import {
  Trophy,
  Swords,
  ChevronDown,
  ChevronRight,
  Target,
  Edit3,
  Eye,
} from "lucide-react";
import { ViewerData, ScorecardModalState, SelectedMatch } from "./types";

interface RankingsSectionProps {
  categories: any[];
  selectedCatId: string;
  setSelectedCatId: (id: string) => void;
  activeStage: "KUALIFIKASI" | "ELIMINASI" | "ADUAN";
  setActiveStage: (stage: "KUALIFIKASI" | "ELIMINASI" | "ADUAN") => void;
  aduanRound: "ALL" | "1/16" | "1/8" | "1/4" | "SEMIFINAL" | "FINAL";
  setAduanRound: (r: "ALL" | "1/16" | "1/8" | "1/4" | "SEMIFINAL" | "FINAL") => void;
  loadingRankings: boolean;
  viewerData: ViewerData;
  currentRankingsList: any[];
  currentTieBreakerCols: Array<{ key: string; label: string; colorClass: string }>;
  expandedRows: Set<string>;
  toggleRow: (id: string) => void;
  onSelectMatch: (match: SelectedMatch) => void;
  onOpenScorecardForMatch: (match: any, roundTitle?: string) => void;
  onOpenScorecardForEdit: (participant: any, rb: any, rbIdx: number) => void;
  onSelectScorecard: (sc: ScorecardModalState) => void;
  getPhotoUrl: (url?: string) => string;
}

export function RankingsSection({
  categories,
  selectedCatId,
  setSelectedCatId,
  activeStage,
  setActiveStage,
  aduanRound,
  setAduanRound,
  loadingRankings,
  viewerData,
  currentRankingsList,
  currentTieBreakerCols,
  expandedRows,
  toggleRow,
  onSelectMatch,
  onOpenScorecardForMatch,
  onOpenScorecardForEdit,
  onSelectScorecard,
  getPhotoUrl,
}: RankingsSectionProps) {
  return (
    <div className="lg:col-span-7 space-y-4">
      {/* Header Kontrol: Kategori & Stage Tabs */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h2 className="font-bold text-white text-sm">Klasemen & Peringkat Resmi FESPATI</h2>
          </div>

          {/* Selector Kategori */}
          <select
            value={selectedCatId}
            onChange={(e) => setSelectedCatId(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-semibold focus:outline-none focus:border-red-500 cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Pilihan Tahap: Kualifikasi | Eliminasi | Aduan (Bagan) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
          <span className="text-xs text-slate-400 font-medium mr-1">Tahap:</span>
          <button
            type="button"
            onClick={() => setActiveStage("KUALIFIKASI")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeStage === "KUALIFIKASI"
                ? "bg-red-600 text-white shadow-sm"
                : "bg-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            Kualifikasi
          </button>
          <button
            type="button"
            onClick={() => setActiveStage("ELIMINASI")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeStage === "ELIMINASI"
                ? "bg-red-600 text-white shadow-sm"
                : "bg-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            Eliminasi
          </button>
          <button
            type="button"
            onClick={() => setActiveStage("ADUAN")}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeStage === "ADUAN"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Swords className="w-3 h-3" />
            <span>Aduan (Bagan)</span>
          </button>

          {/* Sub-Babak jika Aduan dipilih */}
          {activeStage === "ADUAN" && (
            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-[11px] text-amber-400/80 font-medium">Babak:</span>
              <select
                value={aduanRound}
                onChange={(e) => setAduanRound(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-xs text-slate-300"
              >
                <option value="ALL">Semua Babak</option>
                <option value="1/16">1/16 Besar</option>
                <option value="1/8">1/8 Besar</option>
                <option value="1/4">1/4 (Perempat Final)</option>
                <option value="SEMIFINAL">Semifinal</option>
                <option value="FINAL">Final & Juara 3</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Tampilan Konten Stage: Klasemen (Kualifikasi / Eliminasi) VS Bagan Aduan */}
      {activeStage === "ADUAN" ? (
        /* VIEW ADUAN (BAGAN & MATCHES) */
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
          {loadingRankings ? (
            <div className="p-8 text-center text-xs text-slate-500">Memuat data aduan...</div>
          ) : !viewerData.aduan ||
            !viewerData.aduan.rounds ||
            viewerData.aduan.rounds.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Bagan aduan belum dibuka atau belum terbentuk untuk kategori ini.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Juara / Podium Highlight jika ada */}
              {viewerData.aduan.championName && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-950 border border-amber-500/20 rounded-lg p-3 text-xs">
                  <div className="flex items-center gap-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded">
                    <span className="text-lg">🥇</span>
                    <div className="truncate">
                      <p className="font-bold text-amber-300 truncate">
                        {viewerData.aduan.championName}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {viewerData.aduan.championKontingen}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-slate-400/10 border border-slate-400/30 rounded">
                    <span className="text-lg">🥈</span>
                    <div className="truncate">
                      <p className="font-bold text-slate-200 truncate">
                        {viewerData.aduan.juara2Name || "-"}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {viewerData.aduan.juara2Kontingen || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-amber-700/10 border border-amber-700/30 rounded">
                    <span className="text-lg">🥉</span>
                    <div className="truncate">
                      <p className="font-bold text-amber-500 truncate">
                        {viewerData.aduan.juara3Name || "-"}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {viewerData.aduan.juara3Kontingen || "-"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Daftar Match per Round */}
              {viewerData.aduan.rounds
                .filter((round: any) => {
                  if (aduanRound === "ALL") return true;
                  const title = (round.title || "").toUpperCase();
                  if (aduanRound === "1/16") return title.includes("1/16") || title.includes("32");
                  if (aduanRound === "1/8") return title.includes("1/8") || title.includes("16");
                  if (aduanRound === "1/4")
                    return (
                      title.includes("1/4") ||
                      title.includes("QUARTER") ||
                      title.includes("PEREMPAT")
                    );
                  if (aduanRound === "SEMIFINAL") return title.includes("SEMI");
                  if (aduanRound === "FINAL")
                    return title.includes("FINAL") || title.includes("JUARA");
                  return true;
                })
                .map((round: any, rIdx: number) => (
                  <div key={rIdx} className="space-y-2">
                    <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Swords className="w-3 h-3" />
                      <span>{round.title}</span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {round.matches.map((match: any, mIdx: number) => {
                        return (
                          <div
                            key={match.id || mIdx}
                            onClick={() => onSelectMatch({ ...match, roundTitle: round.title })}
                            className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-lg p-3 space-y-2 shadow-sm cursor-pointer transition-all hover:shadow-md group relative"
                          >
                            <div className="flex items-center justify-between text-[10px] text-slate-500 border-b border-slate-800/80 pb-1">
                              <span>Match #{mIdx + 1}</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenScorecardForMatch(match, round.title);
                                  }}
                                  className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 transition-colors cursor-pointer"
                                  title="Buka validasi dan lihat lembar skor fisik pertandingan ini"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Validasi & Scorecard</span>
                                </button>
                                <span className="flex items-center gap-1 text-amber-500/80 group-hover:text-amber-400 font-medium">
                                  <Eye className="w-3 h-3" />
                                  <span>Lihat Skor</span>
                                </span>
                              </div>
                            </div>

                            {match.participants?.map((p: any, pIdx: number) => (
                              <div
                                key={pIdx}
                                className={`flex items-center justify-between p-2 rounded ${
                                  p.isWinner
                                    ? "bg-emerald-500/10 border border-emerald-500/30 font-bold text-white"
                                    : "bg-slate-900/60 text-slate-300"
                                }`}
                              >
                                <div className="min-w-0 pr-2">
                                  <span className="text-[10px] text-slate-500 font-mono mr-1.5">
                                    {p.label || `P${pIdx + 1}`}
                                  </span>
                                  <span className="text-xs truncate">{p.name}</span>
                                  <span className="block text-[10px] text-slate-400 truncate">
                                    {p.kontingen}
                                  </span>
                                </div>
                                <div className="text-right">
                                  <span className="font-mono text-sm font-bold text-amber-400">
                                    {p.totalScore || "0"}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      ) : (
        /* VIEW KLASEMEN (KUALIFIKASI / ELIMINASI) DENGAN EXPANDED DETAILS */
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-3 py-3 text-center w-12">Detail</th>
                  <th className="px-3 py-3 text-center w-12">Rank</th>
                  <th className="px-4 py-3">Nama Atlet</th>
                  <th className="px-4 py-3">Klub</th>
                  {currentTieBreakerCols.map((col) => (
                    <th key={col.key} className={`px-4 py-3 text-right ${col.colorClass}`}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {loadingRankings ? (
                  <tr>
                    <td
                      colSpan={4 + currentTieBreakerCols.length}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      Memuat klasemen...
                    </td>
                  </tr>
                ) : currentRankingsList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4 + currentTieBreakerCols.length}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      Belum ada skor yang diinput untuk tahap {activeStage} kategori ini.
                    </td>
                  </tr>
                ) : (
                  currentRankingsList.map((r, idx) => {
                    const pid = r.participantId || String(idx);
                    const isExpanded = expandedRows.has(pid);
                    const displayName = r.nama || r.name || "Peserta";
                    const displayUniqueId =
                      r.uniqueId || (r.bantalan ? `Bantalan ${r.bantalan}` : "-");
                    const rambahans = r.rambahanData || [];

                    return (
                      <React.Fragment key={pid}>
                        <tr
                          onClick={() => toggleRow(pid)}
                          className={`hover:bg-slate-800/40 transition-colors cursor-pointer ${
                            r.needsShootoff ? "bg-amber-500/5 border-l-2 border-amber-500" : ""
                          } ${isExpanded ? "bg-slate-800/20" : ""}`}
                        >
                          <td className="px-3 py-3 text-center text-slate-400">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 mx-auto text-red-400" />
                            ) : (
                              <ChevronRight className="w-4 h-4 mx-auto" />
                            )}
                          </td>
                          <td className="px-3 py-3 text-center font-bold">
                            {idx === 0 ? (
                              <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 inline-flex items-center justify-center font-bold">
                                1
                              </span>
                            ) : idx === 1 ? (
                              <span className="w-6 h-6 rounded-full bg-slate-400/20 text-slate-300 inline-flex items-center justify-center font-bold">
                                2
                              </span>
                            ) : idx === 2 ? (
                              <span className="w-6 h-6 rounded-full bg-amber-700/20 text-amber-600 inline-flex items-center justify-center font-bold">
                                3
                              </span>
                            ) : (
                              <span className="text-slate-400">{r.rank || idx + 1}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white text-sm">{displayName}</p>
                            <span className="font-mono text-[10px] text-slate-500">
                              {displayUniqueId}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-300 truncate max-w-[140px]">
                            {r.kontingen || "-"}
                          </td>
                          {currentTieBreakerCols.map((col) => {
                            const val =
                              col.key === "total" ? r.totalSkor ?? 0 : (r as any)[col.key] ?? 0;
                            return (
                              <td
                                key={col.key}
                                className={`px-4 py-3 text-right font-mono font-bold ${
                                  col.colorClass
                                } ${col.key === "total" ? "text-white text-sm" : ""}`}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>

                        {/* EXPANDABLE ROW RINCIAN NILAI PER RAMBAHAN */}
                        {isExpanded && (
                          <tr className="bg-slate-950/70 border-b border-slate-800">
                            <td colSpan={4 + currentTieBreakerCols.length} className="p-4 pl-12">
                              {rambahans.length === 0 ? (
                                <div className="text-xs text-slate-500 italic">
                                  Belum ada rincian anak panah yang tercatat untuk atlet ini.
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                                      <Target className="w-3.5 h-3.5" />
                                      <span>Rincian Poin per Rambahan ({displayName})</span>
                                    </h4>
                                    <div className="flex items-center gap-2 text-[11px]">
                                      {currentTieBreakerCols
                                        .filter((c) => c.key !== "total")
                                        .map((col) => (
                                          <span
                                            key={col.key}
                                            className={`px-2 py-0.5 rounded bg-slate-900 border border-slate-700/80 ${col.colorClass} font-bold`}
                                          >
                                            {col.label}: {(r as any)[col.key] ?? 0}
                                          </span>
                                        ))}
                                    </div>
                                  </div>

                                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                                    <table className="w-full text-center text-xs">
                                      <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                                        <tr>
                                          <th className="py-2 px-3 text-left w-24">Rambahan</th>
                                          {Array.from(
                                            {
                                              length: Math.max(
                                                ...rambahans.map(
                                                  (rb: any) => rb.arrows?.length || 6
                                                ),
                                                6
                                              ),
                                            },
                                            (_, i) => (
                                              <th key={i} className="py-2 px-2">
                                                A{i + 1}
                                              </th>
                                            )
                                          )}
                                          <th className="py-2 px-3 font-bold text-white w-20">
                                            Total
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-800/60 font-mono">
                                        {rambahans.map((rb: any, rbIdx: number) => {
                                          const maxArr = Math.max(
                                            ...rambahans.map((x: any) => x.arrows?.length || 6),
                                            6
                                          );
                                          return (
                                            <tr
                                              key={rbIdx}
                                              onClick={() => {
                                                const catObj = categories.find(
                                                  (c) =>
                                                    c.id === selectedCatId || c.slug === selectedCatId
                                                );
                                                const catSlug = catObj?.slug || "";
                                                const arrowCount =
                                                  (activeStage === "ELIMINASI"
                                                    ? catObj?.arrowEliminasi
                                                    : catObj?.arrowKualifikasi) ||
                                                  rb.arrows?.length ||
                                                  6;
                                                const numR =
                                                  (activeStage === "ELIMINASI"
                                                    ? catObj?.rambahanEliminasi
                                                    : catObj?.rambahanKualifikasi) ||
                                                  r.rambahanData?.length ||
                                                  6;
                                                const arrows = (rb.arrows || []).map((a: any) =>
                                                  String(a ?? "").trim()
                                                );
                                                while (arrows.length < arrowCount) arrows.push("");

                                                const realUniqueId =
                                                  r.uniqueId || r.participantId || "";
                                                const displayId =
                                                  r.uniqueId ||
                                                  (r.bantalan
                                                    ? `Bantalan ${r.bantalan}`
                                                    : r.participantId
                                                    ? r.participantId.slice(0, 8)
                                                    : "-");

                                                const rNum = Number(rb.nomor || rbIdx + 1);

                                                onSelectScorecard({
                                                  pesertaName: displayName,
                                                  uniqueId: realUniqueId,
                                                  displayId: displayId,
                                                  participantId: r.participantId,
                                                  categorySlug: catSlug,
                                                  rambahanNomor: rNum,
                                                  arrows: arrows,
                                                  total: rb.totalRambahan ?? "-",
                                                  photoUrl: rb.photoUrl
                                                    ? getPhotoUrl(rb.photoUrl)
                                                    : undefined,
                                                  runnerName: rb.runnerName,
                                                  dataEntryName: rb.dataEntryName,
                                                  timestamp: rb.timestamp,
                                                  allRambahans: r.rambahanData || [],
                                                  arrowCount: arrowCount,
                                                  numRambahans: numR,
                                                  targetFaceType:
                                                    catObj?.targetFaceType || "RING_6",
                                                });
                                              }}
                                              className="hover:bg-slate-900/80 cursor-pointer transition-colors group"
                                              title="Klik untuk melihat rincian scorecard"
                                            >
                                              <td className="py-1.5 px-3 text-left font-sans font-medium text-slate-300 flex items-center justify-between gap-2">
                                                <span>Rambahan {rb.nomor || rbIdx + 1}</span>
                                                <div className="flex items-center gap-1.5">
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      onOpenScorecardForEdit(r, rb, rbIdx);
                                                    }}
                                                    className="px-2 py-0.5 rounded text-[10px] bg-amber-500/10 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                                                    title="Koreksi / Validasi skor rambahan ini sebagai Admin Validator"
                                                  >
                                                    <Edit3 className="w-2.5 h-2.5" />
                                                    <span>Validasi</span>
                                                  </button>
                                                  <span className="text-[10px] text-slate-400 group-hover:text-slate-200 font-normal flex items-center gap-0.5 opacity-60 group-hover:opacity-100">
                                                    <Eye className="w-2.5 h-2.5" />
                                                    <span>Scorecard</span>
                                                  </span>
                                                </div>
                                              </td>
                                              {Array.from({ length: maxArr }, (_, aIdx) => {
                                                const val = rb.arrows?.[aIdx];
                                                const str =
                                                  val !== undefined && val !== null && val !== ""
                                                    ? String(val).trim()
                                                    : "-";
                                                const isPlus =
                                                  str === "+" || str.toUpperCase() === "X";
                                                const is6 = str === "6";
                                                const is5 = str === "5";
                                                const isMiss = str.toUpperCase() === "M";

                                                return (
                                                  <td
                                                    key={aIdx}
                                                    className={`py-1.5 px-2 ${
                                                      isPlus
                                                        ? "bg-red-500/20 text-red-400 font-black text-sm"
                                                        : is6
                                                        ? "text-blue-400 font-bold"
                                                        : is5
                                                        ? "text-emerald-400 font-bold"
                                                        : isMiss
                                                        ? "text-slate-600 italic"
                                                        : "text-slate-300"
                                                    }`}
                                                  >
                                                    {str}
                                                  </td>
                                                );
                                              })}
                                              <td className="py-1.5 px-3 font-bold text-white bg-slate-900/60">
                                                {rb.totalRambahan ?? "-"}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
