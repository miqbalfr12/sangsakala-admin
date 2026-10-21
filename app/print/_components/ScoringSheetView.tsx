"use client";

import React from "react";
import { SlotItem, AduanMatch, SelectedTahap } from "./types";
import { encryptQRText } from "./utils";

interface ScoringSheetViewProps {
  selectedTahap: SelectedTahap;
  currentCategory: any;
  filteredAduanMatches: AduanMatch[];
  filteredSlots: SlotItem[];
  namaWasit: string;
}

export function ScoringSheetView({
  selectedTahap,
  currentCategory,
  filteredAduanMatches,
  filteredSlots,
  namaWasit,
}: ScoringSheetViewProps) {
  const rambahanCount =
    selectedTahap === "kualifikasi"
      ? currentCategory?.rambahanKualifikasi || 3
      : selectedTahap === "eliminasi"
      ? currentCategory?.rambahanEliminasi || 2
      : currentCategory?.rambahanAduan || 2;

  const arrowCount =
    selectedTahap === "kualifikasi"
      ? currentCategory?.arrowKualifikasi || 6
      : selectedTahap === "eliminasi"
      ? currentCategory?.arrowEliminasi || 6
      : currentCategory?.arrowAduan || 3;

  const renderCompactScoringSheet = (
    participant: any,
    match: AduanMatch,
    face: "A" | "B",
  ) => {
    const feeder = face === "A" ? match.feederA : match.feederB;
    const isTrueBye =
      !participant && feeder && String(feeder).toUpperCase() === "BYE";

    if (isTrueBye) {
      return (
        <div className="h-[47%] flex items-center justify-center text-gray-400 text-sm">
          BYE
        </div>
      );
    }

    const p = participant || {
      uniqueId: "-",
      name: feeder || "Menunggu...",
      kontingen: "-",
    };

    const qrPayload = participant
      ? `${p.uniqueId}*${p.name}*${currentCategory?.slug || "kat"}*aduan - ${match.round || ""}*${arrowCount}`
      : "UNDETERMINED";
    const qrEncrypted = participant ? encryptQRText(qrPayload) : "UNDETERMINED";
    const qrIdUrl = participant
      ? `https://quickchart.io/qr?text=${encodeURIComponent(p.uniqueId)}&size=200&margin=1`
      : `https://quickchart.io/qr?text=UNDETERMINED&size=200&margin=1`;
    const qrRunnerUrl = participant
      ? `https://quickchart.io/qr?text=${encodeURIComponent(qrEncrypted)}&size=200&margin=1`
      : `https://quickchart.io/qr?text=UNDETERMINED&size=200&margin=1`;

    return (
      <div className="p-3 print:p-2 sm:p-4 h-[47%] flex flex-col justify-between">
        {/* Header / Biodata Compact */}
        <div className="flex items-center gap-2 mb-2">
          {/* QR ID on the left */}
          {participant ? (
            <div className="flex flex-col items-center bg-gray-50 p-1 rounded border border-gray-300 shrink-0">
              <img
                src={qrIdUrl}
                alt="ID"
                className="w-20 h-20 print:w-20 print:h-20 object-contain"
              />
              <span className="text-[10px] font-mono font-bold mt-0.5">ID QR</span>
            </div>
          ) : (
            <div className="w-[88px] h-[106px] print:w-[88px] print:h-[106px] rounded border border-dashed border-gray-300 shrink-0 bg-transparent" />
          )}

          {/* Target Face & Posisi (Format Standar G-BT: 14-5A) */}
          <div className="h-[106px] px-2 flex-shrink-0 bg-red-600 text-white flex items-center justify-center font-black text-base print:text-sm rounded-lg shadow-sm border border-red-800 tracking-tight text-center min-w-[56px]">
            {match.gelombang || "-"}-{match.bantalan || "-"}{face}
          </div>

          {/* Biodata */}
          <div className="flex-1 bg-gray-50 p-2 rounded border border-gray-300 flex items-center justify-between text-xs self-stretch min-w-0">
            <div className="flex flex-col justify-center min-w-0 flex-1 pr-2">
              <div className="font-mono font-bold text-sm tracking-wide">
                {p.uniqueId}
              </div>
              <div
                className={`font-bold text-sm truncate ${!participant ? "text-red-500 italic" : "text-black"}`}
                title={p.name}>
                {p.name}
              </div>
            </div>
            <div className="text-right flex flex-col justify-center shrink-0">
              <div className="text-[10px] text-gray-500 font-bold">KONTINGEN</div>
              <div className="font-bold text-xs truncate max-w-[130px]">
                {p.kontingen || "-"}
              </div>
            </div>
          </div>

          {/* QR Runner */}
          {participant ? (
            <div className="flex flex-col items-center bg-red-50 p-1 rounded border border-red-300 shrink-0">
              <img
                src={qrRunnerUrl}
                alt="Runner"
                className="w-20 h-20 print:w-20 print:h-20 object-contain"
              />
              <span className="text-[10px] font-mono font-bold text-red-700 mt-0.5">
                RUNNER
              </span>
            </div>
          ) : (
            <div className="w-[88px] h-[106px] print:w-[88px] print:h-[106px] rounded border border-dashed border-gray-300 shrink-0 bg-transparent" />
          )}
        </div>

        {/* Score Table Compact */}
        <table className="w-full table-fixed text-center border-collapse border border-black text-[10px] print:text-[10px]">
          <thead>
            <tr className="bg-gray-200">
              <th className="border border-black p-0.5 w-8" rowSpan={2}>
                Rmb.
              </th>
              <th className="border border-black p-0.5" colSpan={arrowCount}>
                Anak Panah (1-{arrowCount})
              </th>
              <th className="border border-black p-0.5 w-8" rowSpan={2}>
                Jml 5
              </th>
              <th className="border border-black p-0.5 w-8" rowSpan={2}>
                Jml 6
              </th>
              <th
                className="border border-black p-0.5 w-8 text-red-600 font-bold"
                rowSpan={2}>
                +
              </th>
              <th className="border border-black p-0.5 w-10" rowSpan={2}>
                Total
              </th>
              <th className="border border-black p-0.5 w-12" rowSpan={2}>
                Kumulatif
              </th>
            </tr>
            <tr className="bg-gray-100">
              {Array.from({ length: arrowCount }, (_, i) => (
                <th key={i + 1} className="border border-black font-mono text-[9px]">
                  {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rambahanCount }, (_, r) => (
              <tr key={r + 1} className="h-6 print:h-5">
                <td className="border border-black font-bold font-mono bg-gray-50">
                  {r + 1}
                </td>
                {Array.from({ length: arrowCount }, (_, a) => (
                  <td key={a + 1} className="border border-black"></td>
                ))}
                <td className="border border-black"></td>
                <td className="border border-black"></td>
                <td className="border border-black bg-red-50/40"></td>
                <td className="border border-black font-mono font-bold bg-gray-50"></td>
                <td className="border border-black font-mono font-bold bg-gray-100"></td>
              </tr>
            ))}
            {/* Shoot Off Row */}
            <tr className="h-6 print:h-5 bg-yellow-50">
              <td className="border border-black font-bold text-[9px]">S.O.</td>
              {Array.from({ length: arrowCount }, (_, a) => (
                <td
                  key={a + 1}
                  className="border border-black text-[9px] text-gray-400"></td>
              ))}
              <td className="border border-black bg-gray-200" colSpan={2}>
                Jarak Pusat
              </td>
              <td className="border border-black text-red-600 bg-red-50/40"></td>
              <td className="border border-black bg-gray-200" colSpan={2}>
                Menang: Y / N
              </td>
            </tr>
            <tr className="h-7 print:h-6 bg-gray-200 font-bold">
              <td className="border border-black" colSpan={arrowCount + 1}>
                TOTAL SKOR AKHIR
              </td>
              <td className="border border-black"></td>
              <td className="border border-black"></td>
              <td className="border border-black text-red-600"></td>
              <td className="border border-black font-mono text-xs"></td>
              <td className="border border-black font-mono text-xs bg-gray-300"></td>
            </tr>
          </tbody>
        </table>

        {/* Tanda Tangan Compact */}
        <div className="flex justify-between items-end text-[10px] mt-1 print:mt-1 pt-1 border-t border-gray-300">
          <div className="w-1/3 text-center">
            <p className="font-semibold text-gray-700 mb-6">Pemanah</p>
            <p className="text-gray-900 font-bold border-b border-black inline-block min-w-[100px]">
              {p.name}
            </p>
          </div>
          <div className="w-1/3 text-center">
            <p className="font-semibold text-gray-700 mb-6">Wasit / Pencatat</p>
            <p className="text-gray-900 font-bold border-b border-black inline-block min-w-[100px]">
              {namaWasit.trim() || "\u00A0"}
            </p>
          </div>
        </div>
      </div>
    );
  };

  if (selectedTahap === "aduan" && !currentCategory?.isOfficial) {
    return (
      <div className="space-y-8">
        {filteredAduanMatches.map((match, matchIdx) => {
          const pA = match.participantA;
          const pB = match.participantB;

          const isTrueByeA =
            !pA && match.feederA && String(match.feederA).toUpperCase() === "BYE";
          const isTrueByeB =
            !pB && match.feederB && String(match.feederB).toUpperCase() === "BYE";
          if (isTrueByeA && isTrueByeB) return null;

          return (
            <div
              key={match.matchId || matchIdx}
              className="bg-white text-black max-w-3xl mx-auto font-sans border border-slate-300 print:border-none print:m-0 print:p-0 mb-8 print-page h-[1050px] flex flex-col justify-between overflow-hidden">
              {/* Match Header (shared) */}
              <div className="text-center border-b-2 border-black py-1.5 print:py-1 bg-gray-100 print:bg-gray-100 shrink-0">
                <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                  INDONESIA HORSEBOW COMPETITION 2026 • SCORING SHEET ADUAN
                </div>
                <div className="text-sm font-black mt-0.5">
                  {match.round} — Match #{match.matchNumber}
                </div>
                <div className="text-[11px] font-semibold mt-0.5">
                  Kategori: {currentCategory?.name} • Gelombang {match.gelombang || "-"}{" "}
                  • Bantalan {match.bantalan || "-"}
                </div>
              </div>

              {/* TOP HALF: Target A Scoring Sheet */}
              {renderCompactScoringSheet(pA, match, "A")}

              {/* Separator */}
              <div className="border-t-2 border-dashed border-gray-400 my-0 print:my-0 shrink-0" />

              {/* BOTTOM HALF: Target B Scoring Sheet */}
              {renderCompactScoringSheet(pB, match, "B")}
            </div>
          );
        })}
      </div>
    );
  }

  if (!currentCategory?.isOfficial) {
    return (
      <div className="space-y-8">
        {filteredSlots.map((slot, idx) => {
          const qrPayload = `${slot.uniqueId}*${slot.name}*${currentCategory?.slug || "kat"}*${selectedTahap}*${arrowCount}`;
          const qrEncrypted = encryptQRText(qrPayload);
          const qrIdUrl = `https://quickchart.io/qr?text=${encodeURIComponent(slot.uniqueId || "")}&size=300&margin=1`;
          const qrRunnerUrl = `https://quickchart.io/qr?text=${encodeURIComponent(qrEncrypted)}&size=300&margin=1`;

          return (
            <div
              key={slot.pCatId || idx}
              className="bg-white text-black p-6 sm:p-8 rounded-xl print:rounded-none shadow-xl print:shadow-none print:m-0 print:p-2 sm:print:p-3 print-page max-w-3xl mx-auto font-sans border border-slate-300 print:border-none">
              {/* Header Scoring Sheet dengan Dual QR */}
              <div className="border-b-2 border-black pb-2.5 print:pb-1.5 mb-3 print:mb-2 flex items-center justify-between gap-3 sm:gap-4">
                {/* QR Kiri: ID Peserta */}
                <div className="flex flex-col items-center bg-gray-50 p-1.5 rounded-lg border-2 border-dashed border-gray-400">
                  <img
                    src={qrIdUrl}
                    alt={`ID ${slot.uniqueId}`}
                    className="w-28 h-28 sm:w-32 sm:h-32 print:w-28 print:h-28 object-contain"
                  />
                  <span className="text-[10px] font-mono font-black text-gray-800 uppercase tracking-wider mt-1 bg-gray-200 px-2 py-0.5 rounded border border-gray-300">
                    ID: {slot.uniqueId}
                  </span>
                </div>

                {/* Judul Tengah */}
                <div className="text-center flex-1 px-2">
                  <h3 className="text-[11px] sm:text-xs font-bold text-gray-600 uppercase tracking-widest">
                    INDONESIA HORSEBOW COMPETITION 2026
                  </h3>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight uppercase mt-0.5">
                    SCORING SHEET {selectedTahap.toUpperCase()}
                  </h2>
                  <p className="text-xs font-semibold text-gray-800 uppercase tracking-wide mt-0.5">
                    Kategori: {currentCategory?.name || "-"}
                  </p>
                </div>

                {/* QR Kanan: Enkripsi Sandi Caesar SS26 Runner */}
                <div className="flex flex-col items-center bg-gray-50 p-1.5 rounded-lg border-2 border-dashed border-gray-400">
                  <img
                    src={qrRunnerUrl}
                    alt="Runner Score QR"
                    className="w-28 h-28 sm:w-32 sm:h-32 print:w-28 print:h-28 object-contain"
                  />
                  <span className="text-[10px] font-mono font-black text-red-700 uppercase tracking-wider mt-1 bg-red-100 px-2 py-0.5 rounded border border-red-300">
                    SCAN RUNNER QR
                  </span>
                </div>
              </div>

              {/* Kotak Biodata Atlet + Nomor Bantalan Slot */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs mb-3 print:mb-2 bg-gray-50 p-2.5 print:p-2 rounded-lg border border-gray-300">
                <div>
                  <p className="text-gray-500 text-[10px]">ID PESERTA</p>
                  <p className="font-mono font-bold text-sm text-gray-900">
                    {slot.uniqueId}
                  </p>
                  <p className="text-gray-500 text-[10px] mt-1">NAMA LENGKAP</p>
                  <p className="font-bold text-sm text-gray-900">{slot.name}</p>
                </div>

                <div>
                  <p className="text-gray-500 text-[10px]">KATEGORI LOMBA</p>
                  <p className="font-semibold text-gray-900">
                    {currentCategory?.name || "-"}
                  </p>
                  <p className="text-gray-500 text-[10px] mt-1">KLUB / KONTINGEN</p>
                  <p className="font-semibold text-gray-900">{slot.kontingen || "-"}</p>
                </div>

                <div className="text-right flex flex-col justify-between">
                  <div>
                    <span className="text-gray-500 text-[10px] block">GELOMBANG</span>
                    <strong className="text-sm text-gray-900">
                      Gelombang {slot.gelombang}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[10px] block">
                      NOMOR BANTALAN (SLOT)
                    </span>
                    <strong className="font-mono font-black text-base text-red-700 bg-red-100 border border-red-300 px-2.5 py-0.5 rounded inline-block mt-0.5">
                      {slot.label}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Tabel Skor Resmi FESPATI Dinamis */}
              <table className="w-full text-center border-collapse border border-black text-xs mb-3 print:mb-2 print:text-[11px]">
                <thead>
                  <tr className="bg-gray-200">
                    <th className="border border-black p-1.5 print:p-1 w-12" rowSpan={2}>
                      Rmb.
                    </th>
                    <th
                      className="border border-black p-1.5 print:p-1"
                      colSpan={arrowCount}>
                      Anak Panah (Arrow 1 s/d {arrowCount})
                    </th>
                    <th className="border border-black p-1.5 print:p-1 w-10" rowSpan={2}>
                      Jml 5
                    </th>
                    <th className="border border-black p-1.5 print:p-1 w-10" rowSpan={2}>
                      Jml 6
                    </th>
                    <th
                      className="border border-black p-1.5 print:p-1 w-10 text-red-600 font-bold"
                      rowSpan={2}>
                      +
                    </th>
                    <th className="border border-black p-1.5 print:p-1 w-14" rowSpan={2}>
                      Total
                    </th>
                    <th className="border border-black p-1.5 print:p-1 w-16" rowSpan={2}>
                      Kumulatif
                    </th>
                  </tr>
                  <tr className="bg-gray-100">
                    {Array.from({ length: arrowCount }, (_, i) => (
                      <th
                        key={i + 1}
                        className="border border-black py-1 font-mono text-[11px]">
                        {i + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: rambahanCount }, (_, r) => (
                    <tr key={r + 1} className="h-8 print:h-7.5">
                      <td className="border border-black font-bold font-mono bg-gray-50">
                        {r + 1}
                      </td>
                      {Array.from({ length: arrowCount }, (_, a) => (
                        <td key={a + 1} className="border border-black"></td>
                      ))}
                      <td className="border border-black"></td>
                      <td className="border border-black"></td>
                      <td className="border border-black bg-red-50/40"></td>
                      <td className="border border-black font-mono font-bold bg-gray-50"></td>
                      <td className="border border-black font-mono font-bold bg-gray-100"></td>
                    </tr>
                  ))}
                  <tr className="h-9 print:h-8 bg-gray-200 font-bold">
                    <td className="border border-black" colSpan={arrowCount + 1}>
                      TOTAL SKOR AKHIR
                    </td>
                    <td className="border border-black"></td>
                    <td className="border border-black"></td>
                    <td className="border border-black text-red-600"></td>
                    <td className="border border-black font-mono text-sm"></td>
                    <td className="border border-black font-mono text-sm bg-gray-300"></td>
                  </tr>
                </tbody>
              </table>

              {/* Tanda Tangan */}
              <div className="grid grid-cols-2 gap-6 sm:gap-8 text-center text-xs mt-4 print:mt-2.5 pt-3 print:pt-1.5 border-t border-gray-300">
                <div>
                  <p className="font-semibold text-gray-700">Pemanah</p>
                  <div className="h-10 print:h-8 mt-1"></div>
                  <p className="text-gray-900 font-bold">( {slot.name} )</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-700">Wasit / Pencatat</p>
                  <div className="h-10 print:h-8 mt-1"></div>
                  <p className="text-gray-900 font-bold">
                    ( {namaWasit.trim() || "...................................."} )
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Official non-tanding
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center max-w-xl mx-auto space-y-3">
      <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto text-xl">
        🎫
      </div>
      <h3 className="text-lg font-bold text-white">
        Kategori Official / Pendamping
      </h3>
      <p className="text-xs text-slate-400 leading-relaxed">
        Official/Pendamping tidak bertanding dan tidak memiliki jadwal G-BT
        ataupun Scoring Sheet. Silakan ganti jenis dokumen ke{" "}
        <strong className="text-white">E-Tiket</strong> untuk mencetak ID
        Card/Official Pass.
      </p>
    </div>
  );
}
