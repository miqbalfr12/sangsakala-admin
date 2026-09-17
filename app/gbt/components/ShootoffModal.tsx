"use client";

import React, { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { X, Target, Printer, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface ShootoffModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: string;
  categoryName: string;
  onSaved?: () => void;
}

export default function ShootoffModal({
  isOpen,
  onClose,
  categoryId,
  categoryName,
  onSaved,
}: ShootoffModalProps) {
  const [loading, setLoading] = useState(false);
  const [tiedGroups, setTiedGroups] = useState<any[]>([]);
  const [selectedGroupIdx, setSelectedGroupIdx] = useState(0);

  // Form input Shoot-off
  const [scoreA, setScoreA] = useState("+");
  const [scoreB, setScoreB] = useState("6");
  const [closest, setClosest] = useState<"A" | "B" | null>(null);
  const [winnerId, setWinnerId] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [isPrintMode, setIsPrintMode] = useState(false);

  const SCORE_OPTIONS = ["0 (M)", "1", "2", "3", "4", "5", "6", "+ (Center)"];

  const loadShootoffs = async () => {
    if (!categoryId) return;
    setLoading(true);
    try {
      const res = await fetchApi(`/admin/rankings/shootoffs/${categoryId}`);
      if (res.success && res.tiedGroups) {
        setTiedGroups(res.tiedGroups);
        if (res.tiedGroups.length > 0) {
          const firstPair = res.tiedGroups[0];
          if (firstPair.length >= 2) {
            setWinnerId(firstPair[0].participantId);
          }
        }
      }
    } catch {
      toast.error("Gagal memuat data Shoot-Off");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && categoryId) {
      loadShootoffs();
    }
  }, [isOpen, categoryId]);

  if (!isOpen) return null;

  const currentGroup = tiedGroups[selectedGroupIdx] || [];
  const partA = currentGroup[0];
  const partB = currentGroup[1];

  const handleScoreChange = (side: "A" | "B", val: string) => {
    if (side === "A") setScoreA(val);
    if (side === "B") setScoreB(val);

    // Auto determine winner if scores differ
    const parseVal = (s: string) => {
      if (s.includes("+")) return 100;
      return parseInt(s) || 0;
    };

    const sA = side === "A" ? parseVal(val) : parseVal(scoreA);
    const sB = side === "B" ? parseVal(val) : parseVal(scoreB);

    if (sA > sB && partA) {
      setWinnerId(partA.participantId);
      setClosest(null);
    } else if (sB > sA && partB) {
      setWinnerId(partB.participantId);
      setClosest(null);
    }
  };

  const handleClosestChange = (choice: "A" | "B") => {
    setClosest(choice);
    if (choice === "A" && partA) setWinnerId(partA.participantId);
    if (choice === "B" && partB) setWinnerId(partB.participantId);
  };

  const handleSaveShootoff = async () => {
    if (!partA || !partB || !winnerId) {
      toast.error("Pilih pemenang Shoot-Off terlebih dahulu");
      return;
    }

    setSaving(true);
    try {
      const cleanScoreA = scoreA.split(" ")[0];
      const cleanScoreB = scoreB.split(" ")[0];

      const res = await fetchApi("/admin/rankings/shootoff", {
        method: "POST",
        body: JSON.stringify({
          categoryId,
          tahap: "KUALIFIKASI",
          participantAId: partA.participantId,
          participantBId: partB.participantId,
          scoreA: cleanScoreA,
          scoreB: cleanScoreB,
          closestToCenter: closest,
          winnerId,
          notes,
        }),
      });

      if (res.success) {
        toast.success(res.message);
        loadShootoffs();
        if (onSaved) onSaved();
      } else {
        toast.error(res.message || "Gagal menyimpan hasil Shoot-Off");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">Manajemen Shoot-Off (SO)</h2>
              <p className="text-xs text-amber-100 font-medium">
                {categoryName} &bull; Penentuan Peringkat Definitif
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Memindai klasemen dan mendeteksi skor identik...
            </div>
          ) : tiedGroups.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">Tidak Ada Nilai Seri</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Seluruh peringkat pada kategori ini telah terurut definitif (tidak ada total skor dan tie-break yang identik).
              </p>
            </div>
          ) : (
            <>
              {/* Group Selector if multiple tied ranks exist */}
              {tiedGroups.length > 1 && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">
                    Pilih Pasangan Atlet Seri ({tiedGroups.length} Kasus Ditemukan):
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {tiedGroups.map((grp, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedGroupIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          selectedGroupIdx === idx
                            ? "bg-amber-50 text-amber-800 border-amber-300 ring-2 ring-amber-400"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        Rank {grp[0]?.rank} - {grp[grp.length - 1]?.rank} ({grp.length} Atlet)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tied Rank Info Card */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-3 text-xs text-amber-900">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Skor Identik Terdeteksi:</strong> Total Skor{" "}
                  <strong>{partA?.totalSkor || 0}</strong> (Jml +: {partA?.jmlPlus || 0}, 6:{" "}
                  {partA?.jml6 || 0}, 5: {partA?.jml5 || 0}). Wajib dilakukan 1 anak panah Shoot-Off untuk
                  menentukan peringkat definitif seeding bagan.
                </div>
              </div>

              {/* Head to Head Inputs */}
              {partA && partB && (
                <div className="grid grid-cols-2 gap-4">
                  {/* Participant A */}
                  <div
                    className={`p-4 rounded-xl border-2 transition ${
                      winnerId === partA.participantId
                        ? "border-emerald-500 bg-emerald-50/50 shadow-sm"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                        Atlet A (Rank {partA.rank})
                      </span>
                      {winnerId === partA.participantId && (
                        <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Pemenang
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-slate-900 text-sm">{partA.participantName}</div>
                    <div className="text-xs text-slate-500 truncate mb-3">{partA.kontingen}</div>

                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Nilai Panah SO:
                    </label>
                    <select
                      value={scoreA}
                      onChange={(e) => handleScoreChange("A", e.target.value)}
                      className="w-full text-xs font-semibold p-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                    >
                      {SCORE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-white text-slate-900">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Participant B */}
                  <div
                    className={`p-4 rounded-xl border-2 transition ${
                      winnerId === partB.participantId
                        ? "border-emerald-500 bg-emerald-50/50 shadow-sm"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                        Atlet B (Rank {partB.rank})
                      </span>
                      {winnerId === partB.participantId && (
                        <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Pemenang
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-slate-900 text-sm">{partB.participantName}</div>
                    <div className="text-xs text-slate-500 truncate mb-3">{partB.kontingen}</div>

                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Nilai Panah SO:
                    </label>
                    <select
                      value={scoreB}
                      onChange={(e) => handleScoreChange("B", e.target.value)}
                      className="w-full text-xs font-semibold p-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                    >
                      {SCORE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-white text-slate-900">
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Tie-breaker Closest to Center */}
              {scoreA.split(" ")[0] === scoreB.split(" ")[0] && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2">
                  <div className="text-xs font-bold text-indigo-900">
                    🎯 Nilai Panah Sama ({scoreA.split(" ")[0]}). Penentuan Berdasarkan Jarak Terdekat ke Pusat (Closest to Center):
                  </div>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="closest"
                        checked={closest === "A"}
                        onChange={() => handleClosestChange("A")}
                      />
                      <span>Panah {partA?.participantName} Lebih Dekat ke Pusat</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="closest"
                        checked={closest === "B"}
                        onChange={() => handleClosestChange("B")}
                      />
                      <span>Panah {partB?.participantName} Lebih Dekat ke Pusat</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Catatan Tambahan Wasit (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Misal: Keputusan Wasit Lapangan Bantalan 12"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={handlePrint}
            type="button"
            className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Formulir SO</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              type="button"
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition"
            >
              Tutup
            </button>
            {tiedGroups.length > 0 && (
              <button
                onClick={handleSaveShootoff}
                disabled={saving}
                type="button"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{saving ? "Menyimpan..." : "Simpan & Kunci Ranking"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
