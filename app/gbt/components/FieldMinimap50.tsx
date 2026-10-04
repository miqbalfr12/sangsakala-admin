"use client";

import React from "react";

interface FieldMinimap50Props {
  gelombang: number;
  startBantalan: number;
  activeButtsCount: number;
  categoryName: string;
  categorySlug?: string;
  buttCollisions?: any[];
  totalButts?: number;
  allWaveCategories?: Array<{
    name: string;
    slug: string;
    startBantalan: number;
    endBantalan: number;
    color?: string;
  }>;
}

export default function FieldMinimap50({
  gelombang,
  startBantalan,
  activeButtsCount,
  categoryName,
  categorySlug = "",
  buttCollisions = [],
  totalButts = 8,
  allWaveCategories = [],
}: FieldMinimap50Props) {
  const TOTAL_BUTTS = totalButts && totalButts > 0 ? totalButts : 8;
  const currentEnd = startBantalan + activeButtsCount - 1;

  // Cek apakah ada tabrakan di bantalan tertentu
  const isButtCollision = (num: number) => {
    return buttCollisions.some((c) => {
      if (!c.overlapRange) return false;
      const [s, e] = c.overlapRange.split("-").map((v: string) => Number(v.trim()));
      return num >= s && num <= e;
    });
  };

  // Helper deteksi gender yang akurat & robust
  const isGenderPutri = (name: string = "", slug: string = "") => {
    const n = (name || "").toLowerCase();
    const s = (slug || "").toLowerCase();
    return (
      n.includes("putri") ||
      /\bpi\b/.test(n) ||
      n.includes("-pi") ||
      n.includes(" pi") ||
      s.includes("putri") ||
      /\bpi\b/.test(s) ||
      s.includes("-pi") ||
      s.endsWith("pi")
    );
  };

  // Cek kategori apa yang menempati bantalan ini
  const getButtAssignment = (num: number) => {
    // 1. Kategori yang sedang aktif diedit (Highlighted dengan Ring)
    if (activeButtsCount > 0 && num >= startBantalan && num <= currentEnd) {
      const isPi = isGenderPutri(categoryName, categorySlug);
      return {
        type: "CURRENT",
        name: categoryName,
        bgClass: isPi
          ? "bg-pink-600 text-white border-pink-700 ring-2 ring-pink-400 ring-offset-1 font-bold shadow-sm"
          : "bg-sky-600 text-white border-sky-700 ring-2 ring-sky-400 ring-offset-1 font-bold shadow-sm",
        badge: isPi ? "PI" : "PA",
      };
    }

    // 2. Kategori lain di gelombang yang sama
    for (const oc of allWaveCategories) {
      if (num >= oc.startBantalan && num <= oc.endBantalan) {
        const isOcPi = isGenderPutri(oc.name, oc.slug);
        const isOcAduan =
          oc.name?.toLowerCase().includes("aduan") ||
          (oc as any).stage === "ADUAN" ||
          oc.name?.includes("Besar") ||
          oc.name?.includes("Semifinal") ||
          oc.name?.includes("Final");
        const badge = isOcAduan
          ? (isOcPi ? "ADU-PI" : "ADU-PA")
          : (isOcPi ? "ELIM-PI" : "ELIM-PA");

        // Warna gender konsisten 100%: Putri = Pink, Putra = Sky
        const defaultGenderColor = isOcPi
          ? "bg-pink-600/85 text-white border-pink-700"
          : "bg-sky-600/85 text-white border-sky-700";

        return {
          type: "OTHER",
          name: oc.name,
          bgClass: oc.color || defaultGenderColor,
          badge,
        };
      }
    }

    // 3. GAP (Buffer Pengaman Kosong)
    return {
      type: "GAP",
      name: "Bantalan Kosong (GAP Buffer)",
      bgClass: "bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200",
      badge: "GAP",
    };
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 shadow-sm mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider">
            Denah Lapangan {TOTAL_BUTTS} Bantalan
          </span>
          <span className="text-xs text-slate-500">
            Gelombang {gelombang} &bull; Kapasitas Lapangan (Bantalan 1 s.d. {TOTAL_BUTTS})
          </span>
        </div>

        {/* Legend Konsisten Berbasis Gender */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-sky-600 inline-block border border-sky-700"></span>
            <span className="text-slate-600 font-medium text-[11px] sm:text-xs">Putra (PA)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-pink-600 inline-block border border-pink-700"></span>
            <span className="text-slate-600 font-medium text-[11px] sm:text-xs">Putri (PI)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-200 border border-slate-300 inline-block"></span>
            <span className="text-slate-500 font-medium text-[11px] sm:text-xs">GAP (Buffer)</span>
          </div>
          {buttCollisions.length > 0 && (
            <div className="flex items-center gap-1.5 text-rose-600 font-bold animate-pulse text-[11px] sm:text-xs">
              <span className="w-3 h-3 rounded bg-rose-500 border border-rose-700 inline-block"></span>
              <span>Bentrok!</span>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Butts Horizontal Grid */}
      <div 
        className="grid gap-1 overflow-x-auto pb-2"
        style={{
          gridTemplateColumns:
            TOTAL_BUTTS <= 12
              ? `repeat(${TOTAL_BUTTS}, minmax(0, 1fr))`
              : `repeat(${TOTAL_BUTTS}, minmax(28px, 1fr))`,
        }}
      >
        {Array.from({ length: TOTAL_BUTTS }, (_, i) => i + 1).map((num) => {
          const assign = getButtAssignment(num);
          const collision = isButtCollision(num);

          return (
            <div
              key={num}
              title={`Bantalan ${num}: ${assign.name}`}
              className={`flex flex-col items-center justify-center p-1 min-w-[24px] h-14 rounded border text-center transition-all cursor-pointer ${
                collision
                  ? "bg-rose-500 text-white border-rose-700 ring-2 ring-rose-400 ring-offset-1 animate-pulse"
                  : assign.bgClass
              }`}
            >
              <span className="text-[10px] font-extrabold leading-none">{num}</span>
              <span className="text-[8px] font-semibold mt-1 opacity-90 truncate max-w-full">
                {collision ? "BENTROK" : assign.badge}
              </span>
            </div>
          );
        })}
      </div>

      {/* Summary Line */}
      <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
        <div>
          Bantalan Aktif Kategori Ini:{" "}
          <strong className="text-slate-800">
            {activeButtsCount > 0 ? `${startBantalan} s.d. ${currentEnd} (${activeButtsCount} Bantalan)` : "Belum diatur"}
          </strong>
        </div>
        <div className="italic text-[11px] text-slate-400">
          *Format 2 Face Target per Bantalan (Target A & B)
        </div>
      </div>
    </div>
  );
}
