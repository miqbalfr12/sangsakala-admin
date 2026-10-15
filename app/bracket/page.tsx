"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import {
  Trophy,
  RefreshCw,
  Swords,
  Lock,
  Unlock,
  Medal,
  ChevronRight,
  GitBranch,
} from "lucide-react";
import { toast } from "sonner";
import { sortCategoriesCanonical } from "@/lib/categoryOrder";

export default function BracketPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [rankings, setRankings] = useState<any[]>([]);
  const [sourceStage, setSourceStage] = useState<"ELIMINASI" | "KUALIFIKASI">("ELIMINASI");
  const [quota, setQuota] = useState(16);
  const [loading, setLoading] = useState(false);
  const [togglingStage, setTogglingStage] = useState<string | null>(null);
  const [activeTabRound, setActiveTabRound] = useState<"all" | "r8" | "r4" | "r2" | "final">("all");

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stages");
      if (res.success && res.categories) {
        const isOfficialCategory = (c: any) =>
          Boolean(c.isOfficial) ||
          c.slug === "official" ||
          c.name?.toLowerCase().includes("official");

        const compCats = sortCategoriesCanonical(
          res.categories.filter((c: any) => !isOfficialCategory(c))
        );
        setCategories(compCats);
        if (!selectedCatId && compCats.length > 0) {
          setSelectedCatId(compCats[0].id);
        }
      }
    } catch {
      toast.error("Gagal memuat kategori");
    }
  };

  const activeCat = categories.find((c) => c.id === selectedCatId);

  // Sync default quota when active category changes
  useEffect(() => {
    if (activeCat?.quotaAduan) {
      setQuota(activeCat.quotaAduan);
    }
  }, [activeCat]);

  const handleToggleStage = async (field: "showEliminasi" | "showAduan") => {
    if (!activeCat) return;
    const currentVal = Boolean(activeCat[field]);
    const newVal = !currentVal;
    const key = `${activeCat.id}-${field}`;
    setTogglingStage(key);

    // Optimistic UI
    setCategories((prev) =>
      prev.map((c) => (c.id === activeCat.id ? { ...c, [field]: newVal } : c))
    );

    try {
      const res = await fetchApi(`/admin/stages/${activeCat.id}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: newVal }),
      });

      if (res.success) {
        const fieldName = field === "showEliminasi" ? "Eliminasi" : "Aduan (Bagan)";
        toast.success(`${fieldName} ${newVal ? "DIBUKA 🔓" : "DIKUNCI 🔒"} untuk ${activeCat.name}`);
      } else {
        // Rollback
        setCategories((prev) =>
          prev.map((c) => (c.id === activeCat.id ? { ...c, [field]: currentVal } : c))
        );
        toast.error(res.message || "Gagal mengubah status stage");
      }
    } catch {
      setCategories((prev) =>
        prev.map((c) => (c.id === activeCat.id ? { ...c, [field]: currentVal } : c))
      );
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setTogglingStage(null);
    }
  };

  const loadRankings = async () => {
    if (!selectedCatId) return;
    setLoading(true);
    try {
      // Ambil ranking sesuai sourceStage yang dipilih
      const res = await fetchApi(`/scores/rankings/${selectedCatId}?tahap=${sourceStage}`);
      if (res.success && res.rankings && res.rankings.length > 0) {
        setRankings(res.rankings);
      } else if (sourceStage === "ELIMINASI") {
        // Jika tahap eliminasi belum ada skor, otomatis coba cek kualifikasi
        const resKual = await fetchApi(`/scores/rankings/${selectedCatId}?tahap=KUALIFIKASI`);
        if (resKual.success && resKual.rankings && resKual.rankings.length > 0) {
          setRankings(resKual.rankings);
          setSourceStage("KUALIFIKASI");
          toast.info("Memuat peringkat dari Kualifikasi (tahap Eliminasi belum ada skor)");
        } else {
          setRankings([]);
        }
      } else {
        setRankings([]);
      }
    } catch {
      toast.error("Gagal memuat data klasemen");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedCatId) {
      loadRankings();
    }
  }, [selectedCatId, sourceStage]);

  // Atlet Lolos sesuai Kuota Bagan (misal 16 Atlet)
  const qualifiedAthletes = rankings.slice(0, quota);

  // Generate Seeding Matchups Babak 1/8 (Standard International Archery Bracket)
  // Bagan Atas: M1 (1 vs 16), M2 (8 vs 9), M3 (4 vs 13), M4 (5 vs 12)
  // Bagan Bawah: M5 (2 vs 15), M6 (7 vs 10), M7 (3 vs 14), M8 (6 vs 11)
  const pairings16 = [
    { matchNumber: 1, seedA: 1, seedB: 16, round: "Babak 1/8", nextMatch: "QF 1", half: "Atas" },
    { matchNumber: 2, seedA: 8, seedB: 9, round: "Babak 1/8", nextMatch: "QF 1", half: "Atas" },
    { matchNumber: 3, seedA: 4, seedB: 13, round: "Babak 1/8", nextMatch: "QF 2", half: "Atas" },
    { matchNumber: 4, seedA: 5, seedB: 12, round: "Babak 1/8", nextMatch: "QF 2", half: "Atas" },
    { matchNumber: 5, seedA: 2, seedB: 15, round: "Babak 1/8", nextMatch: "QF 3", half: "Bawah" },
    { matchNumber: 6, seedA: 7, seedB: 10, round: "Babak 1/8", nextMatch: "QF 3", half: "Bawah" },
    { matchNumber: 7, seedA: 3, seedB: 14, round: "Babak 1/8", nextMatch: "QF 4", half: "Bawah" },
    { matchNumber: 8, seedA: 6, seedB: 11, round: "Babak 1/8", nextMatch: "QF 4", half: "Bawah" },
  ];

  const matchupsR8 = pairings16.map((p) => {
    const athleteA = qualifiedAthletes[p.seedA - 1] || null;
    const athleteB = qualifiedAthletes[p.seedB - 1] || null;
    return {
      ...p,
      athleteA: athleteA
        ? { seed: p.seedA, name: athleteA.nama, kontingen: athleteA.kontingen, score: athleteA.totalSkor }
        : { seed: p.seedA, name: "BYE", kontingen: "-", score: "-" },
      athleteB: athleteB
        ? { seed: p.seedB, name: athleteB.name || athleteB.nama, kontingen: athleteB.kontingen, score: athleteB.totalSkor }
        : { seed: p.seedB, name: "BYE", kontingen: "-", score: "-" },
    };
  });

  // Babak Quarter Final (1/4)
  const matchupsQF = [
    { matchNumber: 9, label: "QF 1", sourceA: "Pemenang M1 (1 vs 16)", sourceB: "Pemenang M2 (8 vs 9)", nextMatch: "SF 1", half: "Atas" },
    { matchNumber: 10, label: "QF 2", sourceA: "Pemenang M3 (4 vs 13)", sourceB: "Pemenang M4 (5 vs 12)", nextMatch: "SF 1", half: "Atas" },
    { matchNumber: 11, label: "QF 3", sourceA: "Pemenang M5 (2 vs 15)", sourceB: "Pemenang M6 (7 vs 10)", nextMatch: "SF 2", half: "Bawah" },
    { matchNumber: 12, label: "QF 4", sourceA: "Pemenang M7 (3 vs 14)", sourceB: "Pemenang M8 (6 vs 11)", nextMatch: "SF 2", half: "Bawah" },
  ];

  // Babak Semi Final (1/2)
  const matchupsSF = [
    { matchNumber: 13, label: "SF 1 (Bagan Atas)", sourceA: "Pemenang QF 1", sourceB: "Pemenang QF 2", desc: "Pemenang (1 vs 16 / 8 vs 9) vs Pemenang (4 vs 13 / 5 vs 12)" },
    { matchNumber: 14, label: "SF 2 (Bagan Bawah)", sourceA: "Pemenang QF 3", sourceB: "Pemenang QF 4", desc: "Pemenang (2 vs 15 / 7 vs 10) vs Pemenang (3 vs 14 / 6 vs 11)" },
  ];

  // Babak Final & Juara 3
  const matchupsFinal = [
    {
      matchNumber: 15,
      label: "Perebutan Juara 3 (Bronze Medal)",
      badge: "🥉 Medali Perunggu & Juara 4",
      sourceA: "Kalah SF 1",
      sourceB: "Kalah SF 2",
      borderCls: "border-amber-700/60 bg-amber-950/20",
      badgeCls: "bg-amber-700/30 text-amber-300 border-amber-600/40",
    },
    {
      matchNumber: 16,
      label: "GRAND FINAL (Gold & Silver Medal)",
      badge: "🥇 Medali Emas & 🥈 Perak",
      sourceA: "Pemenang SF 1",
      sourceB: "Pemenang SF 2",
      borderCls: "border-amber-500/80 bg-amber-950/30 shadow-lg shadow-amber-950/40",
      badgeCls: "bg-amber-500/30 text-amber-200 border-amber-400/50 font-bold",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Bagan Aduan & Eliminasi</span>
            <span className="text-xs bg-red-600/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded font-mono font-normal">
              Bracket Manager
            </span>
          </h1>
          <p className="text-sm text-slate-400">
            Penetapan kuota kelolosan, pohon pertandingan sistem gugur head-to-head, dan kontrol stage live score
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Selector */}
          <select
            value={selectedCatId}
            onChange={(e) => setSelectedCatId(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-red-500 cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Ranking Source Selector */}
          <select
            value={sourceStage}
            onChange={(e) => setSourceStage(e.target.value as any)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            title="Pilih Sumber Peringkat untuk Seeding Aduan"
          >
            <option value="ELIMINASI">Sumber Seed: Tahap Eliminasi</option>
            <option value="KUALIFIKASI">Sumber Seed: Tahap Kualifikasi</option>
          </select>

          {/* Bracket Quota Selector */}
          <select
            value={quota}
            onChange={(e) => setQuota(parseInt(e.target.value) || 16)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value={32}>32 Besar (Babak 1/16)</option>
            <option value={16}>16 Besar (Babak 1/8)</option>
            <option value={8}>8 Besar (Quarter Final)</option>
            <option value={4}>4 Besar (Semifinal)</option>
            <option value={2}>2 Besar (Final Langsung)</option>
          </select>

          <button
            onClick={loadRankings}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Overview Status Banner & Live Stage Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-slate-400">
              Atlet Lolos ke Bagan:{" "}
              <strong className="text-white font-mono">{qualifiedAthletes.length} / {quota} Atlet</strong>
              <span className="ml-1 text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">
                (dari {sourceStage})
              </span>
            </span>
          </div>

          {/* DYNAMIC ADUAN FORMAT DARI SETTING DATABASE */}
          <div className="text-slate-400 hidden sm:flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 text-blue-400" />
            <span>Format Aduan:</span>
            <strong className="text-slate-200 font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
              {activeCat?.rambahanAduan || 2} Rambahan @ {activeCat?.arrowAduan || 6} Arrow ({activeCat?.penilaianAduan || "Akumulasi Total Skor"})
            </strong>
          </div>
        </div>

        {/* Quick Stage Controls for This Category */}
        <div className="flex items-center gap-2">
          <span className="text-slate-500 font-semibold mr-1">Status Live Score:</span>

          {/* Toggle Eliminasi */}
          <button
            onClick={() => handleToggleStage("showEliminasi")}
            disabled={togglingStage === `${activeCat?.id}-showEliminasi`}
            className={`px-3 py-1.5 rounded-lg font-bold border transition-all flex items-center gap-1.5 text-xs shadow-sm cursor-pointer ${
              activeCat?.showEliminasi
                ? "bg-amber-600/20 border-amber-500/60 text-amber-300 hover:bg-amber-600/30"
                : "bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600"
            }`}
            title="Klik untuk membuka/mengunci tab Eliminasi kategori ini di Score Viewer"
          >
            <Swords className="w-3.5 h-3.5 text-amber-400" />
            <span>Eliminasi:</span>
            {activeCat?.showEliminasi ? (
              <span className="text-emerald-400 flex items-center gap-0.5"><Unlock className="w-3 h-3" /> Buka</span>
            ) : (
              <span className="text-slate-500 flex items-center gap-0.5"><Lock className="w-3 h-3" /> Gembok</span>
            )}
          </button>

          {/* Toggle Aduan */}
          <button
            onClick={() => handleToggleStage("showAduan")}
            disabled={togglingStage === `${activeCat?.id}-showAduan`}
            className={`px-3 py-1.5 rounded-lg font-bold border transition-all flex items-center gap-1.5 text-xs shadow-sm cursor-pointer ${
              activeCat?.showAduan
                ? "bg-blue-600/20 border-blue-500/60 text-blue-300 hover:bg-blue-600/30"
                : "bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600"
            }`}
            title="Klik untuk membuka/mengunci tab Aduan (Bagan) kategori ini di Score Viewer"
          >
            <Trophy className="w-3.5 h-3.5 text-blue-400" />
            <span>Aduan:</span>
            {activeCat?.showAduan ? (
              <span className="text-emerald-400 flex items-center gap-0.5"><Unlock className="w-3 h-3" /> Buka</span>
            ) : (
              <span className="text-slate-500 flex items-center gap-0.5"><Lock className="w-3 h-3" /> Gembok</span>
            )}
          </button>
        </div>
      </div>

      {/* Round Filter Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1.5 text-xs">
        <button
          onClick={() => setActiveTabRound("all")}
          className={`px-3.5 py-1.5 rounded-lg font-medium transition-all ${
            activeTabRound === "all" ? "bg-slate-800 text-white font-bold" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Semua Babak (Alur Lengkap)
        </button>
        <button
          onClick={() => setActiveTabRound("r8")}
          className={`px-3.5 py-1.5 rounded-lg font-medium transition-all ${
            activeTabRound === "r8" ? "bg-red-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          1. Babak 1/8 (16 Besar)
        </button>
        <button
          onClick={() => setActiveTabRound("r4")}
          className={`px-3.5 py-1.5 rounded-lg font-medium transition-all ${
            activeTabRound === "r4" ? "bg-amber-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          2. Quarter Final (1/4)
        </button>
        <button
          onClick={() => setActiveTabRound("r2")}
          className={`px-3.5 py-1.5 rounded-lg font-medium transition-all ${
            activeTabRound === "r2" ? "bg-blue-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          3. Semi Final (1/2)
        </button>
        <button
          onClick={() => setActiveTabRound("final")}
          className={`px-3.5 py-1.5 rounded-lg font-medium transition-all ${
            activeTabRound === "final" ? "bg-emerald-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          4. Final & Juara 3 (Perebutan Medali)
        </button>
      </div>

      {/* Visual Tournament Bracket */}
      <div className="space-y-8">
        {/* ======================================================== */}
        {/* BABAK 1/8 (16 BESAR) */}
        {/* ======================================================== */}
        {(activeTabRound === "all" || activeTabRound === "r8") && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
              <div className="flex items-center gap-2">
                <Swords className="w-5 h-5 text-red-500" />
                <h2 className="font-bold text-white text-base">
                  1. Babak 1/8 (16 Besar: Head-to-Head)
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">8 Pertandingan (Match 1 - 8)</span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-500 text-xs">Memuat bagan pertandingan...</div>
            ) : qualifiedAthletes.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                Belum ada atlet yang menyelesaikan babak kualifikasi / eliminasi untuk kategori ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {matchupsR8.map((m) => (
                  <div
                    key={m.matchNumber}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-inner hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                      <span className="text-xs font-bold text-red-400 uppercase tracking-wider">
                        Match {m.matchNumber} ({m.half})
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <span>Lolos ke</span>
                        <strong>{m.nextMatch}</strong>
                      </span>
                    </div>

                    <div className="space-y-2">
                      {/* Athlete A */}
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded bg-slate-800 text-slate-200 font-mono font-bold text-xs flex items-center justify-center flex-shrink-0 border border-slate-700">
                            #{m.athleteA.seed}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {m.athleteA.name}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">{m.athleteA.kontingen}</p>
                          </div>
                        </div>
                      </div>

                      <div className="text-center text-[10px] font-bold text-slate-600 uppercase">VS</div>

                      {/* Athlete B */}
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded bg-slate-800 text-slate-200 font-mono font-bold text-xs flex items-center justify-center flex-shrink-0 border border-slate-700">
                            #{m.athleteB.seed}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {m.athleteB.name}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">{m.athleteB.kontingen}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* BABAK QUARTER FINAL (1/4) */}
        {/* ======================================================== */}
        {(activeTabRound === "all" || activeTabRound === "r4") && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
              <div className="flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-amber-500" />
                <h2 className="font-bold text-white text-base">
                  2. Babak Quarter Final (Perempat Final: 1/4)
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">4 Pertandingan (Match 9 - 12)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {matchupsQF.map((qf) => (
                <div
                  key={qf.matchNumber}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-inner"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                    <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                      {qf.label} ({qf.half})
                    </span>
                    <span className="text-[10px] font-mono text-blue-400 bg-blue-950/40 border border-blue-800/40 px-1.5 py-0.5 rounded">
                      Lolos ke {qf.nextMatch}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-slate-300 font-medium">
                      <span className="text-slate-500 text-[10px] block">Slot Atas:</span>
                      <span className="text-white font-semibold">{qf.sourceA}</span>
                    </div>

                    <div className="text-center text-[10px] font-bold text-slate-600 uppercase">VS</div>

                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-slate-300 font-medium">
                      <span className="text-slate-500 text-[10px] block">Slot Bawah:</span>
                      <span className="text-white font-semibold">{qf.sourceB}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* BABAK SEMI FINAL (1/2) */}
        {/* ======================================================== */}
        {(activeTabRound === "all" || activeTabRound === "r2") && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-blue-500" />
                <h2 className="font-bold text-white text-base">
                  3. Babak Semi Final (1/2)
                </h2>
              </div>
              <span className="text-xs text-slate-400 font-mono">2 Pertandingan (Match 13 - 14)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matchupsSF.map((sf) => (
                <div
                  key={sf.matchNumber}
                  className="bg-slate-950 border border-blue-900/40 rounded-xl p-5 shadow-lg shadow-blue-950/20"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-4">
                    <span className="text-sm font-bold text-blue-300">{sf.label}</span>
                    <span className="text-[10px] text-slate-400">Match #{sf.matchNumber}</span>
                  </div>

                  <p className="text-[11px] text-slate-400 mb-3 italic">{sf.desc}</p>

                  <div className="space-y-2 text-xs">
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-white font-semibold flex items-center justify-between">
                      <span>{sf.sourceA}</span>
                      <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded">Menang ➔ FINAL</span>
                    </div>

                    <div className="text-center text-[10px] font-bold text-slate-600 uppercase">VS</div>

                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-white font-semibold flex items-center justify-between">
                      <span>{sf.sourceB}</span>
                      <span className="text-[10px] text-amber-400 bg-amber-950 px-2 py-0.5 rounded">Kalah ➔ JUARA 3</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* BABAK FINAL & PEREBUTAN JUARA 3 */}
        {/* ======================================================== */}
        {(activeTabRound === "all" || activeTabRound === "final") && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
              <div className="flex items-center gap-2">
                <Medal className="w-5 h-5 text-amber-400" />
                <h2 className="font-bold text-white text-base">
                  4. Babak Perebutan Medali (Final & Juara 3)
                </h2>
              </div>
              <span className="text-xs text-amber-400 font-mono font-bold">Penentuan Juara 1, 2, 3 & 4</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matchupsFinal.map((fn) => (
                <div
                  key={fn.matchNumber}
                  className={`rounded-xl p-5 border ${fn.borderCls}`}
                >
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
                    <div>
                      <span className="text-sm font-bold text-white block">{fn.label}</span>
                      <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border mt-1 font-semibold ${fn.badgeCls}`}>
                        {fn.badge}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">Match #{fn.matchNumber}</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between">
                      <span className="text-white font-bold text-sm">{fn.sourceA}</span>
                      <span className="text-xs font-mono text-slate-400">Archery Target A</span>
                    </div>

                    <div className="text-center text-[10px] font-bold text-slate-500 uppercase">VS</div>

                    <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between">
                      <span className="text-white font-bold text-sm">{fn.sourceB}</span>
                      <span className="text-xs font-mono text-slate-400">Archery Target B</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
