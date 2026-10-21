"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Swords,
  X,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  RefreshCw,
  Save,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import {
  getKeypadButtons,
  isKeyAllowed,
  getTieBreakerColumns,
  calculateLocalScoresDynamic,
  normalizeTargetFace,
} from "@/lib/targetFace";
import { AduanModalState, getPhotoUrl } from "./types";

interface Props {
  modalData: AduanModalState;
  activeCategory: any;
  selectedCatId: string;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function AduanValidationModal({
  modalData,
  activeCategory,
  selectedCatId,
  onClose,
  onSuccess,
}: Props) {
  const [activeAthlete, setActiveAthlete] = useState<"A" | "B">(modalData.activeAthlete);
  const [activeRNum, setActiveRNum] = useState(modalData.activeRNum);
  const [aduanEditArrows, setAduanEditArrows] = useState<string[]>([]);
  const [aduanActiveArrowIndex, setAduanActiveArrowIndex] = useState(0);
  const [aduanModifiedRambahans, setAduanModifiedRambahans] = useState<Record<string, string[]>>({});
  const [isSavingAduanScore, setIsSavingAduanScore] = useState(false);

  // Shoot-off states
  const [showShootoffSection, setShowShootoffSection] = useState(
    Boolean(modalData.detail.shootoffScore || modalData.detail.oppShootoffScore)
  );
  const [aduanShootoffScoreA, setAduanShootoffScoreA] = useState(modalData.detail.shootoffScore || "");
  const [aduanShootoffScoreB, setAduanShootoffScoreB] = useState(modalData.detail.oppShootoffScore || "");
  const [aduanShootoffWinner, setAduanShootoffWinner] = useState<"A" | "B" | null>(
    modalData.detail.isWinner ? "A" : modalData.detail.status === "DONE" && modalData.detail.opponent ? "B" : null
  );
  const [aduanShootoffClosest, setAduanShootoffClosest] = useState<"A" | "B" | null>(null);
  const [isSavingShootoff, setIsSavingShootoff] = useState(false);

  // Initialize arrows on athlete/rambahan change
  useEffect(() => {
    const athleteObj = activeAthlete === "A" ? modalData.athleteA : modalData.athleteB;
    const targetKey = `${activeAthlete}-${activeRNum}`;
    let nextArrows: string[] = [];

    if (aduanModifiedRambahans[targetKey]) {
      nextArrows = [...aduanModifiedRambahans[targetKey]];
    } else {
      const targetRb = athleteObj?.allRambahans?.find((rb: any) => Number(rb.nomor) === activeRNum);
      if (targetRb?.arrows && targetRb.arrows.length > 0) {
        nextArrows = targetRb.arrows.map((a: any) => String(a ?? "").trim());
      }
    }
    while (nextArrows.length < modalData.arrowCount) nextArrows.push("");
    setAduanEditArrows(nextArrows.slice(0, modalData.arrowCount));
    setAduanActiveArrowIndex(0);
  }, [modalData, activeAthlete, activeRNum]);

  const calculateLocalScores = (arrows: string[]) => {
    const tf = normalizeTargetFace(activeCategory?.targetFaceType);
    return calculateLocalScoresDynamic(arrows, tf);
  };

  const getAduanModalRambahanDisplay = (athleteKey: "A" | "B", rNum: number) => {
    const modKey = `${athleteKey}-${rNum}`;
    const modified = aduanModifiedRambahans[modKey];
    if (modified) {
      const calc = calculateLocalScores(modified);
      return {
        arrows: modified,
        total: calc.total,
        isModified: true,
        hasOriginal: true,
      };
    }

    const athleteObj = athleteKey === "A" ? modalData.athleteA : modalData.athleteB;
    const orig = athleteObj?.allRambahans?.find((rb: any) => Number(rb.nomor) === rNum);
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

  const switchAduanModalAthleteOrRambahan = (targetAthlete: "A" | "B", targetRNum: number) => {
    const currArrows = [...aduanEditArrows];
    const hasValues = currArrows.some((v) => v.trim() !== "" && v.trim() !== "-");
    const updatedModified = { ...aduanModifiedRambahans };
    if (hasValues) {
      updatedModified[`${activeAthlete}-${activeRNum}`] = currArrows;
      setAduanModifiedRambahans(updatedModified);
    }

    const maxA = modalData.arrowCount;
    let nextArrows: string[] = [];
    const targetKey = `${targetAthlete}-${targetRNum}`;
    if (updatedModified[targetKey]) {
      nextArrows = [...updatedModified[targetKey]];
    } else {
      const targetAthleteObj = targetAthlete === "A" ? modalData.athleteA : modalData.athleteB;
      const targetRb = targetAthleteObj?.allRambahans?.find((rb: any) => Number(rb.nomor) === targetRNum);
      if (targetRb?.arrows && targetRb.arrows.length > 0) {
        nextArrows = targetRb.arrows.map((a: any) => String(a ?? "").trim());
      }
    }
    while (nextArrows.length < maxA) nextArrows.push("");

    setActiveAthlete(targetAthlete);
    setActiveRNum(targetRNum);
    setAduanEditArrows(nextArrows.slice(0, maxA));
    setAduanActiveArrowIndex(0);
  };

  const getAduanAthleteCumulativeScore = (athleteKey: "A" | "B") => {
    let sum = 0;
    for (let r = 1; r <= modalData.numRambahans; r++) {
      if (activeAthlete === athleteKey && activeRNum === r) {
        const calc = calculateLocalScores(aduanEditArrows);
        sum += calc.total;
      } else {
        const disp = getAduanModalRambahanDisplay(athleteKey, r);
        if (typeof disp.total === "number") {
          sum += disp.total;
        }
      }
    }
    return sum;
  };

  const handleAduanKeypadEdit = (val: string) => {
    if (val === "CLR") {
      setAduanEditArrows(new Array(modalData.arrowCount).fill(""));
      setAduanActiveArrowIndex(0);
      return;
    }

    if (val === "DEL") {
      const copy = [...aduanEditArrows];
      copy[aduanActiveArrowIndex] = "";
      setAduanEditArrows(copy);
      setAduanActiveArrowIndex((prev) => Math.max(0, prev - 1));
      return;
    }

    const copy = [...aduanEditArrows];
    copy[aduanActiveArrowIndex] = val;
    setAduanEditArrows(copy);
    setAduanActiveArrowIndex((prev) => Math.min(modalData.arrowCount - 1, prev + 1));
  };

  // Keyboard listener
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
        handleAduanKeypadEdit("+");
      } else if (key.toLowerCase() === "m" || key === "0") {
        e.preventDefault();
        handleAduanKeypadEdit("M");
      } else if (key === "Backspace" || key === "Delete") {
        e.preventDefault();
        handleAduanKeypadEdit("DEL");
      } else if (key === "ArrowLeft") {
        e.preventDefault();
        setAduanActiveArrowIndex((idx) => Math.max(0, idx - 1));
      } else if (key === "ArrowRight") {
        e.preventDefault();
        setAduanActiveArrowIndex((idx) => Math.min(aduanEditArrows.length - 1, idx + 1));
      } else {
        e.preventDefault();
        handleAduanKeypadEdit(key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [aduanActiveArrowIndex, aduanEditArrows.length, activeCategory?.targetFaceType]);

  const handleSaveAduanScore = async () => {
    const athleteKey = activeAthlete;
    const athleteObj = athleteKey === "A" ? modalData.athleteA : modalData.athleteB;
    if (!athleteObj) return;

    const updatedModified = { ...aduanModifiedRambahans };
    const activeArrows = aduanEditArrows.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
    if (activeArrows.length > 0) {
      updatedModified[`${athleteKey}-${activeRNum}`] = [...aduanEditArrows];
    }

    const rambahansPayload: { rambahan: number; scores: string[] }[] = [];
    for (let r = 1; r <= modalData.numRambahans; r++) {
      const arr = updatedModified[`${athleteKey}-${r}`];
      if (arr) {
        const cleanScores = arr.map((s) => s.trim()).filter((s) => s !== "" && s !== "-");
        if (cleanScores.length > 0) {
          rambahansPayload.push({
            rambahan: r,
            scores: cleanScores,
          });
        }
      } else {
        const orig = athleteObj.allRambahans?.find((rb: any) => Number(rb.nomor) === r);
        if (orig?.arrows && orig.arrows.length > 0) {
          const cleanScores = orig.arrows.map((s: any) => String(s ?? "").trim()).filter((s: string) => s !== "" && s !== "-");
          if (cleanScores.length > 0) {
            rambahansPayload.push({
              rambahan: r,
              scores: cleanScores,
            });
          }
        }
      }
    }

    if (rambahansPayload.length === 0 && activeArrows.length > 0) {
      rambahansPayload.push({
        rambahan: activeRNum,
        scores: activeArrows,
      });
    }

    if (rambahansPayload.length === 0) {
      toast.error(`Skor anak panah untuk ${athleteObj.name} tidak boleh kosong`);
      return;
    }

    setIsSavingAduanScore(true);
    const toastId = toast.loading(
      `Menyimpan skor ${modalData.detail.roundTitle} (${athleteObj.name})...`
    );

    try {
      const catSlug = activeCategory?.slug || selectedCatId;
      const idToSubmit =
        athleteObj.uniqueId && !athleteObj.uniqueId.startsWith("Bantalan ") && athleteObj.uniqueId !== "-"
          ? athleteObj.uniqueId
          : athleteObj.id;

      const res = await fetchApi("/scores/input", {
        method: "POST",
        body: JSON.stringify({
          eventId: activeCategory?.eventId,
          eventSlug: activeCategory?.eventSlug,
          idPeserta: idToSubmit,
          kategori: catSlug,
          tahapan: `ADUAN - ${modalData.detail.roundTitle}`,
          rambahans: rambahansPayload,
          dataEntryName: "Admin (Sheet Aduan Validator)",
          photoUrl: athleteObj.photoUrl,
        }),
      });

      if (res.success) {
        toast.success(
          `Berhasil menyimpan skor ${modalData.detail.roundTitle} untuk ${athleteObj.name}!`,
          { id: toastId }
        );
        onClose();
        await onSuccess();
      } else {
        toast.error(res.message || "Gagal menyimpan skor aduan", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server untuk menyimpan skor", { id: toastId });
    } finally {
      setIsSavingAduanScore(false);
    }
  };

  const handleSaveAndFinalizeAduanScore = async () => {
    const matchId = modalData.detail?.matchId || (modalData as any).matchId || modalData.detail?.id;
    await handleSaveAduanScore();
    if (matchId) {
      try {
        const catId = activeCategory?.id || selectedCatId;
        const res = await fetchApi(`/admin/gbt/aduan/matches/${matchId}/finalize-early`, {
          method: "POST",
          body: JSON.stringify({ categoryId: catId, finalizerName: "Admin Validator" }),
        });
        if (res.success) {
          toast.success(res.message || "Pertandingan berhasil disahkan selesai!");
          await onSuccess();
        }
      } catch (err: any) {
        console.error("Gagal finalize match:", err);
      }
    }
  };

  const handleSaveAduanShootoff = async () => {
    if (!aduanShootoffWinner) {
      toast.error("Pilih pemenang Shoot-Off terlebih dahulu");
      return;
    }

    const winnerId =
      aduanShootoffWinner === "A"
        ? modalData.athleteA.id
        : modalData.athleteB?.id;

    if (!winnerId) {
      toast.error("ID Pemenang Shoot-Off tidak valid");
      return;
    }

    setIsSavingShootoff(true);
    const toastId = toast.loading("Menyimpan hasil Shoot-Off Aduan...");

    try {
      const res = await fetchApi("/admin/rankings/shootoff", {
        method: "POST",
        body: JSON.stringify({
          categoryId: selectedCatId,
          tahap: "ADUAN",
          matchId: modalData.detail.matchId,
          winnerId,
          shootoffScoreA: aduanShootoffScoreA.trim() || undefined,
          shootoffScoreB: aduanShootoffScoreB.trim() || undefined,
          shootoffClosest: aduanShootoffClosest || undefined,
        }),
      });

      if (res.success) {
        toast.success("Hasil Shoot-Off Aduan berhasil disimpan!", { id: toastId });
        onClose();
        await onSuccess();
      } else {
        toast.error(res.message || "Gagal menyimpan hasil Shoot-Off", { id: toastId });
      }
    } catch {
      toast.error("Gagal terhubung ke server", { id: toastId });
    } finally {
      setIsSavingShootoff(false);
    }
  };

  const activeObj = activeAthlete === "A" ? modalData.athleteA : modalData.athleteB;
  const pUrl = activeObj?.photoUrl ? getPhotoUrl(activeObj.photoUrl) : undefined;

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
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-gradient-to-r from-blue-950/60 to-slate-950">
          <div className="flex items-center gap-2.5">
            <Swords className="w-5 h-5 text-blue-400" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-blue-400 tracking-wider uppercase font-bold">
                  Validasi Aduan 1v1 — {modalData.detail.roundTitle}
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-mono">
                  {activeCategory?.name}
                </span>
              </div>
              <h3 className="font-bold text-white text-base leading-tight">
                {modalData.athleteA.name} <span className="text-slate-500 font-normal">vs</span>{" "}
                {modalData.athleteB ? modalData.athleteB.name : <span className="text-slate-500 italic">BYE</span>}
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

        {/* Sub-Header 1: Pilih Atlet Tanding (A vs B) */}
        <div className="bg-slate-950/90 border-b border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">Pilih Atlet:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => switchAduanModalAthleteOrRambahan("A", 1)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeAthlete === "A"
                    ? "bg-blue-600 text-white shadow-md font-bold scale-105"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                }`}
              >
                <span>{modalData.athleteA.name.split(" ")[0]}</span>
                <span
                  className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                    activeAthlete === "A" ? "bg-slate-950 text-blue-300 font-bold" : "bg-slate-900 text-slate-400"
                  }`}
                >
                  {getAduanAthleteCumulativeScore("A")} pts
                </span>
              </button>

              <span className="text-slate-600 text-xs font-bold font-mono">VS</span>

              {modalData.athleteB ? (
                <button
                  type="button"
                  onClick={() => switchAduanModalAthleteOrRambahan("B", 1)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeAthlete === "B"
                      ? "bg-amber-600 text-white shadow-md font-bold scale-105"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  }`}
                >
                  <span>{modalData.athleteB.name.split(" ")[0]}</span>
                  <span
                    className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                      activeAthlete === "B" ? "bg-slate-950 text-amber-300 font-bold" : "bg-slate-900 text-slate-400"
                    }`}
                  >
                    {getAduanAthleteCumulativeScore("B")} pts
                  </span>
                </button>
              ) : (
                <span className="text-xs text-slate-500 italic px-2 py-1 bg-slate-900 border border-slate-800 rounded">
                  BYE (Tanpa Lawan)
                </span>
              )}
            </div>
          </div>

          {/* Status Match */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-slate-400">Status:</span>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-bold font-mono ${
                modalData.detail.status === "DONE"
                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                  : modalData.detail.status === "ONGOING"
                  ? "bg-blue-950 text-blue-300 border border-blue-800"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {modalData.detail.status}
            </span>
          </div>
        </div>

        {/* Sub-Header 2: Rambahan Selector for Active Athlete */}
        <div className="bg-slate-950/70 border-b border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">
              Rambahan ({activeAthlete === "A" ? modalData.athleteA.name : modalData.athleteB?.name}):
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[...Array(modalData.numRambahans)].map((_, idx) => {
                const rNum = idx + 1;
                const isActive = activeRNum === rNum;
                const disp = getAduanModalRambahanDisplay(activeAthlete, rNum);

                return (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => switchAduanModalAthleteOrRambahan(activeAthlete, rNum)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? activeAthlete === "A"
                          ? "bg-blue-500 text-white shadow-md font-bold scale-105"
                          : "bg-amber-500 text-slate-950 shadow-md font-bold scale-105"
                        : disp.isModified
                        ? "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                        : disp.hasOriginal
                        ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                        : "bg-slate-900/60 text-slate-500 hover:text-slate-300 border border-slate-800"
                    }`}
                  >
                    <span>R{rNum}</span>
                    {disp.isModified ? (
                      <span
                        className={`text-[10px] px-1 py-0.2 rounded font-mono font-bold ${
                          isActive ? "bg-slate-950 text-blue-400" : "bg-blue-500/30 text-blue-300"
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

          {/* Total Kumulatif Atlet Aktif */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1 rounded-lg">
            <span className="text-[11px] uppercase font-bold text-slate-400">Total Kumulatif:</span>
            <span className="text-base font-bold font-mono text-blue-400">
              {getAduanAthleteCumulativeScore(activeAthlete)}{" "}
              <span className="text-[10px] text-slate-400 font-normal">pts</span>
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Kolom Kiri: Foto / Info Tanding / Shoot-Off Option */}
            <div className="md:col-span-5 space-y-3">
              {/* Detail Atlet Aktif */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1 font-sans">
                <div className="flex justify-between items-center pb-1 border-b border-slate-800/80 mb-1">
                  <span className="font-bold text-white text-xs">{activeObj?.name}</span>
                  <span className="font-mono text-[10px] text-blue-400 bg-blue-950/60 border border-blue-800/60 px-1.5 py-0.2 rounded">
                    {activeObj?.uniqueId}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Klub / Kontingen:</span>
                  <span className="font-semibold text-slate-200 truncate ml-2">
                    {activeObj?.kontingen || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>G-BT / Seed:</span>
                  <span className="font-semibold text-slate-200 truncate ml-2 font-mono">
                    {activeObj?.gbt || "—"}
                  </span>
                </div>
              </div>

              {/* Foto Lembar Fisik jika ada */}
              {pUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black/60 group flex flex-col items-center">
                  <img
                    src={pUrl}
                    alt="Foto Scorecard"
                    className="w-full max-h-[260px] object-contain rounded-lg"
                  />
                  <a
                    href={pUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-medium flex items-center gap-1 border border-slate-700"
                  >
                    <span>Buka Foto Penuh</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ) : (
                <div className="p-4 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                  <AlertCircle className="w-6 h-6 text-blue-500/70 mx-auto" />
                  <p className="text-xs text-slate-300 font-semibold">
                    Foto fisik lembar skor tidak diunggah.
                  </p>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Verifikasi nilai anak panah dapat dilakukan langsung dari lembar kertas wasit.
                  </p>
                </div>
              )}

              {/* Panel Shoot-Off (1 Panah Penentu jika Seri) */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => setShowShootoffSection(!showShootoffSection)}
                  className="w-full px-3 py-2 text-xs font-bold text-slate-300 hover:text-white flex items-center justify-between bg-slate-900/80 hover:bg-slate-900 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Penetapan Shoot-Off (SO)</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {showShootoffSection ? "▲ Tutup" : "▼ Buka"}
                  </span>
                </button>

                {showShootoffSection && (
                  <div className="p-3 space-y-3 border-t border-slate-800 text-xs">
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Jika skor imbang setelah 2 rambahan, masukkan nilai 1 panah Shoot-Off dan tetapkan pemenang:
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] text-blue-300 font-bold block truncate">
                          SO: {modalData.athleteA.name.split(" ")[0]}
                        </label>
                        <input
                          type="text"
                          value={aduanShootoffScoreA}
                          onChange={(e) => setAduanShootoffScoreA(e.target.value.toUpperCase())}
                          placeholder="Misal: 6 / +"
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-center font-mono font-bold text-white uppercase text-xs focus:ring-1 focus:ring-blue-400 outline-none"
                        />
                      </div>

                      {modalData.athleteB && (
                        <div className="space-y-1">
                          <label className="text-[10px] text-amber-300 font-bold block truncate">
                            SO: {modalData.athleteB.name.split(" ")[0]}
                          </label>
                          <input
                            type="text"
                            value={aduanShootoffScoreB}
                            onChange={(e) => setAduanShootoffScoreB(e.target.value.toUpperCase())}
                            placeholder="Misal: 5"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-center font-mono font-bold text-white uppercase text-xs focus:ring-1 focus:ring-amber-400 outline-none"
                          />
                        </div>
                      )}
                    </div>

                    {/* Pilihan Pemenang Shoot-Off */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] text-slate-400 font-bold block">
                        Pemenang Shoot-Off:
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setAduanShootoffWinner("A")}
                          className={`py-1.5 px-2 rounded text-xs font-semibold truncate border ${
                            aduanShootoffWinner === "A"
                              ? "bg-blue-600 border-blue-400 text-white"
                              : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                          }`}
                        >
                          ✓ {modalData.athleteA.name.split(" ")[0]}
                        </button>
                        {modalData.athleteB && (
                          <button
                            type="button"
                            onClick={() => setAduanShootoffWinner("B")}
                            className={`py-1.5 px-2 rounded text-xs font-semibold truncate border ${
                              aduanShootoffWinner === "B"
                                ? "bg-amber-600 border-amber-400 text-white"
                                : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                            }`}
                          >
                            ✓ {modalData.athleteB.name.split(" ")[0]}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Tombol Simpan Shoot-Off */}
                    <button
                      type="button"
                      onClick={handleSaveAduanShootoff}
                      disabled={isSavingShootoff}
                      className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow transition-colors cursor-pointer"
                    >
                      {isSavingShootoff ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Menyimpan Shoot-Off...</span>
                        </>
                      ) : (
                        <>
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Simpan Hasil Shoot-Off</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Kolom Kanan: Kotak Arrow & Keypad On-screen */}
            <div className="md:col-span-7 space-y-4">
              {/* Kotak-kotak Arrow Interaktif */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-300">
                    Kotak Nilai Panah R#{activeRNum} (
                    {activeAthlete === "A" ? modalData.athleteA.name : modalData.athleteB?.name}
                    ):
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAduanKeypadEdit("CLR")}
                    className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 font-medium transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Semua</span>
                  </button>
                </div>

                <div
                  className={`grid gap-2 ${
                    aduanEditArrows.length === 6
                      ? "grid-cols-6"
                      : aduanEditArrows.length === 5
                      ? "grid-cols-5"
                      : aduanEditArrows.length === 4
                      ? "grid-cols-4"
                      : aduanEditArrows.length === 3
                      ? "grid-cols-3"
                      : "grid-cols-6"
                  }`}
                >
                  {aduanEditArrows.map((arrVal, aIdx) => {
                    const str = String(arrVal || "").trim();
                    const isActive = aduanActiveArrowIndex === aIdx;
                    const isPlus = str === "+" || str.toUpperCase() === "X";
                    const is6 = str === "6";
                    const is5 = str === "5";
                    const isMiss = str.toUpperCase() === "M";

                    return (
                      <button
                        key={aIdx}
                        type="button"
                        onClick={() => setAduanActiveArrowIndex(aIdx)}
                        className={`h-14 rounded-xl flex flex-col items-center justify-center font-mono font-bold text-base transition-all ${
                          isActive
                            ? "ring-2 ring-blue-400 bg-blue-500/20 border-2 border-blue-400 scale-105 shadow-lg shadow-blue-500/10 text-white"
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
                const calc = calculateLocalScoresDynamic(aduanEditArrows, tf);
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
                          onClick={() => handleAduanKeypadEdit(btn.value)}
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
                  onClick={() => setAduanActiveArrowIndex((idx) => Math.max(0, idx - 1))}
                  disabled={aduanActiveArrowIndex === 0}
                  className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                >
                  ◀ Panah Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setAduanActiveArrowIndex((idx) => Math.min(aduanEditArrows.length - 1, idx + 1))}
                  disabled={aduanActiveArrowIndex === aduanEditArrows.length - 1}
                  className="py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 disabled:opacity-40 text-slate-300 font-medium transition-colors"
                >
                  Panah Berikutnya ▶
                </button>
              </div>

              <p className="text-[10px] text-slate-500 text-center italic pt-1">
                Tip: Anda juga dapat menggunakan keyboard fisik (angka, +, x, m, Backspace, panah kiri/kanan, ESC untuk keluar).
              </p>

              {/* Tombol Aksi Simpan & Batal */}
              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSavingAduanScore}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndFinalizeAduanScore}
                  disabled={isSavingAduanScore}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50 active:scale-95 cursor-pointer"
                  title="Simpan skor atlet ini dan langsung sahkan pertandingan selesai (meski baru 1 rambahan)"
                >
                  <Trophy className="w-4 h-4" />
                  <span>🏆 Simpan & Sahkan Selesai</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAduanScore}
                  disabled={isSavingAduanScore}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 active:scale-95 cursor-pointer"
                >
                  {isSavingAduanScore ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>
                        Simpan Skor ({activeObj?.name?.split(" ")[0] || "Atlet"})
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
