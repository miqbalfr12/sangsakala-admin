"use client";

import React from "react";
import { SlotItem } from "./types";

interface EtiketViewProps {
  filteredSlots: SlotItem[];
  currentCategory: any;
  selectedEtiketIds: Set<string>;
  togglePickEtiket: (id: string) => void;
}

export function EtiketView({
  filteredSlots,
  currentCategory,
  selectedEtiketIds,
  togglePickEtiket,
}: EtiketViewProps) {
  const isOfficial =
    currentCategory?.isOfficial ||
    currentCategory?.slug?.includes("official") ||
    currentCategory?.name?.toLowerCase().includes("official");

  return (
    <div className="print:block space-y-6">
      <div className="print:grid print:grid-cols-3 print:gap-x-2 print:gap-y-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-center">
        {filteredSlots.map((slot, idx) => {
          const slotId = slot.pCatId || slot.uniqueId || String(idx);
          const isPicked = selectedEtiketIds.has(slotId);
          const qrIdUrl = `https://quickchart.io/qr?text=${encodeURIComponent(slot.uniqueId || "")}&size=300&margin=0`;

          if (isOfficial) {
            return (
              <div
                key={slotId}
                className={`flex flex-col items-center transition-all ${
                  !isPicked ? "opacity-40 grayscale print:hidden" : ""
                }`}>
                {/* Checkbox Header (Screen Only) */}
                <div className="print:hidden w-full max-w-[260px] mb-1.5 flex items-center justify-between bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs">
                  <label className="flex items-center gap-2 cursor-pointer select-none font-semibold text-slate-300">
                    <input
                      type="checkbox"
                      checked={isPicked}
                      onChange={() => togglePickEtiket(slotId)}
                      className="rounded border-slate-700 text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
                    />
                    <span>{isPicked ? "Cetak Card Ini" : "Dilewati (Skip)"}</span>
                  </label>
                  {slot.fotoUrl ? (
                    <span className="text-[10px] text-purple-400 font-bold bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-800/40">
                      ✓ ADA FOTO
                    </span>
                  ) : (
                    <span className="text-[10px] text-rose-400 font-bold bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800/40">
                      NO FOTO
                    </span>
                  )}
                </div>

                <div
                  className="relative bg-red-950 text-white rounded-xl shadow-xl border-2 border-red-900 overflow-hidden flex flex-col justify-between mx-auto w-full max-w-[260px] h-[420px] print:max-w-none print:w-[67mm] print:h-[108mm] print:rounded-none print:shadow-none print:border-none print:m-0"
                  style={{
                    backgroundImage: `url('/idcard/bg.png')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    breakInside: "avoid",
                    pageBreakInside: "avoid",
                  }}>
                  {/* Sub-container Berisi Seluruh Elemen ID Card */}
                  <div className="relative z-10 p-2 print:p-1.5 flex flex-col h-full justify-between items-center text-center">
                    {/* Bagian Atas: Logo & Judul Event */}
                    <div className="w-full flex flex-col items-center">
                      <img
                        src="/idcard/logo-atas.png"
                        alt="Logo Header"
                        className="h-8 print:h-[8.5mm] object-contain my-0.5 mx-auto"
                      />
                      <div className="w-[88%] h-[1px] bg-white/70 mx-auto my-0.5"></div>
                      <h3 className="text-[8.5px] print:text-[8px] font-extrabold tracking-wider uppercase text-white leading-tight">
                        INDONESIA HORSEBOW COMPETITION 2026
                      </h3>
                      <div className="mt-0.5 px-0.5 w-full">
                        <h4 className="text-sm print:text-[11.5px] font-black tracking-wide uppercase text-white leading-tight drop-shadow-md line-clamp-1">
                          ‹‹ {slot.name} ››
                        </h4>
                        {slot.kontingen && slot.kontingen !== "-" && (
                          <p className="text-[8.5px] print:text-[7.5px] font-semibold text-amber-200 leading-tight mt-0.5 line-clamp-1">
                            {slot.kontingen}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bagian Tengah: Frame Foto */}
                    <div className="my-0.5 flex flex-col items-center justify-center">
                      <div className="w-[110px] h-[145px] print:w-[28mm] print:h-[37mm] bg-white p-1 rounded-sm shadow-2xl border-2 border-white flex items-center justify-center overflow-hidden relative mx-auto">
                        {slot.fotoUrl ? (
                          <img
                            src={slot.fotoUrl}
                            alt={slot.name}
                            className="w-full h-full object-cover rounded-none"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center p-1 text-slate-400 text-center">
                            <span className="text-2xl mb-0.5">👤</span>
                            <span className="text-[8px] font-bold leading-tight uppercase">
                              FOTO OFFICIAL
                            </span>
                            <span className="text-[7px] text-slate-400 mt-0.5">
                              Belum Diunggah
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bagian Bawah: Role OFFICIAL & Sponsor Banner */}
                    <div className="w-full flex flex-col items-center">
                      <div className="w-full flex items-center justify-center">
                        <h2 className="text-2xl print:text-[20px] font-black tracking-widest uppercase text-white drop-shadow-lg py-0.5">
                          OFFICIAL
                        </h2>
                      </div>
                      <div className="w-[88%] h-[1px] bg-white/70 mx-auto my-0.5"></div>
                      <img
                        src="/idcard/logo-bawah-sponsor.png"
                        alt="Logo Sponsor"
                        className="h-7 print:h-[7.5mm] object-contain my-0.5 mx-auto"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          // Athlete Pass
          return (
            <div
              key={slotId}
              className={`flex flex-col items-center transition-all ${
                !isPicked ? "opacity-40 grayscale print:hidden" : ""
              }`}>
              {/* Checkbox Header (Screen Only) */}
              <div className="print:hidden w-full max-w-[260px] mb-1.5 flex items-center justify-between bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs">
                <label className="flex items-center gap-2 cursor-pointer select-none font-semibold text-slate-300">
                  <input
                    type="checkbox"
                    checked={isPicked}
                    onChange={() => togglePickEtiket(slotId)}
                    className="rounded border-slate-700 text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
                  />
                  <span>{isPicked ? "Cetak Card Ini" : "Dilewati (Skip)"}</span>
                </label>
                {slot.fotoUrl ? (
                  <span className="text-[10px] text-purple-400 font-bold bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-800/40">
                    ✓ ADA FOTO
                  </span>
                ) : (
                  <span className="text-[10px] text-rose-400 font-bold bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800/40">
                    NO FOTO
                  </span>
                )}
              </div>

              <div
                className="bg-white text-slate-900 rounded-xl shadow-md border-2 border-red-600 overflow-hidden flex flex-col justify-between mx-auto w-full max-w-[260px] h-[420px] print:max-w-none print:w-[67mm] print:h-[108mm] print:border-[1.5pt] print:rounded-lg print:shadow-none print:m-0"
                style={{ breakInside: "avoid", pageBreakInside: "avoid" }}>
                {/* Header Badge */}
                <div className="text-center py-2.5 px-3 text-white bg-red-600">
                  <span className="text-[9.5px] print:text-[9px] font-black tracking-widest uppercase block">
                    OFFICIAL ATHLETE PASS
                  </span>
                  <h3 className="text-xs print:text-[11px] font-extrabold tracking-tight leading-tight mt-0.5">
                    INDONESIA HORSEBOW COMPETITION 2026
                  </h3>
                </div>

                {/* Body Content */}
                <div className="p-3 print:p-2.5 flex-1 flex flex-col items-center justify-center text-center">
                  <div className="w-28 h-28 print:w-[32mm] print:h-[32mm] bg-gray-50 border border-gray-200 rounded-xl p-1 flex items-center justify-center my-1 mx-auto shadow-sm">
                    <img
                      src={qrIdUrl}
                      alt={slot.uniqueId}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* Nama & Identitas */}
                  <span className="font-mono text-[10px] print:text-[9.5px] font-bold text-red-600 leading-none mt-1">
                    {slot.uniqueId}
                  </span>
                  <h4 className="text-base print:text-[13px] font-extrabold text-slate-900 leading-tight mt-1 line-clamp-2 px-1">
                    {slot.name}
                  </h4>
                  <p className="text-xs print:text-[10px] font-semibold text-slate-600 leading-tight mt-0.5 line-clamp-1">
                    {slot.kontingen}
                  </p>

                  <div className="mt-1.5">
                    <span className="text-white font-bold text-[9px] print:text-[8.5px] px-2.5 py-0.5 rounded-full uppercase inline-block bg-red-600">
                      {currentCategory?.name}
                    </span>
                  </div>
                </div>

                {/* Bottom Footer Info */}
                <div className="bg-gray-100 border-t border-gray-200 px-3 py-1.5 print:py-1 text-[9px] print:text-[8.5px] flex justify-between text-center font-mono font-bold">
                  <div>
                    <span className="text-gray-500 block text-[7.5px]">GEL</span>
                    <span className="text-slate-900 text-[10px]">
                      {slot.gelombang}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[7.5px]">BTL</span>
                    <span className="text-slate-900 text-[10px]">{slot.bantalan}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[7.5px]">TGT</span>
                    <span className="text-red-600 text-[10px]">{slot.target}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[7.5px]">SLOT</span>
                    <span className="text-slate-900 text-[10px]">{slot.label}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
