"use client";

import React, { useEffect, useState, useMemo } from "react";
import { fetchApi } from "@/lib/api";
import { X, Target, Printer, CheckCircle2, AlertTriangle, ShieldCheck, Sparkles, ArrowDownUp, Swords } from "lucide-react";
import { toast } from "sonner";

import { getShootoffOptions, normalizeTargetFace } from "@/lib/targetFace";

interface ShootoffModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: string;
  categoryName: string;
  defaultTahap?: "KUALIFIKASI" | "ELIMINASI" | "ADUAN";
  targetFaceType?: string;
  onSaved?: () => void;
}

export default function ShootoffModal({
  isOpen,
  onClose,
  categoryId,
  categoryName,
  defaultTahap = "KUALIFIKASI",
  targetFaceType,
  onSaved,
}: ShootoffModalProps) {
  const [activeTahap, setActiveTahap] = useState<"KUALIFIKASI" | "ELIMINASI" | "ADUAN">(defaultTahap);
  const [loading, setLoading] = useState(false);
  const [tiedGroups, setTiedGroups] = useState<any[]>([]);
  const [selectedGroupIdx, setSelectedGroupIdx] = useState(0);

  // State per atlet
  const [scores, setScores] = useState<Record<string, string>>({});
  const [closest, setClosest] = useState<Record<string, boolean>>({});
  const [assignedRanks, setAssignedRanks] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [activeRound, setActiveRound] = useState<string>("r16");
  const [aduanMatches, setAduanMatches] = useState<any[]>([]);

  const normalizedTarget = normalizeTargetFace(targetFaceType);
  const SCORE_OPTIONS = useMemo(() => getShootoffOptions(normalizedTarget), [normalizedTarget]);

  const parseVal = (s: string) => {
    if (!s) return 0;
    if (s.includes("+")) return 100;
    if (s.startsWith("0")) return 0;
    return parseInt(s, 10) || 0;
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTahap(defaultTahap);
    }
  }, [isOpen, defaultTahap]);

  const loadShootoffs = async (tahapToLoad = activeTahap, roundToLoad = activeRound) => {
    if (!categoryId) return;
    setLoading(true);
    try {
      if (tahapToLoad === "ADUAN") {
        const res = await fetchApi(`/admin/rankings/shootoffs/${categoryId}?tahap=${tahapToLoad}&round=${roundToLoad}`);
        if (res.success && res.tiedMatches) {
          setAduanMatches(res.tiedMatches);
        } else {
          setAduanMatches([]);
        }
      } else {
        const res = await fetchApi(`/admin/rankings/shootoffs/${categoryId}?tahap=${tahapToLoad}`);
        if (res.success && res.tiedGroups) {
          setTiedGroups(res.tiedGroups);
          setSelectedGroupIdx(0);
        } else {
          setTiedGroups([]);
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
      loadShootoffs(activeTahap, activeRound);
    }
  }, [isOpen, categoryId, activeTahap, activeRound]);

  const currentGroup = useMemo(() => {
    return tiedGroups[selectedGroupIdx] || [];
  }, [tiedGroups, selectedGroupIdx]);

  // Daftar peringkat yang diperebutkan di grup ini (misal: [8, 9, 10])
  const availableRanks = useMemo(() => {
    if (!currentGroup || currentGroup.length === 0) return [];
    const minR = Math.min(...currentGroup.map((p: any) => Number(p.rank)));
    return Array.from({ length: currentGroup.length }, (_, i) => minR + i);
  }, [currentGroup]);

  // Inisialisasi state saat grup terpilih berganti
  useEffect(() => {
    if (!currentGroup || currentGroup.length === 0) return;

    const initialScores: Record<string, string> = {};
    const initialClosest: Record<string, boolean> = {};
    const initialRanks: Record<string, number> = {};

    currentGroup.forEach((athlete: any, idx: number) => {
      const pId = athlete.participantId;
      // Nilai panah
      if (athlete.shootoffScore) {
        initialScores[pId] = athlete.shootoffScore.includes("+") ? "+ (Center)" : athlete.shootoffScore;
      } else {
        initialScores[pId] = "0 (M)";
      }
      // Closest to center
      initialClosest[pId] = Boolean(athlete.shootoffClosest);
      // Peringkat
      initialRanks[pId] = availableRanks[idx] ?? Number(athlete.rank);
    });

    setScores(initialScores);
    setClosest(initialClosest);
    setAssignedRanks(initialRanks);
    setNotes(currentGroup[0]?.shootoffNotes || "");
  }, [currentGroup, availableRanks]);

  // Fungsi otomatis mengurutkan peringkat berdasarkan nilai panah & closest to center
  const autoAssignRanks = (
    newScores: Record<string, string>,
    newClosest: Record<string, boolean>
  ) => {
    if (!currentGroup || currentGroup.length === 0) return;

    const sortedAthletes = [...currentGroup].sort((a: any, b: any) => {
      const valA = parseVal(newScores[a.participantId] || "0");
      const valB = parseVal(newScores[b.participantId] || "0");

      if (valB !== valA) return valB - valA; // Skor panah lebih tinggi menang

      // Jika sama, cek closest to center
      const clA = newClosest[a.participantId] ? 1 : 0;
      const clB = newClosest[b.participantId] ? 1 : 0;
      if (clB !== clA) return clB - clA;

      return (a.rank || 0) - (b.rank || 0);
    });

    const newRanks: Record<string, number> = {};
    sortedAthletes.forEach((athlete, idx) => {
      newRanks[athlete.participantId] = availableRanks[idx];
    });

    setAssignedRanks(newRanks);
  };

  const handleScoreChange = (pId: string, val: string) => {
    const nextScores = { ...scores, [pId]: val };
    setScores(nextScores);
    autoAssignRanks(nextScores, closest);
  };

  const handleClosestToggle = (pId: string) => {
    const nextClosest = { ...closest, [pId]: !closest[pId] };
    setClosest(nextClosest);
    autoAssignRanks(scores, nextClosest);
  };

  const handleManualRankChange = (pId: string, targetRank: number) => {
    const currentHolder = Object.keys(assignedRanks).find(
      (id) => assignedRanks[id] === targetRank && id !== pId
    );

    const oldRank = assignedRanks[pId];
    const nextRanks = { ...assignedRanks, [pId]: targetRank };

    // Swap jika rank tersebut sudah dipakai atlet lain
    if (currentHolder && oldRank !== undefined) {
      nextRanks[currentHolder] = oldRank;
    }

    setAssignedRanks(nextRanks);
  };

  const handleSaveShootoff = async () => {
    if (!currentGroup || currentGroup.length === 0) return;

    // Validasi keunikan rank
    const assignedVals = currentGroup.map((a: any) => assignedRanks[a.participantId]);
    const uniqueVals = new Set(assignedVals);
    if (uniqueVals.size !== currentGroup.length) {
      toast.error("Setiap atlet harus memiliki peringkat definitif yang berbeda");
      return;
    }

    setSaving(true);
    try {
      const items = currentGroup.map((athlete: any) => ({
        participantId: athlete.participantId,
        rank: assignedRanks[athlete.participantId] || athlete.rank,
        score: (scores[athlete.participantId] || "0").split(" ")[0],
        isClosest: Boolean(closest[athlete.participantId]),
      }));

      const res = await fetchApi("/admin/rankings/shootoff", {
        method: "POST",
        body: JSON.stringify({
          categoryId,
          tahap: activeTahap,
          items,
          notes,
        }),
      });

      if (res.success) {
        toast.success(res.message || `Hasil Shoot-Off ${activeTahap === "ELIMINASI" ? "Eliminasi" : "Kualifikasi"} berhasil disimpan`);
        await loadShootoffs(activeTahap);
        if (onSaved) onSaved();
      } else {
        toast.error(res.message || "Gagal menyimpan hasil Shoot-Off");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan saat menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAduanMatch = async (match: any, scoreA: string, scoreB: string, closestTo: "A" | "B") => {
    setSaving(true);
    try {
      // Find the winner. Higher SO score wins; if same, closest wins
      const valA = parseVal(scoreA);
      const valB = parseVal(scoreB);
      let winnerId = null;

      if (valA > valB) {
        winnerId = match.participantA?.id;
      } else if (valB > valA) {
        winnerId = match.participantB?.id;
      } else {
        winnerId = closestTo === "A" ? match.participantA?.id : match.participantB?.id;
      }

      if (!winnerId) {
        toast.error("Tidak dapat menentukan pemenang");
        setSaving(false);
        return;
      }

      const res = await fetchApi("/admin/rankings/shootoff", {
        method: "POST",
        body: JSON.stringify({
          categoryId,
          tahap: "ADUAN",
          matchId: match.matchId,
          shootoffScoreA: scoreA.split(" ")[0],
          shootoffScoreB: scoreB.split(" ")[0],
          shootoffClosest: closestTo,
          winnerId,
        }),
      });

      if (res.success) {
        toast.success("Hasil Shoot-Off Aduan berhasil disimpan");
        await loadShootoffs("ADUAN", activeRound);
        if (onSaved) onSaved();
      } else {
        toast.error(res.message || "Gagal menyimpan hasil Shoot-Off Aduan");
      }
    } catch {
      toast.error("Terjadi kesalahan jaringan saat menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById("shootoff-print-area")?.innerHTML;
    if (!printContent) {
      window.print();
      return;
    }

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow?.document;
    if (!iframeDoc) {
      window.print();
      return;
    }

    const styles = Array.from(document.querySelectorAll("style, link[rel='stylesheet']"))
      .map((tag) => tag.outerHTML)
      .join("\n");

    iframeDoc.open();
    iframeDoc.write(`
      <html>
        <head>
          <title>Cetak Formulir Shoot-Off</title>
          ${styles}
          <style>
            @media print {
              body { background: white; margin: 0; padding: 0; }
              @page { margin: 15mm; }
              .page-break { break-before: page !important; page-break-before: always !important; display: block; width: 100%; height: 1px; }
            }
          </style>
        </head>
        <body class="bg-white text-black font-sans text-sm">
          ${printContent}
        </body>
      </html>
    `);
    iframeDoc.close();

    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 500);
  };

  if (!isOpen) return null;

  const minRank = availableRanks[0] ?? 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl print:hidden">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Manajemen Shoot-Off (SO) {activeTahap === "ELIMINASI" ? "Eliminasi" : activeTahap === "ADUAN" ? "Aduan" : "Kualifikasi"}
              </h2>
              <p className="text-xs text-amber-100 font-medium print:hidden">
                {categoryName} &bull; Penentuan Peringkat Definitif Babak {activeTahap === "ELIMINASI" ? "Eliminasi" : activeTahap === "ADUAN" ? "Aduan" : "Kualifikasi"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition print:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tahap Switcher Tabs */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-300 shadow-xs print:hidden">
            <button
              type="button"
              onClick={() => {
                setActiveTahap("KUALIFIKASI");
                setSelectedGroupIdx(0);
              }}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTahap === "KUALIFIKASI"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>SO Kualifikasi</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTahap("ELIMINASI");
                setSelectedGroupIdx(0);
              }}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTahap === "ELIMINASI"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>SO Eliminasi</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTahap("ADUAN")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTahap === "ADUAN"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>⚔️ SO Aduan (Bagan)</span>
            </button>
          </div>

          <div className="text-xs text-slate-600 font-medium print:hidden">
            Tahap Aktif: <strong className="text-slate-900 font-bold">{activeTahap}</strong> &bull;{" "}
            <span>{activeTahap === "ADUAN" ? aduanMatches.length : tiedGroups.length} Kasus Seri Terdeteksi</span>
          </div>
        </div>

        {activeTahap === "ADUAN" && (
          <div className="px-4 sm:px-5 py-2 bg-slate-50 border-b border-slate-200 flex gap-2 overflow-x-auto print:hidden">
            {[
              { id: "r16", label: "🏹 Babak 1/8 (16 Besar)" },
              { id: "r8", label: "⚔️ Quarter Final (1/4)" },
              { id: "r4", label: "🥉 Semi Final (1/2)" },
              { id: "final", label: "🏆 Final & Juara 3" }
            ].map(r => (
              <button
                key={r.id}
                onClick={() => setActiveRound(r.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                  activeRound === r.id
                    ? "bg-rose-100 text-rose-700 border border-rose-300"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 print:hidden">
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-sm animate-pulse">
              Memindai klasemen {activeTahap.toLowerCase()} dan mendeteksi skor identik...
            </div>
          ) : activeTahap === "ADUAN" ? (
            aduanMatches.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-base">
                  Tidak Ada Nilai Seri di Babak Aduan ({activeRound})
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Semua match pada babak aduan ini telah memiliki pemenang definitif.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {aduanMatches.map((m: any, idx: number) => {
                  const hasWinner = Boolean(m.winnerId);
                  const isWinnerA = m.winnerId === m.participantA?.id;
                  const isWinnerB = m.winnerId === m.participantB?.id;

                  // Local state for this match
                  // Ideally we would manage this in the parent component state or use a child component,
                  // but to keep it simple and contained in the modal, we can initialize it from the match data
                  // if it exists, otherwise default. In React, mapping inputs without distinct states can be tricky.
                  // For a quick fix, we can rely on standard HTML forms or controlled inputs using a generic state map.
                  // Since we already have a handleSaveAduanMatch, let's just make it a form and read from DOM, or create a generic state map for Aduan scores.
                  // For this implementation, I will just render an inner component.
                  
                  return (
                    <AduanMatchCard 
                      key={m.matchId || idx}
                      match={m}
                      SCORE_OPTIONS={SCORE_OPTIONS}
                      onSave={handleSaveAduanMatch}
                      saving={saving}
                    />
                  );
                })}
              </div>
            )
          ) : tiedGroups.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">
                Tidak Ada Nilai Seri di Babak {activeTahap === "ELIMINASI" ? "Eliminasi" : "Kualifikasi"}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Seluruh peringkat pada babak {activeTahap === "ELIMINASI" ? "Eliminasi" : "Kualifikasi"} kategori ini telah terurut definitif (tidak ada total skor dan tie-break yang identik).
              </p>
            </div>
          ) : (
            <>
              {/* Group Selector if multiple tied ranks exist */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Pilih Kelompok Atlet Seri ({tiedGroups.length} Kasus Ditemukan):
                </label>
                <div className="flex flex-wrap gap-2">
                  {tiedGroups.map((grp, idx) => {
                    const isGroupDone = grp.every((it: any) => it.isShootoffDone);
                    const firstR = grp[0]?.rank;
                    const lastR = grp[grp.length - 1]?.rank;

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedGroupIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                          selectedGroupIdx === idx
                            ? "bg-amber-50 text-amber-900 border-amber-400 ring-2 ring-amber-400 shadow-sm"
                            : isGroupDone
                            ? "bg-emerald-50/70 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isGroupDone ? (
                          <span className="text-emerald-600 font-bold">✓</span>
                        ) : (
                          <span className="text-amber-500 font-bold">⚠️</span>
                        )}
                        <span>
                          Rank {firstR} - {lastR} ({grp.length} Atlet)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tied Rank Info Card */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start justify-between gap-3 text-xs text-amber-900 shadow-xs">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Skor Identik Terdeteksi:</strong> Total Skor{" "}
                    <strong>{currentGroup[0]?.totalSkor || 0}</strong> (Jml +: {currentGroup[0]?.jmlPlus || 0}, 6:{" "}
                    {currentGroup[0]?.jml6 || 0}, 5: {currentGroup[0]?.jml5 || 0}).
                    <br />
                    Terdapat <strong>{currentGroup.length} atlet</strong> yang memperebutkan peringkat{" "}
                    <strong>Rank {availableRanks.join(", Rank ")}</strong>.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => autoAssignRanks(scores, closest)}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-200/80 hover:bg-amber-300 text-amber-950 font-bold rounded-lg transition border border-amber-300 text-[11px]"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Hitung Otomatis</span>
                </button>
              </div>

              {/* Multi-Athlete Cards Grid (2, 3, 4 atau N atlet) */}
              <div className={`grid gap-3.5 ${
                currentGroup.length >= 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"
              }`}>
                {currentGroup.map((athlete: any, idx: number) => {
                  const pId = athlete.participantId;
                  const myRank = assignedRanks[pId] ?? athlete.rank;
                  const isTopRank = myRank === minRank;
                  const isClose = Boolean(closest[pId]);

                  return (
                    <div
                      key={pId}
                      className={`p-3.5 rounded-xl border-2 transition flex flex-col justify-between ${
                        isTopRank
                          ? "border-emerald-500 bg-emerald-50/40 shadow-sm"
                          : "border-slate-200 bg-slate-50/80"
                      }`}
                    >
                      <div>
                        {/* Card Header */}
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                            Atlet #{idx + 1} &bull; Awal: #{athlete.rank}
                          </span>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                              isTopRank
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                                : "bg-white text-slate-700 border-slate-300"
                            }`}
                          >
                            Rank Definitif: #{myRank}
                          </span>
                        </div>

                        {/* Athlete Info */}
                        <div className="font-bold text-slate-900 text-sm leading-snug">
                          {athlete.participantName}
                        </div>
                        <div className="text-xs text-slate-500 truncate mb-3">
                          {athlete.kontingen} &bull; <span className="font-mono text-[11px]">{athlete.uniqueId}</span>
                        </div>

                        {/* Nilai Panah SO */}
                        <div className="space-y-1 mb-2.5">
                          <label className="text-[11px] font-bold text-slate-700 block">
                            Nilai Panah Shoot-Off:
                          </label>
                          <select
                            value={scores[pId] || "0 (M)"}
                            onChange={(e) => handleScoreChange(pId, e.target.value)}
                            className="w-full text-xs font-bold p-2 rounded-lg border border-slate-300 bg-white text-slate-900 shadow-xs focus:ring-2 focus:ring-amber-500"
                          >
                            {SCORE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt} className="bg-white text-slate-900">
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Closest to Center Checkbox */}
                        <label className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium cursor-pointer transition select-none mb-3 ${
                          isClose
                            ? "bg-amber-100/70 border-amber-300 text-amber-950 font-bold"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}>
                          <input
                            type="checkbox"
                            checked={isClose}
                            onChange={() => handleClosestToggle(pId)}
                            className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                          />
                          <span>🎯 Panah Terdekat ke Pusat</span>
                        </label>
                      </div>

                      {/* Manual Rank Assignment Dropdown */}
                      <div className="pt-2.5 border-t border-slate-200">
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1 flex items-center justify-between">
                          <span>Ubah Peringkat Definitif:</span>
                          <ArrowDownUp className="w-3 h-3 text-slate-400" />
                        </label>
                        <select
                          value={myRank}
                          onChange={(e) => handleManualRankChange(pId, Number(e.target.value))}
                          className="w-full text-xs font-bold p-1.5 rounded-md border border-slate-300 bg-white text-slate-800"
                        >
                          {availableRanks.map((r) => (
                            <option key={r} value={r}>
                              Peringkat {r} {r === minRank ? "(Juara SO)" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Notes */}
              <div className="pt-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Catatan Tambahan Wasit (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Misal: Keputusan Wasit Lapangan Berdasarkan Pengukuran Jarak Terdekat"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 text-black"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between print:hidden">
          <button
            onClick={handlePrint}
            type="button"
            className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition shadow-xs"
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
            {activeTahap !== "ADUAN" && tiedGroups.length > 0 && (
              <button
                onClick={handleSaveShootoff}
                disabled={saving}
                type="button"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50 active:scale-95"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{saving ? "Menyimpan..." : "Simpan & Kunci Ranking"}</span>
              </button>
            )}
          </div>
        </div>
        
        {/* Print Area */}
        <div id="shootoff-print-area" className="hidden print:block bg-white text-black font-sans text-sm">
          
          {activeTahap === "ADUAN" ? (
            <div className="p-8">
              <div className="text-center mb-6 border-b-2 border-black pb-4">
                <h1 className="text-xl font-bold uppercase">FORMULIR SHOOT-OFF / TIE-BREAK RESMI</h1>
                <p className="text-sm font-semibold uppercase">INDONESIA HORSEBOW COMPETITION 2026</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-6 text-sm font-semibold">
                <div>
                  <p>KATEGATEGORI: <span className="font-normal">{categoryName}</span></p>
                  <p>BABAK/TAHAP: <span className="font-normal">ADUAN ({activeRound})</span></p>
                </div>
                <div>
                  <p>TANGGAL: <span className="font-normal">___________________________</span></p>
                  <p>GELOMBANG / BANTALAN: <span className="font-normal">___________________________</span></p>
                </div>
              </div>

              <table className="w-full border-collapse border border-black text-xs mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black p-2">No</th>
                    <th className="border border-black p-2">Atlet A vs Atlet B</th>
                    <th className="border border-black p-2">Skor Reguler A|B</th>
                    <th className="border border-black p-2">Nilai Panah SO A|B</th>
                    <th className="border border-black p-2">Closest (A/B)</th>
                    <th className="border border-black p-2">Pemenang</th>
                  </tr>
                </thead>
                <tbody>
                  {aduanMatches.map((m: any, i: number) => (
                    <tr key={m.matchId || i}>
                      <td className="border border-black p-2 text-center">{i + 1}</td>
                      <td className="border border-black p-2">
                        <div className="font-bold">A: {m.participantA?.name || "Target A"}</div>
                        <div className="font-bold mt-1 border-t border-dashed border-gray-400 pt-1">B: {m.participantB?.name || "Target B"}</div>
                      </td>
                      <td className="border border-black p-2 text-center font-mono">
                        <div>{m.scoreA}</div>
                        <div className="mt-1 border-t border-dashed border-gray-400 pt-1">{m.scoreB}</div>
                      </td>
                      <td className="border border-black p-2 text-center">
                        <div className="h-4"></div>
                        <div className="mt-1 border-t border-dashed border-gray-400 pt-1 h-4"></div>
                      </td>
                      <td className="border border-black p-2 text-center"></td>
                      <td className="border border-black p-2 text-center"></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-3 gap-8 text-center mt-12 text-sm">
                <div>
                  <p className="mb-16">Wasit Lapangan,</p>
                  <p className="font-bold underline">(_________________________)</p>
                </div>
                <div>
                  <p className="mb-16">Technical Delegate,</p>
                  <p className="font-bold underline">(_________________________)</p>
                </div>
                <div>
                  <p className="mb-16">Panitia Penyelenggara,</p>
                  <p className="font-bold underline">(_________________________)</p>
                </div>
              </div>
            </div>
          ) : (
            tiedGroups.map((group: any[], groupIdx: number) => (
              <div key={groupIdx} className={`p-8 ${groupIdx > 0 ? "page-break" : ""}`}>
                <div className="text-center mb-6 border-b-2 border-black pb-4">
                  <h1 className="text-xl font-bold uppercase">FORMULIR SHOOT-OFF / TIE-BREAK RESMI</h1>
                  <p className="text-sm font-semibold uppercase">INDONESIA HORSEBOW COMPETITION 2026</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6 text-sm font-semibold">
                  <div>
                    <p>KATEGORI: <span className="font-normal">{categoryName}</span></p>
                    <p>BABAK/TAHAP: <span className="font-normal">{activeTahap}</span></p>
                  </div>
                  <div>
                    <p>TANGGAL: <span className="font-normal">___________________________</span></p>
                    <p>GELOMBANG / BANTALAN: <span className="font-normal">___________________________</span></p>
                  </div>
                </div>

                <table className="w-full border-collapse border border-black text-xs mb-8">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-black p-2">No</th>
                      <th className="border border-black p-2">Nama Atlet</th>
                      <th className="border border-black p-2">ID</th>
                      <th className="border border-black p-2">Kontingen</th>
                      <th className="border border-black p-2">Skor Reguler</th>
                      <th className="border border-black p-2">Nilai Panah SO</th>
                      <th className="border border-black p-2">Closest to Center (✓/✗)</th>
                      <th className="border border-black p-2">Rank Definitif</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.map((a: any, i: number) => (
                      <tr key={a.participantId || i}>
                        <td className="border border-black p-2 text-center">{i + 1}</td>
                        <td className="border border-black p-2 font-bold">{a.participantName}</td>
                        <td className="border border-black p-2 text-center font-mono">{a.uniqueId}</td>
                        <td className="border border-black p-2">{a.kontingen}</td>
                        <td className="border border-black p-2 text-center">{a.totalSkor}</td>
                        <td className="border border-black p-2 text-center"></td>
                        <td className="border border-black p-2 text-center"></td>
                        <td className="border border-black p-2 text-center"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="grid grid-cols-3 gap-8 text-center mt-12 text-sm">
                  <div>
                    <p className="mb-16">Wasit Lapangan,</p>
                    <p className="font-bold underline">(_________________________)</p>
                  </div>
                  <div>
                    <p className="mb-16">Technical Delegate,</p>
                    <p className="font-bold underline">(_________________________)</p>
                  </div>
                  <div>
                    <p className="mb-16">Panitia Penyelenggara,</p>
                    <p className="font-bold underline">(_________________________)</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// Inner Component for Aduan Match State
function AduanMatchCard({ match, SCORE_OPTIONS, onSave, saving }: { match: any, SCORE_OPTIONS: string[], onSave: any, saving: boolean }) {
  const [scoreA, setScoreA] = useState(match.shootoffScoreA || "0 (M)");
  const [scoreB, setScoreB] = useState(match.shootoffScoreB || "0 (M)");
  const [closest, setClosest] = useState<"A" | "B" | null>(match.shootoffClosest || null);
  
  const hasWinner = Boolean(match.winnerId);
  const isWinnerA = match.winnerId === match.participantA?.id;
  const isWinnerB = match.winnerId === match.participantB?.id;

  return (
    <div className={`p-4 rounded-xl border-2 transition ${
      hasWinner 
        ? "border-emerald-500/50 bg-emerald-50/30" 
        : "border-slate-200 bg-white shadow-sm"
    }`}>
      {/* Match Header */}
      <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-slate-800 text-white px-2 py-0.5 rounded">
            Match #{match.matchNumber}
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            Bantalan {match.bantalan} &bull; Gel {match.gelombang}
          </span>
        </div>
        {hasWinner && (
          <div className="flex items-center gap-1 text-emerald-600 bg-emerald-100 px-2 py-1 rounded text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Terkonfirmasi</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Target A */}
        <div className={`p-3 rounded-lg border ${hasWinner && isWinnerA ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200">
              TARGET A
            </span>
            {hasWinner && isWinnerA && (
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Pemenang</span>
            )}
          </div>
          <div className="font-bold text-sm text-slate-900 truncate">
            {match.participantA?.name || "Peserta A"}
          </div>
          <div className="text-xs text-slate-500 truncate mb-3">
            {match.participantA?.kontingen || "-"}
          </div>
          <div className="flex items-center justify-between bg-slate-50 p-2 rounded border border-slate-100 mb-3">
            <span className="text-xs text-slate-600 font-medium">Skor Reguler:</span>
            <span className="font-mono font-bold text-sm">{match.scoreA}</span>
          </div>
          
          <div className="space-y-1 mb-2">
            <label className="text-[11px] font-bold text-slate-700 block">Nilai Panah SO:</label>
            <select
              value={scoreA}
              onChange={(e) => setScoreA(e.target.value)}
              disabled={hasWinner}
              className="w-full text-xs font-bold p-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-amber-500 disabled:opacity-70 disabled:bg-slate-100"
            >
              {SCORE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <label className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium cursor-pointer transition select-none ${
            closest === "A"
              ? "bg-amber-100/70 border-amber-300 text-amber-950 font-bold"
              : "bg-white border-slate-200 text-slate-600"
          } ${hasWinner ? "opacity-70 pointer-events-none" : "hover:bg-slate-50"}`}>
            <input
              type="radio"
              name={`closest_${match.matchId}`}
              checked={closest === "A"}
              onChange={() => setClosest("A")}
              disabled={hasWinner}
              className="rounded-full text-amber-600 focus:ring-amber-500 w-4 h-4"
            />
            <span>🎯 Closest to Center</span>
          </label>
        </div>

        {/* Target B */}
        <div className={`p-3 rounded-lg border ${hasWinner && isWinnerB ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">
              TARGET B
            </span>
            {hasWinner && isWinnerB && (
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Pemenang</span>
            )}
          </div>
          <div className="font-bold text-sm text-slate-900 truncate">
            {match.participantB?.name || "Peserta B"}
          </div>
          <div className="text-xs text-slate-500 truncate mb-3">
            {match.participantB?.kontingen || "-"}
          </div>
          <div className="flex items-center justify-between bg-slate-50 p-2 rounded border border-slate-100 mb-3">
            <span className="text-xs text-slate-600 font-medium">Skor Reguler:</span>
            <span className="font-mono font-bold text-sm">{match.scoreB}</span>
          </div>
          
          <div className="space-y-1 mb-2">
            <label className="text-[11px] font-bold text-slate-700 block">Nilai Panah SO:</label>
            <select
              value={scoreB}
              onChange={(e) => setScoreB(e.target.value)}
              disabled={hasWinner}
              className="w-full text-xs font-bold p-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-amber-500 disabled:opacity-70 disabled:bg-slate-100"
            >
              {SCORE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <label className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium cursor-pointer transition select-none ${
            closest === "B"
              ? "bg-amber-100/70 border-amber-300 text-amber-950 font-bold"
              : "bg-white border-slate-200 text-slate-600"
          } ${hasWinner ? "opacity-70 pointer-events-none" : "hover:bg-slate-50"}`}>
            <input
              type="radio"
              name={`closest_${match.matchId}`}
              checked={closest === "B"}
              onChange={() => setClosest("B")}
              disabled={hasWinner}
              className="rounded-full text-amber-600 focus:ring-amber-500 w-4 h-4"
            />
            <span>🎯 Closest to Center</span>
          </label>
        </div>
      </div>

      {/* Action */}
      {!hasWinner && (
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onSave(match, scoreA, scoreB, closest)}
            disabled={saving || (!closest && (scoreA === scoreB))}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-sm transition disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Simpan Hasil Match #{match.matchNumber}</span>
          </button>
        </div>
      )}
    </div>
  );
}
