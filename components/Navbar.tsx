"use client";

import { usePathname } from "next/navigation";
import { Activity, Radio, Database } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  if (pathname === "/login") return null;

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-xs font-semibold text-emerald-400">PostgreSQL Live (Single Source of Truth)</span>
        </div>
        <div className="hidden md:flex items-center gap-1 text-xs text-slate-400">
          <span>Event Aktif:</span>
          <strong className="text-slate-200 font-mono">indonesia-horsebow-competition-2026</strong>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60">
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span>Standalone DB (Spreadsheet Off)</span>
        </div>
      </div>
    </header>
  );
}
