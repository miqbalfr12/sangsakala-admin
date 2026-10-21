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
import { TabType, SummaryData, RecapData } from "./types";

interface RecapSummaryCardsProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  setSearch: (s: string) => void;
  summary?: SummaryData;
  data: RecapData | null;
}

export function RecapSummaryCards({
  activeTab,
  setActiveTab,
  setSearch,
  summary,
  data,
}: RecapSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {/* 1. Sebaran Provinsi */}
      <div
        onClick={() => {
          setActiveTab("sebaran");
          setSearch("");
        }}
        className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
          activeTab === "sebaran"
            ? "border-blue-500/60 ring-1 ring-blue-500/40 bg-blue-950/10"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
            Sebaran Wilayah
          </span>
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-white mt-2">
          {summary?.totalProvinsi || 0}{" "}
          <span className="text-sm font-normal text-slate-400">Provinsi</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Total {summary?.totalPeserta || 0} atlet & official terdaftar
        </p>
      </div>

      {/* 2. Pelajar Belum Lengkap Data */}
      <div
        onClick={() => {
          setActiveTab("pelajar");
          setSearch("");
        }}
        className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
          activeTab === "pelajar"
            ? "border-amber-500/60 ring-1 ring-amber-500/40 bg-amber-950/10"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
            Pelajar Belum Lengkap
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-amber-400 mt-2">
          {summary?.totalPelajarIncomplete || 0}{" "}
          <span className="text-sm font-normal text-slate-400">
            / {summary?.totalPelajar || 0}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          {summary?.pelajarNoNisnNoWilayahCount || 0} Tanpa NISN & Wilayah
        </p>
      </div>

      {/* 3. Dewasa Belum Lengkap Wilayah */}
      <div
        onClick={() => {
          setActiveTab("dewasa");
          setSearch("");
        }}
        className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
          activeTab === "dewasa"
            ? "border-orange-500/60 ring-1 ring-orange-500/40 bg-orange-950/10"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-orange-400 uppercase tracking-wider">
            Dewasa Tanpa Wilayah
          </span>
          <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-400 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-orange-400 mt-2">
          {summary?.dewasaIncompleteCount || 0}{" "}
          <span className="text-sm font-normal text-slate-400">
            / {summary?.totalDewasa || 0}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">Provinsi / Kota belum diisi</p>
      </div>

      {/* 4. Official Belum Upload Foto */}
      <div
        onClick={() => {
          setActiveTab("official");
          setSearch("");
        }}
        className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
          activeTab === "official"
            ? "border-rose-500/60 ring-1 ring-rose-500/40 bg-rose-950/10"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">
            Official Tanpa Foto
          </span>
          <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
            <Camera className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-rose-400 mt-2">
          {summary?.officialNoPhotoCount || 0}{" "}
          <span className="text-sm font-normal text-slate-400">
            / {summary?.totalOfficial || 0}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">Belum ada pasfoto ID Card</p>
      </div>

      {/* 5. Lunas Tanpa Bukti Bayar */}
      <div
        onClick={() => {
          setActiveTab("lunas_no_proof");
          setSearch("");
        }}
        className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
          activeTab === "lunas_no_proof"
            ? "border-purple-500/60 ring-1 ring-purple-500/40 bg-purple-950/10"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
            Lunas Tanpa Bukti
          </span>
          <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <FileX className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-purple-400 mt-2">
          {summary?.totalLunasNoProof || data?.lunasNoProof?.length || 0}{" "}
          <span className="text-sm font-normal text-slate-400">Peserta</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">Status LUNAS, Bukti Kosong</p>
      </div>

      {/* 6. Free Pass Audit */}
      <div
        onClick={() => {
          setActiveTab("freepass");
          setSearch("");
        }}
        className={`cursor-pointer bg-slate-900 border rounded-xl p-4 transition-all ${
          activeTab === "freepass"
            ? "border-emerald-500/60 ring-1 ring-emerald-500/40 bg-emerald-950/10"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            Log Free Pass
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <Gift className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl font-bold text-emerald-400 mt-2">
          {summary?.totalFreePass || data?.freePassList?.length || 0}{" "}
          <span className="text-sm font-normal text-slate-400">Peserta</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          {data?.freePassLogs?.length || 0} riwayat audit log
        </p>
      </div>
    </div>
  );
}
