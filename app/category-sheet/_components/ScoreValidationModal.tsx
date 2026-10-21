"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import {
  Target,
  X,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  RefreshCw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import {
  getKeypadButtons,
  isKeyAllowed,
  getTieBreakerColumns,
  calculateLocalScoresDynamic,
  normalizeTargetFace,
  TargetFaceType,
} from "@/lib/targetFace";
import { ValidationModalState, getPhotoUrl } from "./types";

interface Props {
  modalData: ValidationModalState;
  activeCategory: any;
  selectedCatId: string;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function ScoreValidationModal({
  modalData,
  activeCategory,
  selectedCatId,
  onClose,
  onSuccess,
}: Props) {
  const [activeRNum, setActiveRNum] = useState(modalData.activeRNum);
  const [photoUrl, setPhotoUrl] = useState(modalData.photoUrl);
  const [editArrowValues, setEditArrowValues] = useState<string[]>([]);
  const [activeArrowIndex, setActiveArrowIndex] = useState(0);
  const [modifiedRambahans, setModifiedRambahans] = useState<Record<number, string[]>>({});
  const [isSavingScore, setIsSavingScore] = useState(false);

  // Initialize active rambahan arrows
  useEffect(() => {
    const targetRb = modalData.allRambahans.find((rb: any) => Number(rb.nomor) === activeRNum);
    const arrows = (targetRb?.arrows || []).map((a: any) => String(a ?? "").trim());
    while (arrows.length < modalData.arrowCount) arrows.push("");
    setEditArrowValues(arrows.slice(0, modalData.arrowCount));
    setActiveArrowIndex(0);
  }, [modalData, activeRNum]);

  // Helper kalkulasi skor lokal
  const calculateLocalScores = (arrows: string[]) => {
    const tf = normalizeTargetFace(activeCategory?.targetFaceType);
    return calculateLocalScoresDynamic(arrows, tf);
  };

  // Helper display nilai & status rambahan modal
  const getModalRambahanDisplay = (rNum: number) => {
    const modified = modifiedRambahans[rNum];
    if (modified) {
      const calc = calculateLocalScores(modified);
      return {
        arrows: modified,
        total: calc.total,
        isModified: true,
        hasOriginal: true,
      };
    }

    const orig = modalData.allRambahans.find((rb: any) => Number(rb.nomor) === rNum);
    if (orig) {
      return {
        arrows: orig.arrows || [],
        total: orig.totalRambahan ?? calculateLocalScores(orig.arrows || []).total,
        isModified: false,
        hasOriginal: true,
      };
    }

    return {
      arrows: [],
      total: "-",
      isModified: false,
      hasOriginal: false,
    };
  };

  // Hitung Total Kumulatif Modal
  const modalCumulativeScore = useMemo(() => {
    let sum = 0;
    for (let r = 1; r <= modalData.numRambahans; r++) {
      const disp = getModalRambahanDisplay(r);
      if (typeof disp.total === "number") {
        sum += disp.total;
      }
    }
    return sum;
  }, [modalData, modifiedRambahans, editArrowValues]);

  // Beralih Rambahan dalam Modal
  const switchModalRambahan = (targetRNum: number) => {
    if (activeRNum === targetRNum) return;

    const currentArrows = [...editArrowValues];
    const hasValues = currentArrows.some((v) => v.trim() !== "" && v.trim() !== "-");
    const updatedModified = { ...modifiedRambahans };
    if (hasValues) {
      updatedModified[activeRNum] = currentArrows;
      setModifiedRambahans(updatedModified);
    }

    const maxA = modalData.arrowCount;
    let nextArrows: string[] = [];
    if (updatedModified[targetRNum]) {
      nextArrows = [...updatedModified[targetRNum]];
    } else {
      const targetRb = modalData.allRambahans.find((rb: any) => Number(rb.nomor) === targetRNum);
      if (targetRb?.arrows && targetRb.arrows.length > 0) {
        nextArrows = targetRb.arrows.map((a: any) => String(a ?? "").trim());
      }
    }
    while (nextArrows.length < maxA) nextArrows.push("");
    nextArrows = nextArrows.slice(0, maxA);

    const targetRbObj = modalData.allRambahans.find((rb: any) => Number(rb.nomor) === targetRNum);
    const photo = targetRbObj?.photoUrl || modalData.participant.photoUrl || undefined;

    setActiveRNum(targetRNum);
    setPhotoUrl(photo ? getPhotoUrl(photo) : undefined);
    setEditArrowValues(nextArrows);
    setActiveArrowIndex(0);
  };

  // Handler Keypad
  const handleKeypadEdit = (val: string) => {
    setEditArrowValues((prev) => {
      const next = [...prev];
      if (val === "DEL") {
        next[activeArrowIndex] = "";
      } else if (val === "CLR") {
        const cleared = new Array(next.length).fill("");
        setModifiedRambahans((m) => ({ ...m, [activeRNum]: cleared }));
        return cleared;
      } else {
        next[activeArrowIndex] = val;
        if (activeArrowIndex < next.length - 1) {
          setActiveArrowIndex((idx) => idx + 1);
        }
      }
      setModifiedRambahans((m) => ({ ...m, [activeRNum]: next }));
      return next;
    });
  };

  // Keyboard Listener saat Modal Aktif
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;

      const key = e.key;
      const tf = normalizeTargetFace(activeCategory?.targetFaceType);
      if (key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (!isKeyAllowed(key, tf)) return;

      if (key === "+" || key.toLowerCase() === "x") {
        e.preventDefault();
        handleKeypadEdit("+");
      } else if (key.toLowerCase() === "m" || key === "0") {
        e.preventDefault();
        handleKeypadEdit("M");
      } else if (key === "Backspace" || key === "Delete") {
        e.preventDefault();
        handleKeypadEdit("DEL");
      } else if (key === "ArrowLeft") {
        e.preventDefault();
        setActiveArrowIndex((idx) => Math.max(0, idx - 1));
      } else if (key === "ArrowRight") {
        e.preventDefault();
        setActiveArrowIndex((idx) => Math.min(editArrowValues.length - 1, idx + 1));
      } else {
        e.preventDefault();
        handleKeypadEdit(key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeArrowIndex, editArrowValues.length, activeCategory?.targetFaceType]);

  // Simpan Validasi Skor Batch Multi-Rambahan
  const handleSaveScoreValidation = async () => {
    const updatedModified = { ...modifiedRambahans };
    const activeArrows = editArrowValues.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
    if (activeArrows.length > 0) {
      updatedModified[activeRNum] = [...editArrowValues];
    }

    const rambahansPayload: { rambahan: number; scores: string[] }[] = [];
    for (const [rNumStr, arr] of Object.entries(updatedModified)) {
      const rNum = parseInt(rNumStr, 10);
      const cleanScores = arr.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
      if (cleanScores.length > 0) {
        rambahansPayload.push({
          rambahan: rNum,
          scores: cleanScores,
        });
      }
    }

    if (rambahansPayload.length === 0 && activeArrows.length > 0) {
      rambahansPayload.push({
        rambahan: activeRNum,
        scores: activeArrows,
      });
    }

    if (rambahansPayload.length === 0) {
      toast.error("Skor anak panah tidak boleh kosong");
      return;
    }

    setIsSavingScore(true);
    const toastId = toast.loading(
      rambahansPayload.length > 1
        ? `Menyimpan validasi skor ${rambahansPayload.length} rambahan...`
        : `Menyimpan validasi skor Rambahan #${activeRNum}...`
    );
    try {
      const catSlug = activeCategory?.slug || selectedCatId;
      const idToSubmit =
        modalData.participant.uniqueId &&
        !modalData.participant.uniqueId.startsWith("Bantalan ") &&
        modalData.participant.uniqueId !== "-"
          ? modalData.participant.uniqueId
          : modalData.participant.participantId;

      const res = await fetchApi("/scores/input", {
        method: "POST",
        body: JSON.stringify({
          eventId: activeCategory?.eventId,
          eventSlug: activeCategory?.eventSlug,
          idPeserta: idToSubmit,
          kategori: catSlug,
          tahapan: modalData.stage,
          rambahans: rambahansPayload,
          dataEntryName: "Admin (Sheet Validator)",
          photoUrl,
        }),
      });

      if (res.success) {
        toast.success(
          rambahansPayload.length > 1
            ? `Berhasil memvalidasi skor ${rambahansPayload.length} rambahan (${modalData.participant.name})`
            : `Berhasil memvalidasi skor Rambahan #${activeRNum} (${modalData.participant.name})`,
          { id: toastId }
        );
        onClose();
        await onSuccess();
      } else {
        toast.error(res.message || "Gagal menyimpan validasi skor", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server untuk menyimpan skor", { id: toastId });
    } finally {
      setIsSavingScore(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-gradient-to-r from-amber-950/60 to-slate-950">
          <div className="flex items-center gap-2.5">
            <Target className="w-5 h-5 text-amber-500" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-amber-400 tracking-wider uppercase font-bold">
                  Validasi Skor {modalData.stage} #{activeRNum}
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-mono">
                  {activeCategory?.name}
                </span>
              </div>
              <h3 className="font-bold text-white text-base leading-tight">
                {modalData.participant.name}
                <span className="text-xs font-normal text-slate-400 ml-2 font-mono">
                  (ID: {modalData.participant.uniqueId})
                </span>
                {modalData.participant.gbt && modalData.participant.gbt !== "-" && (
                  <span className="text-xs font-bold text-red-400 ml-2 font-mono bg-red-950/60 border border-red-800/60 px-1.5 py-0.5 rounded">
                    G-BT: {modalData.participant.gbt}
                  </span>
                )}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Sub-Header: Matriks Scorecard Interaktif */}
        <div className="bg-slate-950/90 border-b border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">Pilih Rambahan:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[...Array(modalData.numRambahans)].map((_, idx) => {
                const rNum = idx + 1;
                const isActive = activeRNum === rNum;
                const disp = getModalRambahanDisplay(rNum);

                return (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => switchModalRambahan(rNum)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? "bg-amber-500 text-slate-950 shadow-md font-bold scale-105"
                        : disp.isModified
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        : disp.hasOriginal
                        ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                        : "bg-slate-900/60 text-slate-500 hover:text-slate-300 border border-slate-800"
                    }`}
                  >
                    <span>R{rNum}</span>
                    {disp.isModified ? (
                      <span
                        className={`text-[10px] px-1 py-0.2 rounded font-mono font-bold ${
                          isActive ? "bg-slate-950 text-amber-400" : "bg-amber-500/30 text-amber-300"
                        }`}
                      >
                        {disp.total}*
                      </span>
                    ) : disp.hasOriginal ? (
                      <span
                        className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                          isActive ? "bg-slate-950 text-slate-200" : "bg-slate-900 text-slate-400"
                        }`}
                      >
                        {disp.total}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Total Kumulatif Modal */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1 rounded-lg">
            <span className="text-[11px] uppercase font-bold text-slate-400">Total Kumulatif:</span>
            <span className="text-base font-bold font-mono text-amber-400">
              {modalCumulativeScore} <span className="text-[10px] text-slate-400 font-normal">pts</span>
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Kolom Kiri: Foto Lembar Fisik Scorecard jika ada */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">Foto Lembar Scorecard:</span>
                {photoUrl && (
                  <a
                    href={photoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium"
                  >
                    <span>Buka Tab Baru</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {photoUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group flex flex-col items-center">
                  <img
                    src={photoUrl}
                    alt="Foto Scorecard"
                    className="w-full max-h-[380px] object-contain rounded-lg"
                  />
                  <a
                    href={photoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-medium flex items-center gap-1 border border-slate-700"
                  >
                    <span>Buka Foto Penuh</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ) : (
                <div className="p-6 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <AlertCircle className="w-8 h-8 text-amber-500/70 mx-auto" />
                  <p className="text-xs text-slate-300 font-semibold">
                    Foto fisik lembar skor tidak ditemukan di sistem.
                  </p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Verifikasi nilai anak panah dapat dilakukan langsung dari lembar kertas fisik yang diserahkan wasit / runner.
                  </p>
                </div>
              )}

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1 font-sans">
                <div className="flex justify-between text-slate-400">
                  <span>Klub / Kontingen:</span>
                  <span className="font-semibold text-slate-200 truncate ml-2">
                    {modalData.participant.kontingen || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Asal Sekolah:</span>
                  <span className="font-semibold text-slate-200 truncate ml-2">
                    {modalData.participant.sekolah || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Target Face Kategori:</span>
                  <span className="font-bold text-amber-400 font-mono">
                    {normalizeTargetFace(activeCategory?.targetFaceType)}
                  </span>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Kotak Arrow & Keypad On-screen */}
            <div className="md:col-span-7 space-y-4">
              {/* Kotak-kotak Arrow Interaktif */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-300">
                    Kotak Nilai Panah Rambahan #{activeRNum}:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleKeypadEdit("CLR")}
                    className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 font-medium transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Semua</span>
                  </button>
                </div>

                <div
                  className={`grid gap-2 ${
                    editArrowValues.length === 6
                      ? "grid-cols-6"
                      : editArrowValues.length === 5
                      ? "grid-cols-5"
                      : editArrowValues.length === 4
                      ? "grid-cols-4"
                      : editArrowValues.length === 3
                      ? "grid-cols-3"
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
                        className={`h-14 rounded-xl flex flex-col items-center justify-center font-mono font-bold text-base transition-all ${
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
                const tf = normalizeTargetFace(activeCategory?.targetFaceType);
                const calc = calculateLocalScoresDynamic(editArrowValues, tf);
                const cols = getTieBreakerColumns(tf);
                return (
                  <div className={`grid grid-cols-${cols.length} gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-center font-mono`}>
                    {cols.map((col) => (
                      <div key={col.key}>
                        <span className={`text-[10px] uppercase font-sans font-bold block ${col.colorClass}`}>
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
                  const tf = normalizeTargetFace(activeCategory?.targetFaceType);
                  const buttons = getKeypadButtons(tf);
                  const gridClass = tf === "MEGA_MENDUNG" ? "grid-cols-4" : (tf === "PUTA" || tf === "RING_PUTA") ? "grid-cols-2" : "grid-cols-3";
                  return (
                    <div className={`grid ${gridClass} gap-2`}>
                      {buttons.map((btn) => (
                        <button
                          key={btn.value}
                          type="button"
                          onClick={() => handleKeypadEdit(btn.value)}
                          className={`h-12 rounded-xl flex items-center justify-center shadow transition-colors active:scale-95 ${btn.className}`}
                          title={btn.title}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <button
                  type="button"
                  onClick={() => setActiveArrowIndex((idx) => Math.max(0, idx - 1))}
                  disabled={activeArrowIndex === 0}
                  className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                >
                  ◀ Panah Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setActiveArrowIndex((idx) => Math.min(editArrowValues.length - 1, idx + 1))}
                  disabled={activeArrowIndex === editArrowValues.length - 1}
                  className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                >
                  Panah Berikutnya ▶
                </button>
              </div>

              <p className="text-[10px] text-slate-500 text-center italic pt-1">
                Tip: Anda juga dapat menggunakan keyboard fisik (angka, +, x, m, Backspace, panah kiri/kanan, ESC untuk keluar).
              </p>

              {/* Tombol Aksi Simpan & Batal */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSavingScore}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveScoreValidation}
                  disabled={isSavingScore}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50 active:scale-95"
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
                        Simpan Validasi Skor (R#{activeRNum}
                        {Object.keys(modifiedRambahans).length > 1 ? " & Batch" : ""})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
