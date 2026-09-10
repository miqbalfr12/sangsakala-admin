"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { GitBranch, Trophy, RefreshCw, Wand2, Swords, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";

export default function BracketPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [rankings, setRankings] = useState<any[]>([]);
  const [quota, setQuota] = useState(16);
  const [loading, setLoading] = useState(false);
  const [togglingStage, setTogglingStage] = useState<string | null>(null);

  const loadCategories = async () => {
    try {
      const res = await fetchApi("/admin/stages");
      if (res.success && res.categories) {
        const isOfficialCategory = (c: any) =>
          Boolean(c.isOfficial) ||
          c.slug === "official" ||
          c.name?.toLowerCase().includes("official");

        const compCats = res.categories.filter((c: any) => !isOfficialCategory(c));
        setCategories(compCats);
        if (!selectedCatId && compCats.length > 0) {
          setSelectedCatId(compCats[0].id);
        }
      }
    } catch (err: any) {
      toast.error("Gagal memuat kategori");
    }
  };

  const activeCat = categories.find((c) => c.id === selectedCatId);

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
    } catch (err) {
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
      const res = await fetchApi(`/scores/rankings/${selectedCatId}`);
      if (res.success) {
        setRankings(res.rankings || []);
      }
    } catch (err: any) {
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
  }, [selectedCatId]);

  // Generate Seeding Matchups (Standard Bracket 1 vs 16, 8 vs 9, etc.)
  const qualifiedAthletes = rankings.slice(0, quota);
  const matchups: any[] = [];
  if (quota === 16) {
    const pairings = [
      [1, 16],
      [8, 9],
      [5, 12],
      [4, 13],
      [3, 14],
      [6, 11],
      [7, 10],
      [2, 15],
    ];

    for (let i = 0; i < pairings.length; i++) {
      const [seedA, seedB] = pairings[i];
      const athleteA = qualifiedAthletes[seedA - 1] || null;
      const athleteB = qualifiedAthletes[seedB - 1] || null;
      matchups.push({
        matchNumber: i + 1,
        round: "Babak 1/8",
        athleteA: athleteA
          ? { seed: seedA, name: athleteA.name, kontingen: athleteA.kontingen }
          : { seed: seedA, name: "BYE", kontingen: "-" },
        athleteB: athleteB
          ? { seed: seedB, name: athleteB.name, kontingen: athleteB.kontingen }
          : { seed: seedB, name: "BYE", kontingen: "-" },
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Bagan Aduan & Eliminasi</h1>
          <p className="text-sm text-slate-400">
            Penetapan kuota kelolosan kualifikasi dan generator seeding aduan head-to-head
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedCatId}
            onChange={(e) => setSelectedCatId(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={quota}
            onChange={(e) => setQuota(parseInt(e.target.value) || 16)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200"
          >
            <option value={16}>16 Besar</option>
            <option value={32}>32 Besar</option>
            <option value={8}>8 Besar (Quarter Final)</option>
          </select>

          <button
            onClick={loadRankings}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Overview Status Banner & Live Stage Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-slate-400">
              Atlet Lolos:{" "}
              <strong className="text-white font-mono">{qualifiedAthletes.length} / {quota} Atlet</strong>
            </span>
          </div>
          <div className="text-slate-400 hidden sm:block">
            Format: <strong className="text-slate-200">5 Rambahan @ 3 Arrow</strong>
          </div>
        </div>

        {/* Quick Stage Controls for This Category */}
        <div className="flex items-center gap-2">
          <span className="text-slate-500 font-semibold mr-1">Status Live Score:</span>
          
          {/* Toggle Eliminasi */}
          <button
            onClick={() => handleToggleStage("showEliminasi")}
            disabled={togglingStage === `${activeCat?.id}-showEliminasi`}
            className={`px-3 py-1.5 rounded-lg font-bold border transition-all flex items-center gap-1.5 text-xs shadow-sm ${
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
            className={`px-3 py-1.5 rounded-lg font-bold border transition-all flex items-center gap-1.5 text-xs shadow-sm ${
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

      {/* Visual Bracket Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-6">
          <Swords className="w-5 h-5 text-red-500" />
          <h2 className="font-bold text-white text-base">
            Seeding Internasional Babak 1/8 (Head-to-Head)
          </h2>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">Memuat bagan pertandingan...</div>
        ) : qualifiedAthletes.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            Belum ada atlet yang menyelesaikan babak kualifikasi untuk kategori ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {matchups.map((m) => (
              <div
                key={m.matchNumber}
                className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-inner"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                  <span className="text-xs font-bold text-red-400 uppercase tracking-wider">
                    Match {m.matchNumber}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{m.round}</span>
                </div>

                <div className="space-y-2">
                  {/* Athlete A */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded bg-slate-800 text-slate-300 font-mono font-bold text-xs flex items-center justify-center flex-shrink-0">
                        {m.athleteA.seed}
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
                      <span className="w-5 h-5 rounded bg-slate-800 text-slate-300 font-mono font-bold text-xs flex items-center justify-center flex-shrink-0">
                        {m.athleteB.seed}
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
    </div>
  );
}
