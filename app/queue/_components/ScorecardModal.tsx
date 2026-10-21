"use client";

import React from "react";
import {
  Edit3,
  X,
  Target,
  ExternalLink,
  RotateCcw,
  RefreshCw,
  Save,
  UserCheck,
} from "lucide-react";
import {
  getKeypadButtons,
  getTieBreakerColumns,
  calculateLocalScoresDynamic,
  normalizeTargetFace,
} from "@/lib/targetFace";
import { ScorecardModalState } from "./types";

interface ScorecardModalProps {
  selectedScorecard: ScorecardModalState | null;
  onClose: () => void;
  isEditingScorecard: boolean;
  setIsEditingScorecard: (val: boolean) => void;
  editArrowValues: string[];
  setEditArrowValues: (vals: string[]) => void;
  activeArrowIndex: number;
  setActiveArrowIndex: (val: number | ((prev: number) => number)) => void;
  modifiedRambahans: Record<number, string[]>;
  setModifiedRambahans: (val: Record<number, string[]>) => void;
  isSavingScore: boolean;
  handleSaveScoreValidation: () => Promise<void>;
  modalCumulativeScore: number;
  getModalRambahanDisplay: (rNum: number) => {
    total: number | string;
    hasScores: boolean;
    isModified: boolean;
    scores: string[];
  };
  switchModalRambahan: (rNum: number) => void;
  handleKeypadEdit: (val: string) => void;
}

