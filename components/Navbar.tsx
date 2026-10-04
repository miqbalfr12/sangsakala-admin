"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, Radio, Database, Menu } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useSidebar } from "@/components/SidebarContext";

export default function Navbar() {
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();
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
    <header className="h-16 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-3.5 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left side: Hamburger button (Mobile) + Brand/Status */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors focus:outline-none flex-shrink-0"
          aria-label="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex-shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-[11px] sm:text-xs font-semibold text-emerald-400 hidden sm:inline">
            PostgreSQL Live (Single Source of Truth)
          </span>
          <span className="text-[11px] font-semibold text-emerald-400 sm:hidden">
            Live SSOT
          </span>
        </div>

        {/* Responsive Event Selector */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 min-w-0">
          <span className="hidden lg:inline text-slate-500">Event:</span>
          {eventsList.length > 1 ? (
            <select
              value={activeEvent.slug}
              onChange={(e) => handleSwitchEvent(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-amber-400 font-semibold rounded px-2 py-1 text-xs cursor-pointer focus:outline-none max-w-[125px] sm:max-w-[200px] md:max-w-xs truncate"
              title={activeEvent.name}
            >
              {eventsList.map((e) => (
                <option key={e.slug} value={e.slug} className="bg-slate-900 text-white">
                  {e.name}
                </option>
              ))}
            </select>
          ) : (
            <strong className="text-amber-400 font-semibold truncate max-w-[120px] sm:max-w-xs text-xs" title={activeEvent.name}>
              {activeEvent.name}
            </strong>
          )}
        </div>
      </div>

      {/* Right side: Standalone DB badge */}
      <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-emerald-400 bg-slate-800/80 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-slate-700/60">
          <Database className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <span className="hidden sm:inline">Standalone DB (Spreadsheet Off)</span>
          <span className="sm:hidden font-mono font-bold">DB Standalone</span>
        </div>
      </div>
    </header>
  );
}
