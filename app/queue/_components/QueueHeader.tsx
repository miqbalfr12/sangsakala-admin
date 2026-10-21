"use client";

import React from "react";
import { RefreshCw } from "lucide-react";

interface QueueHeaderProps {
  eventsList: any[];
  activeEvent: { id: string; slug: string; name: string } | null;
  switchingEvent: boolean;
  onSwitchEvent: (newSlug: string) => Promise<void>;
  isSocketConnected: boolean;
  onRefresh: () => void;
}

export function QueueHeader({
  eventsList,
  activeEvent,
  switchingEvent,
  onSwitchEvent,
  isSocketConnected,
  onRefresh,
}: QueueHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-white tracking-tight">Antrean & Klasemen Skor</h1>
          {eventsList.length > 0 ? (
            <div className="flex items-center gap-1.5 bg-slate-900 border border-amber-500/30 rounded-lg px-2.5 py-1">
              <span className="text-[11px] font-semibold text-amber-400">Event:</span>
              <select
                value={activeEvent?.slug || ""}
                onChange={(e) => onSwitchEvent(e.target.value)}
                disabled={switchingEvent}
                className="bg-transparent text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
              >
                {eventsList.map((ev) => (
                  <option key={ev.slug} value={ev.slug} className="bg-slate-900 text-white">
                    {ev.name}
                  </option>
                ))}
              </select>
            </div>
          ) : activeEvent ? (
            <span className="text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
              Event: {activeEvent.name}
            </span>
          ) : null}
        </div>
        <p className="text-sm text-slate-400 mt-1">
          Pemantauan antrean scorecard runner/data-entry dan klasemen resmi FESPATI dengan rincian rambahan
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* Realtime Socket Status Indicator */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg text-xs font-semibold shadow-inner">
          <span className="relative flex h-2 w-2">
            {isSocketConnected ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </>
            ) : (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </>
            )}
          </span>
          <span
            className={
              isSocketConnected ? "text-emerald-400 font-medium" : "text-amber-400 font-medium"
            }
          >
            {isSocketConnected ? "Live Socket Aktif" : "Menghubungkan Socket..."}
          </span>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 transition-all shadow-sm cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Segarkan</span>
        </button>
      </div>
    </div>
  );
}
