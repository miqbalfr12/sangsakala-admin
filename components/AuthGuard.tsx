"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getStoredToken, syncAdminCookie } from "@/lib/api";
import { Shield } from "lucide-react";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    // Halaman login tidak memerlukan verifikasi auth
    if (pathname === "/login") {
      setIsAuthenticated(true);
      return;
    }

    const token = getStoredToken();
    if (!token) {
      setIsAuthenticated(false);
      window.location.href = "/login";
    } else {
      syncAdminCookie();
      setIsAuthenticated(true);
    }
  }, [pathname]);

  // Jika di halaman login, render langsung
  if (pathname === "/login") {
    return <>{children}</>;
  }

  // Jika sedang verifikasi token atau belum terautentikasi, tampilkan loading screen
  if (isAuthenticated === null || !isAuthenticated) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-14 h-14 rounded-2xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500 animate-pulse">
          <Shield className="w-7 h-7" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-white tracking-wide">Memverifikasi Hak Akses...</p>
          <p className="text-xs text-slate-500 mt-1">Sangsakala Tournament Management Portal</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
