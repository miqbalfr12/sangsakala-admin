"use client";

import React from "react";
import {
  MapPin,
  GraduationCap,
  Users,
  Camera,
  FileX,
  Gift,
} from "lucide-react";
import { TabType, RecapData } from "./types";

interface RecapTabsProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  setSearch: (s: string) => void;
  data: RecapData | null;
}

export function RecapTabs({
  activeTab,
  setActiveTab,
  setSearch,
  data,
}: RecapTabsProps) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
      <button
        onClick={() => {
          setActiveTab("sebaran");
          setSearch("");
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
          activeTab === "sebaran"
            ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <MapPin className="w-4 h-4" />
        <span>Sebaran Provinsi</span>
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-blue-900/60 text-blue-200">
          {data?.provinces?.length || 0}
        </span>
      </button>

      <button
        onClick={() => {
          setActiveTab("pelajar");
          setSearch("");
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
          activeTab === "pelajar"
            ? "bg-amber-600 text-white shadow-md shadow-amber-600/20"
            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <GraduationCap className="w-4 h-4" />
        <span>Pelajar Belum Lengkap</span>
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-amber-900/60 text-amber-200">
          {data?.pelajarIncomplete?.length || 0}
        </span>
      </button>

      <button
        onClick={() => {
          setActiveTab("dewasa");
          setSearch("");
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
          activeTab === "dewasa"
            ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Dewasa Belum Lengkap Wilayah</span>
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-orange-900/60 text-orange-200">
          {data?.dewasaIncomplete?.length || 0}
        </span>
      </button>

      <button
        onClick={() => {
          setActiveTab("official");
          setSearch("");
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
          activeTab === "official"
            ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <Camera className="w-4 h-4" />
        <span>Official Tanpa Foto</span>
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-rose-900/60 text-rose-200">
          {data?.officialNoPhoto?.length || 0}
        </span>
      </button>

      <button
        onClick={() => {
          setActiveTab("lunas_no_proof");
          setSearch("");
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
          activeTab === "lunas_no_proof"
            ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <FileX className="w-4 h-4" />
        <span>Lunas Tanpa Bukti Bayar</span>
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-purple-900/60 text-purple-200">
          {data?.lunasNoProof?.length || 0}
        </span>
      </button>

      <button
        onClick={() => {
          setActiveTab("freepass");
          setSearch("");
        }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
          activeTab === "freepass"
            ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
        }`}
      >
        <Gift className="w-4 h-4" />
        <span>Audit Log Free Pass</span>
        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-900/60 text-emerald-200">
          {data?.freePassList?.length || 0}
        </span>
      </button>
    </div>
  );
}
