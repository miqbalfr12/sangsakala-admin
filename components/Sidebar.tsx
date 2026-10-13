"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import pkg from "../package.json";
import {
  LayoutDashboard,
  Users,
  Target,
  Clock,
  GitBranch,
  RefreshCw,
  Settings,
  LogOut,
  Shield,
  Printer,
  FileSpreadsheet,
  UserCheck,
  BarChart3,
  History,
  ShieldCheck,
  Scissors,
  X,
} from "lucide-react";
import { clearStoredToken, getStoredUser } from "@/lib/api";
import { useEffect, useState } from "react";
import { useSidebar } from "@/components/SidebarContext";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Peserta", href: "/participants", icon: Users },
  { label: "Manajemen KTA", href: "/kta", icon: ShieldCheck },
  { label: "Master Klub", href: "/clubs", icon: Target },
  { label: "Rekapitulasi", href: "/recap", icon: BarChart3 },
  { label: "Log Aktivitas", href: "/activity-logs", icon: History },
  { label: "User Panitia", href: "/users", icon: UserCheck },
  { label: "Sheet Kategori", href: "/category-sheet", icon: FileSpreadsheet },
  { label: "G-BT Manager", href: "/gbt", icon: Target },
  { label: "Antrean & Skor", href: "/queue", icon: Clock },
  { label: "Bagan Aduan", href: "/bracket", icon: GitBranch },
  { label: "Foto Cutout (RemoveBG)", href: "/removebg", icon: Scissors },
  { label: "Cetak Dokumen", href: "/print", icon: Printer },
  { label: "Pengaturan", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const { isOpen, closeSidebar } = useSidebar();

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  const handleLogout = () => {
    closeSidebar();
    clearStoredToken();
    window.location.href = "/login";
  };

  if (pathname === "/login") return null;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={closeSidebar}
          aria-hidden="true"
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300 animate-in fade-in"
        />
      )}

      {/* Main Navigation Sidebar / Drawer */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-72 max-w-[85vw] md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen md:sticky md:top-0 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0 shadow-2xl shadow-black/80" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/30 text-white font-bold text-xl flex-shrink-0">
              🏹
            </div>
            <div>
              <h1 className="font-bold text-white tracking-wider text-base">SANGSAKALA</h1>
              <p className="text-xs text-red-400 font-semibold tracking-wide">IT ADMIN PORTAL</p>
            </div>
          </div>

          {/* Close button on mobile */}
          <button
            type="button"
            onClick={closeSidebar}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeSidebar}
                className={`flex items-center gap-3 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-red-600 text-white shadow-md shadow-red-600/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Badge & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 flex-shrink-0">
              <Shield className="w-4 h-4 text-red-400" />
            </div>
            <div className="overflow-hidden min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name || "Admin Panitia"}</p>
              <p className="text-xs text-red-400 font-semibold uppercase tracking-wider">{user?.role ? user.role.toUpperCase() : "PANITIA"}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-red-400 hover:text-white hover:bg-red-600/20 rounded-md transition-all border border-red-900/30 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Sesi</span>
          </button>

          <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>SANGSAKALA ADMIN</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-semibold border border-slate-700/50">v{pkg.version}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
