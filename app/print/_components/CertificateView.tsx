"use client";

import React from "react";
import { X } from "lucide-react";
import { SlotItem } from "./types";
import CertificateSettingsCard from "@/components/CertificateSettingsCard";

interface CertificateViewProps {
  filteredSlots: SlotItem[];
  currentCategory: any;
  certificateConfig: any;
  showCertBg: boolean;
  editedJuara: Record<string, string>;
  setEditedJuara: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  handleUpdateJuaraLabel: (pCatId: string) => Promise<void>;
  isSavingJuara: Record<string, boolean>;
  isCertSettingsOpen: boolean;
  setIsCertSettingsOpen: (open: boolean) => void;
  loadCertificateConfig: () => Promise<void>;
  activeEventSlug: string;
  activeEventName: string;
}

export function CertificateView({
  filteredSlots,
  currentCategory,
  certificateConfig,
  showCertBg,
  editedJuara,
  setEditedJuara,
  handleUpdateJuaraLabel,
  isSavingJuara,
  isCertSettingsOpen,
  setIsCertSettingsOpen,
  loadCertificateConfig,
  activeEventSlug,
  activeEventName,
}: CertificateViewProps) {
  return (
    <>
      <div className="space-y-8">
        {filteredSlots.map((slot, idx) => {
          const certNumber = slot.certificateNumber || "BELUM DISINKRON";

          // Build category display name for "JUARA X KATEGORI" line
          const catName = currentCategory?.name || "Horsebow";
          // Use custom juaraLabel if available, otherwise fallback to "Peserta {Kategori}"
          const juaraLabel = slot.juaraLabel || `PESERTA ${catName.toUpperCase()}`;

          // Format nama peserta menjadi Title Case
          const participantName = slot.name
            ? slot.name
                .toLowerCase()
                .split(" ")
                .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
                .join(" ")
            : "-";

          // Ambil konfigurasi dinamis e-sertifikat (atau fallback bawaan)
          const bgCert = certificateConfig?.bgCert || "/bg-sertifikat-ihc-01.png";
          const eventTitle =
            certificateConfig?.eventTitle || "INDONESIA HORSEBOW COMPETITION 2026";
          const eventDateLocation = certificateConfig?.eventDateLocation || (
            <>
              yang diselenggarakan pada tanggal 19 September 2026
              <br />
              di Stadion Sepakbola Jayaraga, Kabupaten Garut
            </>
          );
          const signer1 = {
            name: certificateConfig?.signerPelaksana?.name || "LIA NURLAELA",
            title: certificateConfig?.signerPelaksana?.title || "KETUA PELAKSANA",
            date: certificateConfig?.signerPelaksana?.date || "19 September 2026",
            logoUrl: certificateConfig?.signerPelaksana?.logoUrl || "/logo-ihc.png",
          };
          const signer2 = {
            name: certificateConfig?.signerPengcab?.name || "ALIF FIRMANSYAH",
            title:
              certificateConfig?.signerPengcab?.title || "KETUA PENGCAB FESPATI GARUT",
            date: certificateConfig?.signerPengcab?.date || "19 September 2026",
            logoUrl:
              certificateConfig?.signerPengcab?.logoUrl || "/logo-fespati-garut.png",
          };
          const signer3 = {
            name: certificateConfig?.signerJuri?.name || "",
            title:
              certificateConfig?.signerJuri?.title || "KOMITE WASIT & JURI PERTANDINGAN",
            date: certificateConfig?.signerJuri?.date || "19 September 2026",
            logoUrl: certificateConfig?.signerJuri?.logoUrl || "/logo-ihc.png",
          };

          const pCatId = slot.pCatId || "";

          return (
            <div
              key={slot.pCatId || idx}
              className="flex gap-6 items-start mb-10 print:mb-0 print:block">
              {/* Edit Panel - Screen Only */}
              <div className="print:hidden bg-slate-900 border border-slate-700 shadow-xl rounded-xl p-4 w-64 shrink-0 sticky top-10 flex flex-col gap-3">
                <h3 className="text-white text-xs font-black uppercase tracking-wider border-b border-slate-700 pb-2">
                  Edit Sertifikat
                </h3>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-400 uppercase font-semibold">
                    No. Sertifikat:
                  </label>
                  <p className="text-xs text-emerald-400 font-mono font-bold break-all">
                    {slot.certificateNumber || "Belum disinkron"}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-400 uppercase font-semibold">
                    Gelar Juara:
                  </label>
                  <input
                    type="text"
                    value={editedJuara[pCatId] ?? juaraLabel}
                    onChange={(e) =>
                      setEditedJuara((prev: any) => ({
                        ...prev,
                        [pCatId]: e.target.value,
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                    placeholder="Ex: JUARA 1 HORSEBOW"
                  />
                </div>
                <button
                  onClick={() => handleUpdateJuaraLabel(pCatId)}
                  disabled={isSavingJuara[pCatId]}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded py-2 text-xs disabled:opacity-50">
                  {isSavingJuara[pCatId] ? "Menyimpan..." : "Simpan Gelar"}
                </button>
                <div className="border-t border-slate-700 pt-2 flex flex-col gap-1">
                  <label className="text-[10px] text-slate-400 uppercase font-semibold">
                    Nama:
                  </label>
                  <p className="text-xs text-white font-semibold">{slot.name}</p>
                  <label className="text-[10px] text-slate-400 uppercase font-semibold mt-1">
                    Kontingen:
                  </label>
                  <p className="text-xs text-slate-300">{slot.kontingen}</p>
                </div>
              </div>

              <div className="relative bg-white w-[297mm] h-[210mm] overflow-hidden print:break-after-page shadow-2xl print:shadow-none mx-auto print:m-0 shrink-0">
                {/* Font loading: Poppins (Google) + Adobe Handwriting Ernie (local .ttf) */}
                <style
                  dangerouslySetInnerHTML={{
                    __html: `
                      @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,600;0,700;1,300;1,400&display=swap');
                      @font-face {
                        font-family: 'Adobe Handwriting Ernie';
                        src: url('/fonts/AdobeHandwriting-Ernie.woff2') format('woff2'),
                             url('/fonts/AdobeHandwriting-Ernie.ttf') format('truetype');
                        font-weight: normal;
                        font-style: normal;
                        font-display: swap;
                      }
                      @media print {
                        @page { size: A4 landscape; margin: 0; }
                      }
                    `,
                  }}
                />

                {showCertBg && bgCert && (
                  <img
                    src={
                      bgCert.startsWith("http") || bgCert.startsWith("/")
                        ? bgCert
                        : `https://api.sangsakala.com${bgCert}`
                    }
                    alt="Background"
                    className="absolute inset-0 w-full h-full object-cover z-0"
                  />
                )}

                {/* Dynamic Text Container */}
                <div className="absolute inset-0 z-10">
                  {/* Judul Sertifikat */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "4.4%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 600,
                      fontSize: "53.491pt",
                      letterSpacing: "0.5px",
                    }}>
                    SERTIFIKAT
                  </div>

                  {/* Nomor Sertifikat */}
                  <div
                    className="absolute text-slate-800"
                    style={{
                      top: "15%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 300,
                      fontSize: "14.892pt",
                      letterSpacing: "0.5px",
                    }}>
                    {certNumber}
                  </div>

                  {/* JUARA X KATEGORI */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "26%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 400,
                      fontStyle: "italic",
                      fontSize: "43.715pt",
                      letterSpacing: "2px",
                      lineHeight: 1.1,
                      maxWidth: "100%",
                    }}>
                    {juaraLabel}
                  </div>

                  {/* Dengan bangga dianugerahkan kepada */}
                  <div
                    className="absolute text-slate-800"
                    style={{
                      top: "35%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 300,
                      fontStyle: "italic",
                      fontSize: "11pt",
                    }}>
                    Dengan bangga dianugerahkan kepada:
                  </div>

                  {/* Nama Peserta */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "41%",
                      left: "7%",
                      fontFamily: "'Adobe Handwriting Ernie', 'Caveat', cursive",
                      fontWeight: 400,
                      fontSize: "34pt",
                      borderBottom: "1.5px solid #555",
                      paddingBottom: "4px",
                    }}>
                    {participantName}
                  </div>

                  {/* Judul Event */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "54%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 700,
                      fontSize: "11pt",
                      letterSpacing: "0.5px",
                    }}>
                    {eventTitle}
                  </div>

                  {/* Sub-text: tempat & tanggal */}
                  <div
                    className="absolute text-slate-800 whitespace-pre-line"
                    style={{
                      top: "59%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 300,
                      fontStyle: "italic",
                      fontSize: "9.5pt",
                      lineHeight: 1.6,
                    }}>
                    {eventDateLocation}
                  </div>

                  {/* Tanggal */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "68%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 600,
                      fontSize: "10.5pt",
                    }}>
                    {signer1.date || signer2.date || "19 September 2026"}
                  </div>

                  {/* Tanda Tangan - Ketua Pelaksana */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "82%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontSize: "9pt",
                      lineHeight: 1.4,
                    }}>
                    <div style={{ fontWeight: 700 }}>{signer1.name}</div>
                    <div style={{ fontWeight: 400, fontSize: "8pt" }}>
                      {signer1.title}
                    </div>
                  </div>

                  {/* Tanda Tangan - Ketua Pengcab */}
                  <div
                    className="absolute text-black"
                    style={{
                      top: "82%",
                      left: "27%",
                      fontFamily: "'Poppins', sans-serif",
                      fontSize: "9pt",
                      lineHeight: 1.4,
                    }}>
                    <div style={{ fontWeight: 700 }}>{signer2.name}</div>
                    <div style={{ fontWeight: 400, fontSize: "8pt" }}>
                      {signer2.title}
                    </div>
                  </div>

                  {/* Tanda Tangan - Dewan Wasit/Juri */}
                  {signer3.name && (
                    <div
                      className="absolute text-black"
                      style={{
                        top: "82%",
                        left: "47%",
                        fontFamily: "'Poppins', sans-serif",
                        fontSize: "9pt",
                        lineHeight: 1.4,
                      }}>
                      <div style={{ fontWeight: 700 }}>{signer3.name}</div>
                      <div style={{ fontWeight: 400, fontSize: "8pt" }}>
                        {signer3.title}
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div
                    className="absolute text-slate-800"
                    style={{
                      top: "90%",
                      left: "7%",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 300,
                      fontStyle: "italic",
                      fontSize: "8pt",
                    }}>
                    Sertifikat ini diberikan sebagai pengakuan atas keunggulan dalam
                    prestasi.
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL PENGATURAN E-SERTIFIKAT & PENANDATANGAN RESMI */}
      {isCertSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-5xl my-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsCertSettingsOpen(false);
                loadCertificateConfig();
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer z-10 transition-colors"
              title="Tutup Modal">
              <X className="w-5 h-5" />
            </button>
            <CertificateSettingsCard
              activeEventSlug={activeEventSlug || "indonesia-horsebow-competition-2026"}
              eventName={activeEventName || "Turnamen Panahan"}
            />
          </div>
        </div>
      )}
    </>
  );
}