export function ScorecardModal({
  selectedScorecard,
  onClose,
  isEditingScorecard,
  setIsEditingScorecard,
  editArrowValues,
  setEditArrowValues,
  activeArrowIndex,
  setActiveArrowIndex,
  modifiedRambahans,
  setModifiedRambahans,
  isSavingScore,
  handleSaveScoreValidation,
  modalCumulativeScore,
  getModalRambahanDisplay,
  switchModalRambahan,
  handleKeypadEdit,
}: ScorecardModalProps) {
  if (!selectedScorecard) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full overflow-hidden flex flex-col max-h-[92vh] transition-all duration-300 ${
          isEditingScorecard ? "max-w-4xl" : "max-w-2xl"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-red-950/60 to-slate-950">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-red-400 tracking-wider uppercase font-semibold">
                Scorecard Rambahan {selectedScorecard.rambahanNomor}
              </span>
              {isEditingScorecard && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold animate-pulse">
                  Mode Validasi Aktif
                </span>
              )}
            </div>
            <h3 className="font-bold text-white text-base leading-tight mt-0.5">
              {selectedScorecard.pesertaName}
            </h3>
            <span className="text-xs font-mono text-slate-400">
              ID:{" "}
              {selectedScorecard.displayId ||
                selectedScorecard.uniqueId ||
                selectedScorecard.participantId ||
                "-"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isEditingScorecard ? (
              <button
                type="button"
                onClick={() => {
                  const arrowCount = selectedScorecard.arrowCount || 6;
                  const arrows = (selectedScorecard.arrows || []).map((a: any) =>
                    String(a ?? "").trim()
                  );
                  while (arrows.length < arrowCount) arrows.push("");
                  setEditArrowValues(arrows);
                  setActiveArrowIndex(0);
                  setIsEditingScorecard(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Koreksi / Validasi</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingScorecard(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Mode Tinjau</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto">
          {/* Matriks Scorecard (Pilihan Seluruh Rambahan - Sinkron Multi-Rambahan) */}
          <div className="mb-5 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800 shadow-inner">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Matriks Scorecard ({selectedScorecard.numRambahans || 6} Rambahan)
                </span>
                {Object.keys(modifiedRambahans).length > 0 && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                    <Edit3 className="w-3 h-3" />
                    <span>{Object.keys(modifiedRambahans).length} Rambahan Diedit</span>
                  </span>
                )}
              </div>
              <div className="text-right flex items-center gap-1.5">
                <span className="text-xs text-slate-400">Total Kumulatif:</span>
                <span className="text-lg font-black font-mono text-amber-400">
                  {modalCumulativeScore}
                </span>
                <span className="text-xs text-slate-400">pts</span>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
              {Array.from({ length: selectedScorecard.numRambahans || 6 }, (_, i) => i + 1).map(
                (rNum) => {
                  const rData = getModalRambahanDisplay(rNum);
                  const isActive = selectedScorecard.rambahanNomor === rNum;
                  const isModified = Boolean(modifiedRambahans[rNum]);

                  return (
                    <button
                      key={rNum}
                      type="button"
                      onClick={() => switchModalRambahan(rNum)}
                      className={`p-2 rounded-lg border text-left transition-all relative flex flex-col justify-between min-h-[58px] cursor-pointer ${
                        isActive
                          ? "border-amber-500 bg-amber-950/80 ring-2 ring-amber-500 shadow-md text-white scale-[1.02]"
                          : isModified
                          ? "border-emerald-600 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-100"
                          : rData.hasScores
                          ? "border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200"
                          : "border-slate-800 bg-slate-950 hover:bg-slate-900/60 text-slate-500"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold flex items-center gap-1">
                          R{rNum}
                        </span>
                        {isActive ? (
                          <span className="text-[9px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.2 rounded">
                            Aktif
                          </span>
                        ) : isModified ? (
                          <span className="text-[9px] text-emerald-400 font-bold">
                            ✏️ Edit
                          </span>
                        ) : rData.hasScores ? (
                          <span className="text-[9px] text-emerald-400/90 font-bold">
                            ✓
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-600">-</span>
                        )}
                      </div>
                      <div className="mt-1 flex items-baseline justify-between w-full">
                        <span className="text-sm font-black font-mono">
                          {rData.hasScores ? rData.total : "-"}
                        </span>
                        {rData.hasScores && rData.scores.length > 0 && (
                          <span className="text-[9px] text-slate-400 font-mono truncate max-w-[65px]">
                            {rData.scores.join(" ")}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {isEditingScorecard ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Kolom Kiri: Foto Fisik Scorecard sebagai Referensi */}
              <div className="md:col-span-5 space-y-2">
                <span className="text-xs font-bold text-slate-300 block">
                  Foto Lembar Skor (Referensi):
                </span>
                {selectedScorecard.photoUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group flex flex-col items-center">
                    <img
                      src={selectedScorecard.photoUrl}
                      alt="Foto Scorecard"
                      className="w-full max-h-[380px] object-contain rounded-lg"
                    />
                    <a
                      href={selectedScorecard.photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-medium flex items-center gap-1 border border-slate-700"
                    >
                      <span>Buka Foto Penuh</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-500">
                    Foto fisik lembar skor tidak ditemukan di antrean runner.
                  </div>
                )}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>Runner:</span>
                    <span className="font-semibold text-slate-200">
                      {selectedScorecard.runnerName || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Entri Sebelumnya:</span>
                    <span className="font-semibold text-emerald-400">
                      {selectedScorecard.dataEntryName || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Kolom Kanan: Keypad FESPATI & Kotak Arrow Interaktif */}
              <div className="md:col-span-7 space-y-4">
                {/* Kotak-kotak Arrow Interaktif */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-300">
                      Kotak Nilai Panah (Pilih kotak untuk mengedit):
                    </span>
                    <button
                      type="button"
                      onClick={() => handleKeypadEdit("CLR")}
                      className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 font-medium transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Semua</span>
                    </button>
                  </div>
                  <div
                    className={`grid gap-2 ${
                      editArrowValues.length === 9
                        ? "grid-cols-3 sm:grid-cols-9"
                        : editArrowValues.length === 8
                        ? "grid-cols-4 sm:grid-cols-8"
                        : editArrowValues.length === 5
                        ? "grid-cols-5"
                        : editArrowValues.length === 4
                        ? "grid-cols-4"
                        : editArrowValues.length === 3
                        ? "grid-cols-3"
                        : editArrowValues.length === 10
                        ? "grid-cols-5 sm:grid-cols-10"
                        : "grid-cols-6"
                    }`}
                  >
                    {editArrowValues.map((arrVal, aIdx) => {
                      const str = String(arrVal || "").trim();
                      const isActive = activeArrowIndex === aIdx;
                      const isPlus = str === "+" || str.toUpperCase() === "X";
                      const is6 = str === "6";
                      const is5 = str === "5";
                      const isMiss = str.toUpperCase() === "M";

                      return (
                        <button
                          key={aIdx}
                          type="button"
                          onClick={() => setActiveArrowIndex(aIdx)}
                          className={`h-14 rounded-xl flex flex-col items-center justify-center font-mono font-bold text-base transition-all cursor-pointer ${
                            isActive
                              ? "ring-2 ring-amber-400 bg-amber-500/20 border-2 border-amber-400 scale-105 shadow-lg shadow-amber-500/10 text-white"
                              : isPlus
                              ? "bg-red-500/20 border border-red-500/40 text-red-400"
                              : is6
                              ? "bg-blue-500/20 border border-blue-500/40 text-blue-400"
                              : is5
                              ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400"
                              : isMiss
                              ? "bg-slate-900 border border-slate-700 text-slate-500"
                              : "bg-slate-950 border border-slate-800 text-slate-400 hover:border-slate-700"
                          }`}
                        >
                          <span className="text-[9px] font-sans text-slate-500 -mt-1 font-normal">
                            A{aIdx + 1}
                          </span>
                          <span className="text-lg leading-tight">{str || "·"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Summary Kalkulasi Skor */}
                {(() => {
                  const tf = normalizeTargetFace(selectedScorecard.targetFaceType);
                  const calc = calculateLocalScoresDynamic(editArrowValues, tf);
                  const cols = getTieBreakerColumns(tf);
                  return (
                    <div
                      className={`grid grid-cols-${cols.length} gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-center font-mono`}
                    >
                      {cols.map((col) => (
                        <div key={col.key}>
                          <span
                            className={`text-[10px] uppercase font-sans font-bold block ${col.colorClass}`}
                          >
                            {col.label}
                          </span>
                          <span className={`text-xl font-bold ${col.colorClass}`}>
                            {(calc as any)[col.key] ?? 0}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Keypad On-screen Dinamis Berdasarkan Target Face */}
                <div className="space-y-2 pt-1">
                  {(() => {
                    const tf = normalizeTargetFace(selectedScorecard.targetFaceType);
                    const buttons = getKeypadButtons(tf);
                    const gridClass =
                      tf === "MEGA_MENDUNG"
                        ? "grid-cols-4"
                        : tf === "PUTA" || tf === "RING_PUTA"
                        ? "grid-cols-2"
                        : "grid-cols-3";
                    return (
                      <div className={`grid ${gridClass} gap-2`}>
                        {buttons.map((btn) => (
                          <button
                            key={btn.value}
                            type="button"
                            onClick={() => handleKeypadEdit(btn.value)}
                            className={`h-12 rounded-xl flex items-center justify-center shadow transition-colors active:scale-95 cursor-pointer ${btn.className}`}
                            title={btn.title}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Tombol Navigasi Panah Sebelumnya / Selanjutnya */}
                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveArrowIndex((idx) => Math.max(0, idx - 1))}
                      disabled={activeArrowIndex === 0}
                      className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors cursor-pointer"
                    >
                      ◀ Panah Sebelumnya
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveArrowIndex((idx) =>
                          Math.min(editArrowValues.length - 1, idx + 1)
                        )
                      }
                      disabled={activeArrowIndex === editArrowValues.length - 1}
                      className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors cursor-pointer"
                    >
                      Panah Berikutnya ▶
                    </button>
                  </div>

                  <p className="text-[10px] text-slate-500 text-center italic pt-1">
                    Tip: Anda juga dapat menggunakan keyboard fisik (angka 1-6, +, x, m, Backspace, panah kiri/kanan).
                  </p>
                </div>

                {/* Tombol Aksi Simpan & Batal */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditingScorecard(false)}
                    disabled={isSavingScore}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveScoreValidation}
                    disabled={isSavingScore}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50 active:scale-95 cursor-pointer"
                  >
                    {isSavingScore ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>
                          {Object.keys(modifiedRambahans).length > 1
                            ? `Simpan Validasi (${Object.keys(modifiedRambahans).length} Rambahan)`
                            : "Simpan Validasi Skor"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Info Runner & Data Entry Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                    Petugas Runner
                  </span>
                  <p className="font-semibold text-slate-200 mt-0.5">
                    {selectedScorecard.runnerName || "—"}
                  </p>
                  {selectedScorecard.timestamp && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      Waktu: {selectedScorecard.timestamp}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                    Petugas Data-Entry
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5 text-emerald-400 font-semibold">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{selectedScorecard.dataEntryName || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Rincian Poin Arrow */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-300">
                    Nilai Anak Panah Rambahan #{selectedScorecard.rambahanNomor}:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const maxA = selectedScorecard.arrowCount || 6;
                      const curRNum = selectedScorecard.rambahanNomor || 1;
                      const currentSrc =
                        modifiedRambahans[curRNum] || selectedScorecard.arrows || [];
                      const arrows = currentSrc.map((a: any) => String(a ?? "").trim());
                      while (arrows.length < maxA) arrows.push("");
                      setEditArrowValues(arrows.slice(0, maxA));
                      setActiveArrowIndex(0);
                      setIsEditingScorecard(true);
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Koreksi Nilai Ini</span>
                  </button>
                </div>
                <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(() => {
                      const curRNum = selectedScorecard.rambahanNomor || 1;
                      const currentArrows =
                        modifiedRambahans[curRNum] || selectedScorecard.arrows || [];
                      return currentArrows.map((arr: any, aIdx: number) => {
                        const str =
                          arr !== undefined && arr !== null && arr !== ""
                            ? String(arr).trim()
                            : "-";
                        const isPlus = str === "+" || str.toUpperCase() === "X";
                        const is6 = str === "6";
                        const is5 = str === "5";
                        return (
                          <div
                            key={aIdx}
                            className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center font-mono font-bold text-xs ${
                              isPlus
                                ? "bg-red-500/20 border border-red-500/40 text-red-400 text-sm"
                                : is6
                                ? "bg-blue-500/20 border border-blue-500/40 text-blue-400"
                                : is5
                                ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400"
                                : "bg-slate-900 border border-slate-800 text-slate-300"
                            }`}
                          >
                            <span className="text-[8px] text-slate-500 font-sans -mb-0.5">
                              A{aIdx + 1}
                            </span>
                            <span>{str}</span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  <div className="text-right pl-3 border-l border-slate-800">
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">
                      Total
                    </span>
                    <span className="text-xl font-bold font-mono text-white">
                      {(() => {
                        const curRNum = selectedScorecard.rambahanNomor || 1;
                        return getModalRambahanDisplay(curRNum).total;
                      })()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Foto Fisik Scorecard jika ada */}
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2">
                  Foto Fisik Lembar Scorecard:
                </span>
                {selectedScorecard.photoUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group">
                    <img
                      src={selectedScorecard.photoUrl}
                      alt="Foto Scorecard"
                      className="w-full max-h-[340px] object-contain rounded-lg"
                    />
                    <a
                      href={selectedScorecard.photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 shadow border border-slate-700"
                    >
                      <span>Buka Foto Penuh</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-500">
                    Foto fisik lembar skor belum diunggah atau tidak ditemukan di antrean runner.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
