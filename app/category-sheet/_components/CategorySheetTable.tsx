"use client";

import { CheckCircle2, RefreshCw } from "lucide-react";
import { getColumnLetter } from "./types";

interface Props {
  loading: boolean;
  filteredRows: any[];
  numRambahanKual: number;
  numRambahanElim: number;
  showGBT: boolean;
  showKual: boolean;
  showElim: boolean;
  showAduan: boolean;
  totalColsCount: number;
  onOpenValidationModal: (row: any, stage: "KUALIFIKASI" | "ELIMINASI", rNum: number) => void;
  onOpenAduanModal: (row: any, roundKey: string) => void;
}

export function CategorySheetTable({
  loading,
  filteredRows,
  numRambahanKual,
  numRambahanElim,
  showGBT,
  showKual,
  showElim,
  showAduan,
  totalColsCount,
  onOpenValidationModal,
  onOpenAduanModal,
}: Props) {
  // Helper render sel tabel babak Aduan
  const renderAduanCell = (r: any, roundKey: string) => {
    const detail = r.aduan?.roundDetails?.[roundKey];
    const rawText = r.aduan?.[roundKey] || "-";

    if (!detail) {
      return (
        <span className="text-slate-600">{rawText !== "-" ? rawText : "-"}</span>
      );
    }

    const rbs = detail.rambahans || [];
    const hasRambahans = rbs.length > 0;
    const r1 = rbs.find((x: any) => Number(x.nomor) === 1)?.totalRambahan;
    const r2 = rbs.find((x: any) => Number(x.nomor) === 2)?.totalRambahan;

    return (
      <div
        onClick={() => onOpenAduanModal(r, roundKey)}
        className="cursor-pointer hover:bg-blue-500/20 px-1 py-1 rounded transition-colors group/cell select-none"
        title={`Klik untuk validasi / koreksi skor Aduan ${detail.roundTitle} (${r.name})`}
      >
        <div className="font-semibold text-blue-300 group-hover/cell:underline leading-tight flex items-center justify-center gap-1">
          <span>{rawText}</span>
        </div>
        {hasRambahans && (
          <div className="text-[9px] text-blue-400/80 font-mono mt-0.5 whitespace-nowrap">
            {r1 !== undefined ? `R1:${r1}` : ""}{r2 !== undefined ? ` R2:${r2}` : ""}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      <div className="overflow-x-auto max-h-[76vh] scrollbar-thin">
        <table className="w-full text-left border-collapse select-text">
          {/* Table Header: Two Rows (Category Stages & Column Detail) */}
          <thead className="sticky top-0 z-20 bg-slate-950 text-white font-mono text-[11px] shadow-md border-b border-slate-700">
            {/* Row 0: Excel Column Letters (A, B, C, D...) */}
            <tr className="bg-slate-950/95 border-b border-slate-800/80 text-[10px] text-slate-500 font-mono select-none">
              {[...Array(totalColsCount)].map((_, cIdx) => (
                <th
                  key={cIdx}
                  className="py-1 px-1 text-center font-normal border-r border-slate-800/50"
                >
                  {getColumnLetter(cIdx)}
                </th>
              ))}
            </tr>

            {/* Row 1: Major Stage Super Headers */}
            <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider font-bold">
              <th className="bg-slate-950 py-2.5 px-3 border-r border-slate-800 text-slate-300" colSpan={11}>
                IDENTITAS ATLET & WILAYAH
              </th>

              {showGBT && (
                <th className="bg-red-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-red-300" colSpan={4}>
                  G-BT (BAGAN ALOKASI)
                </th>
              )}

              {showKual && (
                <th
                  className="bg-emerald-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-emerald-300"
                  colSpan={numRambahanKual + 5}
                >
                  1. TAHAP KUALIFIKASI ({numRambahanKual} RAMBAHAN)
                </th>
              )}

              {showElim && (
                <th
                  className="bg-amber-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-amber-300"
                  colSpan={numRambahanElim + 3}
                >
                  2. TAHAP ELIMINASI ({numRambahanElim} RAMBAHAN)
                </th>
              )}

              {showAduan && (
                <th className="bg-blue-950/80 border-r border-slate-800 py-2.5 px-2 text-center text-blue-300" colSpan={7}>
                  3. TAHAP ADUAN (BAGAN 5 BABAK)
                </th>
              )}

              <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={3}>
                STATUS & KONTAK
              </th>
              <th className="bg-slate-950 py-2.5 px-2 text-center text-slate-400" colSpan={2}>
                SERTIFIKAT
              </th>
            </tr>

            {/* Row 2: Detailed Column Titles */}
            <tr className="bg-slate-950 text-slate-400 text-[10px] uppercase font-semibold border-b border-slate-800">
              <th className="py-2 px-2 text-center border-r border-slate-800">Row</th>
              <th className="py-2 px-2 text-center border-r border-slate-800 text-slate-300" title="Nomor Urut Pendaftaran Global Master Spreadsheet">
                No. Urut
              </th>
              <th className="py-2 px-2.5 border-r border-slate-800 text-slate-200">ID Peserta</th>
              <th className="py-2 px-3 border-r border-slate-800 text-slate-100">Nama Atlet</th>
              <th className="py-2 px-2 text-center border-r border-slate-800">L/P</th>
              <th className="py-2 px-3 border-r border-slate-800">Klub / Kontingen</th>
              <th className="py-2 px-3 border-r border-slate-800">Asal Sekolah</th>
              <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-mono whitespace-nowrap">NISN</th>
              <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-mono whitespace-nowrap">No. KTA</th>
              <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-medium whitespace-nowrap">Kabupaten / Kota</th>
              <th className="py-2 px-3 border-r border-slate-800 text-slate-300 font-medium whitespace-nowrap">Provinsi</th>

              {/* G-BT Columns */}
              {showGBT && (
                <>
                  <th className="py-2 px-2 text-center border-r border-slate-800">Gel.</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800">Btl.</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800">Tgt.</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 font-bold text-slate-200">G-BT Slot</th>
                </>
              )}

              {/* Kualifikasi Columns with Dynamic Rambahan */}
              {showKual && (
                <>
                  {[...Array(numRambahanKual)].map((_, idx) => (
                    <th
                      key={idx}
                      className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400/90 font-mono"
                      title={`Skor Rambahan ${idx + 1}`}
                    >
                      R{idx + 1}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold bg-emerald-950/40">
                    Total Skor
                  </th>
                  <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 5</th>
                  <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml 6</th>
                  <th className="py-2 px-1 text-center border-r border-slate-800 text-emerald-400">Jml +</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-emerald-300 font-bold bg-emerald-950/40">
                    Rank
                  </th>
                </>
              )}

              {/* Eliminasi Columns with Dynamic Rambahan */}
              {showElim && (
                <>
                  {[...Array(numRambahanElim)].map((_, idx) => (
                    <th
                      key={idx}
                      className="py-2 px-1 text-center border-r border-slate-800 text-amber-400/90 font-mono"
                      title={`Skor Rambahan ${idx + 1}`}
                    >
                      R{idx + 1}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold bg-amber-950/40">
                    Total Elim.
                  </th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300 font-bold">
                    Rank Elim.
                  </th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-amber-300">
                    Lolos Aduan
                  </th>
                </>
              )}

              {/* Aduan Columns: 5 Babak + Seed + Medali */}
              {showAduan && (
                <>
                  <th className="py-2 px-1 text-center border-r border-slate-800 text-blue-300">Seed</th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Babak 1/16 (32 Besar)">
                    1/16
                  </th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Babak 1/8 (16 Besar)">
                    1/8
                  </th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Quarter Final (Perempat Final)">
                    1/4 (QF)
                  </th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Semi Final">
                    1/2 (SF)
                  </th>
                  <th className="py-2 px-2 text-center border-r border-slate-800 text-blue-300 font-mono" title="Final & Perebutan Juara 3">
                    Final / J3
                  </th>
                  <th className="py-2 px-3 text-center border-r border-slate-800 text-blue-300 font-bold bg-blue-950/40">
                    Hasil / Medali
                  </th>
                </>
              )}

              {/* Status & Kontak Columns */}
              <th className="py-2 px-2 text-center border-r border-slate-800">Tagihan</th>
              <th className="py-2 px-2 text-center border-r border-slate-800">Absen</th>
              <th className="py-2 px-2 border-r border-slate-800">WhatsApp</th>
              <th className="py-2 px-2 border-r border-slate-800">No. Surat</th>
              <th className="py-2 px-2 border-r border-slate-800">Gelar Juara</th>
            </tr>
          </thead>

          {/* Table Body (Spreadsheet Cells) */}
          <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
            {loading ? (
              <tr>
                <td colSpan={totalColsCount} className="py-16 text-center text-slate-500 font-sans">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                  <span>Memuat lembar spreadsheet kategori...</span>
                </td>
              </tr>
            ) : filteredRows.length === 0 ? (
              <tr>
                <td colSpan={totalColsCount} className="py-16 text-center text-slate-500 font-sans">
                  Tidak ada data peserta ditemukan untuk filter ini.
                </td>
              </tr>
            ) : (
              filteredRows.map((r, idx) => {
                const isLunas = r.status === "LUNAS";
                const hasGBT = r.gbt && r.gbt !== "-";

                return (
                  <tr
                    key={r.pCatId || idx}
                    className="hover:bg-slate-800/50 transition-colors group"
                  >
                    {/* Row Gutter (Spreadsheet Row Number: 1, 2, 3...) */}
                    <td className="py-1.5 px-2 text-center text-slate-600 bg-slate-950/80 border-r border-slate-800 select-none text-[10px]">
                      {idx + 1}
                    </td>

                    {/* No. Urut Pendaftaran Global Master Spreadsheet */}
                    <td className="py-1.5 px-2 text-center text-slate-300 border-r border-slate-800/80 font-bold" title="Nomor Urut Pendaftaran Global Master">
                      {r.regOrder ?? r.no}
                    </td>

                    {/* ID Peserta */}
                    <td className="py-1.5 px-2.5 font-bold text-white border-r border-slate-800/80">
                      {r.uniqueId}
                    </td>

                    {/* Nama Atlet */}
                    <td className="py-1.5 px-3 font-sans font-semibold text-slate-100 border-r border-slate-800/80 whitespace-nowrap">
                      {r.name}
                    </td>

                    {/* Gender */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          r.gender === "L"
                            ? "bg-blue-900/40 text-blue-300"
                            : "bg-pink-900/40 text-pink-300"
                        }`}
                      >
                        {r.gender}
                      </span>
                    </td>

                    {/* Klub / Kontingen */}
                    <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap">
                      {r.kontingen}
                    </td>

                    {/* Asal Sekolah */}
                    <td className="py-1.5 px-3 font-sans text-slate-400 border-r border-slate-800/80 whitespace-nowrap">
                      {r.sekolah}
                    </td>

                    {/* NISN */}
                    <td className="py-1.5 px-3 font-mono text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                      {r.nisn && r.nisn !== "-" ? (
                        r.nisn
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>

                    {/* No. KTA */}
                    <td className="py-1.5 px-3 font-mono text-emerald-400 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                      {r.noKta && r.noKta !== "-" ? (
                        r.noKta
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>

                    {/* Kabupaten / Kota */}
                    <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                      {r.kabupatenKota && r.kabupatenKota !== "-" ? (
                        r.kabupatenKota
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>

                    {/* Provinsi */}
                    <td className="py-1.5 px-3 font-sans text-slate-300 border-r border-slate-800/80 whitespace-nowrap text-[11px]">
                      {r.provinsi && r.provinsi !== "-" ? (
                        r.provinsi
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>

                    {/* G-BT Columns */}
                    {showGBT && (
                      <>
                        <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                          {r.gelombang}
                        </td>
                        <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80">
                          {r.bantalan}
                        </td>
                        <td className="py-1.5 px-2 text-center text-slate-400 border-r border-slate-800/80 font-bold">
                          {r.target}
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold">
                          {hasGBT ? (
                            <span className="text-red-400 bg-red-950/50 border border-red-800/50 px-2 py-0.5 rounded font-mono">
                              {r.gbt}
                            </span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Kualifikasi: Rambahan 1..N + Total + Detail */}
                    {showKual && (
                      <>
                        {[...Array(numRambahanKual)].map((_, kIdx) => {
                          const val = r.kualifikasi?.rambahanTotals?.[kIdx];
                          return (
                            <td
                              key={kIdx}
                              onClick={() => onOpenValidationModal(r, "KUALIFIKASI", kIdx + 1)}
                              className="py-1.5 px-1 text-center border-r border-slate-800/80 text-emerald-400/90 hover:bg-emerald-500/20 cursor-pointer font-bold transition-colors group/cell select-none"
                              title={`Klik untuk validasi / koreksi skor Rambahan ${kIdx + 1} (${r.name})`}
                            >
                              <span className="group-hover/cell:underline decoration-emerald-400">
                                {val !== undefined && val !== null ? val : "-"}
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300 bg-emerald-950/20">
                          {r.kualifikasi?.total !== null && r.kualifikasi?.total !== undefined
                            ? r.kualifikasi.total
                            : "-"}
                        </td>
                        <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-slate-400">
                          {r.kualifikasi?.jml5 ?? "-"}
                        </td>
                        <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-slate-400">
                          {r.kualifikasi?.jml6 ?? "-"}
                        </td>
                        <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-emerald-400">
                          {r.kualifikasi?.jmlPlus ?? "-"}
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-emerald-300 bg-emerald-950/20">
                          {r.kualifikasi?.rank ? `#${r.kualifikasi.rank}` : "-"}
                        </td>
                      </>
                    )}

                    {/* Eliminasi: Rambahan 1..N + Total + Detail */}
                    {showElim && (
                      <>
                        {[...Array(numRambahanElim)].map((_, eIdx) => {
                          const val = r.eliminasi?.rambahanTotals?.[eIdx];
                          return (
                            <td
                              key={eIdx}
                              onClick={() => onOpenValidationModal(r, "ELIMINASI", eIdx + 1)}
                              className="py-1.5 px-1 text-center border-r border-slate-800/80 text-amber-400/90 hover:bg-amber-500/20 cursor-pointer font-bold transition-colors group/cell select-none"
                              title={`Klik untuk validasi / koreksi skor Rambahan ${eIdx + 1} (${r.name})`}
                            >
                              <span className="group-hover/cell:underline decoration-amber-400">
                                {val !== undefined && val !== null ? val : "-"}
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold text-amber-300 bg-amber-950/20">
                          {r.eliminasi?.total !== null && r.eliminasi?.total !== undefined
                            ? r.eliminasi.total
                            : "-"}
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-amber-300 font-bold">
                          {r.eliminasi?.rank ? `#${r.eliminasi.rank}` : "-"}
                        </td>
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                          {r.eliminasi?.isPass ? (
                            <span className="text-emerald-400 font-bold">✓ LOLOS</span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Aduan (Bagan) 5 Babak + Seed + Medali */}
                    {showAduan && (
                      <>
                        {/* Seed */}
                        <td className="py-1.5 px-1 text-center border-r border-slate-800/80 text-blue-300 font-mono">
                          {r.aduan?.seed ? `#${r.aduan.seed}` : "-"}
                        </td>

                        {/* Babak 1/16 */}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                          {renderAduanCell(r, "r16")}
                        </td>

                        {/* Babak 1/8 */}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                          {renderAduanCell(r, "r8")}
                        </td>

                        {/* Quarter Final 1/4 */}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                          {renderAduanCell(r, "r4")}
                        </td>

                        {/* Semi Final 1/2 */}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 text-slate-300 font-mono text-[10px]">
                          {renderAduanCell(r, "r2")}
                        </td>

                        {/* Final / Juara 3 */}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-semibold text-blue-200 font-mono text-[10px]">
                          {renderAduanCell(r, "finalJ3")}
                        </td>

                        {/* Hasil / Medali */}
                        <td className="py-1.5 px-2 text-center border-r border-slate-800/80 font-bold font-sans">
                          {r.aduan?.result && r.aduan.result !== "-" ? (
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] ${
                                r.aduan.result.includes("Juara 1") || r.aduan.result.includes("🥇")
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                  : r.aduan.result.includes("Juara 2") || r.aduan.result.includes("🥈")
                                  ? "bg-slate-300/20 text-slate-200 border border-slate-300/40"
                                  : r.aduan.result.includes("Juara 3") || r.aduan.result.includes("🥉")
                                  ? "bg-amber-700/20 text-amber-400 border border-amber-700/40"
                                  : "text-blue-300"
                              }`}
                            >
                              {r.aduan.result}
                            </span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      </>
                    )}

                    {/* Status Tagihan */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLunas
                            ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/40"
                            : "bg-amber-950/60 text-amber-400 border border-amber-800/40"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>

                    {/* Kehadiran */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-800/80">
                      {r.hadir ? (
                        <span className="text-emerald-400 font-bold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Hadir</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>

                    {/* WhatsApp */}
                    <td className="py-1.5 px-2 text-slate-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                      {r.whatsapp}
                    </td>
                    <td className="py-1.5 px-2 text-amber-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                      {r.certificateNumber || "-"}
                    </td>
                    <td className="py-1.5 px-2 text-emerald-400 border-r border-slate-800/80 whitespace-nowrap font-mono text-[10px]">
                      {r.juaraLabel || "-"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
