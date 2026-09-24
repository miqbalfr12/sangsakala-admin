"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, Radio, Database } from "lucide-react";
import { fetchApi } from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const [activeEvent, setActiveEvent] = useState<{ slug: string; name: string }>({
    slug: "",
    name: "Memuat Event...",
  });
  const [eventsList, setEventsList] = useState<any[]>([]);

  const loadActiveEvent = () => {
    fetchApi("/admin/events")
      .then((res) => {
        if (res.success && res.events) {
          setEventsList(res.events);
          const current = res.events.find((e: any) => e.slug === res.activeEventSlug) || res.events[0];
          if (current) {
            setActiveEvent({ slug: current.slug, name: current.name });
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadActiveEvent();
  }, [pathname]);

  const handleSwitchEvent = async (newSlug: string) => {
    if (!newSlug || newSlug === activeEvent.slug) return;
    try {
      const res = await fetchApi("/admin/active-event", {
        method: "PATCH",
        body: JSON.stringify({ slug: newSlug }),
      });
      if (res.success) {
        window.location.reload();
      }
    } catch {}
  };

  if (pathname === "/login") return null;

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-xs font-semibold text-emerald-400">PostgreSQL Live (Single Source of Truth)</span>
        </div>
        <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400">
          <span>Event:</span>
          {eventsList.length > 1 ? (
            <select
              value={activeEvent.slug}
              onChange={(e) => handleSwitchEvent(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-amber-400 font-semibold rounded px-2 py-0.5 text-xs cursor-pointer focus:outline-none"
            >
              {eventsList.map((e) => (
                <option key={e.slug} value={e.slug} className="bg-slate-900 text-white">
                  {e.name}
                </option>
              ))}
            </select>
          ) : (
            <>
              <strong className="text-amber-400 font-semibold truncate max-w-xs">{activeEvent.name}</strong>
              {activeEvent.slug && <span className="text-slate-600 font-mono text-[10px]">({activeEvent.slug})</span>}
            </>
          )}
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
