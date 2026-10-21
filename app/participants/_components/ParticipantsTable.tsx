"use client";

import React from "react";
import { toast } from "sonner";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  User,
  Users,
  Edit2,
  Trash2,
  Camera,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Upload,
} from "lucide-react";
import { SortField, SortDirection, PhotoModalState, BuktiModalState } from "./types";

interface ParticipantsTableProps {
  loading: boolean;
  sortedParticipants: any[];
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  onOpenEditModal: (p: any) => void;
  onDeleteParticipant: (p: any) => void;
  onOpenPhotoModal: (modal: PhotoModalState) => void;
  onOpenBuktiModal: (modal: BuktiModalState) => void;
  getScoreViewerBaseUrl: () => string;
}

export function ParticipantsTable({
  loading,
  sortedParticipants,
  sortField,
  sortDirection,
  onSort,
  onOpenEditModal,
  onDeleteParticipant,
  onOpenPhotoModal,
  onOpenBuktiModal,
  getScoreViewerBaseUrl,
}: ParticipantsTableProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider font-semibold">
            <tr>
              <th
                className="px-4 py-4 w-16 text-center cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("regNum")}
              >
                <div className="flex items-center justify-center gap-1">
                  <span>No.</span>
                  {sortField === "regNum" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th
                className="px-5 py-4 cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("uniqueId")}
              >
                <div className="flex items-center gap-1.5">
                  <span>ID Peserta</span>
                  {sortField === "uniqueId" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th
                className="px-5 py-4 cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("name")}
              >
                <div className="flex items-center gap-1.5">
                  <span>Nama Atlet</span>
                  {sortField === "name" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th
                className="px-5 py-4 cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("kontingen")}
              >
                <div className="flex items-center gap-1.5">
                  <span>Klub / Kontingen</span>
                  {sortField === "kontingen" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th
                className="px-5 py-4 cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("category")}
              >
                <div className="flex items-center gap-1.5">
                  <span>Kategori & G-BT</span>
                  {sortField === "category" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th
                className="px-5 py-4 cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("status")}
              >
                <div className="flex items-center gap-1.5">
                  <span>Status</span>
                  {sortField === "status" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th
                className="px-5 py-4 cursor-pointer hover:text-white transition-colors"
                onClick={() => onSort("absen")}
              >
                <div className="flex items-center gap-1.5">
                  <span>Absen</span>
                  {sortField === "absen" ? (
                    sortDirection === "asc" ? (
                      <ArrowUp className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 text-red-400" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-600" />
                  )}
                </div>
              </th>
              <th className="px-5 py-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                  Memuat data atlet...
                </td>
              </tr>
            ) : sortedParticipants.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                  Tidak ada data atlet yang sesuai.
                </td>
              </tr>
            ) : (
              sortedParticipants.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-4 text-center font-mono text-slate-400 font-semibold text-xs">
                    {p.regNum}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-mono font-bold text-red-400">{p.uniqueId}</div>
                    {p.orderId && p.orderId !== "-" && (
                      <div
                        className="font-mono text-[11px] text-slate-400 mt-0.5 flex items-center gap-1"
                        title="Order ID Tagihan"
                      >
                        <span className="text-slate-600">ORD:</span>
                        <span className="text-slate-300">{p.orderId}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-white">{p.name}</div>
                    {p.whatsapp && p.whatsapp !== "-" && (
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                        <span className="text-slate-500">WA Atlet:</span>
                        <a
                          href={`https://wa.me/${p.whatsapp.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:underline hover:text-emerald-300"
                        >
                          {p.whatsapp}
                        </a>
                      </div>
                    )}
                    {p.koordinatorName && p.koordinatorName !== "-" && (
                      <div className="text-xs text-slate-400 font-sans mt-1 p-1.5 rounded bg-slate-950/60 border border-slate-800/80">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-slate-500 text-[11px] font-medium">Koord:</span>
                          <span className="text-slate-200 font-medium">{p.koordinatorName}</span>
                          {p.registrationType === "Kolektif" && (
                            <span className="text-[10px] bg-blue-900/60 text-blue-300 px-1.5 py-0.2 rounded border border-blue-700/50 font-medium">
                              Kolektif ({p.orderMembersCount || 1})
                            </span>
                          )}
                        </div>
                        {p.koordinatorWhatsapp &&
                          p.koordinatorWhatsapp !== "-" &&
                          p.koordinatorWhatsapp !== p.whatsapp && (
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              WA Koord: <span className="text-emerald-400/90">{p.koordinatorWhatsapp}</span>
                            </div>
                          )}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-300">
                    <div>{p.kontingen}</div>
                    {p.sekolah && p.sekolah !== "-" && (
                      <div className="text-xs text-slate-400 font-sans mt-0.5">
                        Sekolah: {p.sekolah}
                      </div>
                    )}
                    {p.nisn && p.nisn !== "-" && (
                      <div className="text-[11px] font-mono text-blue-400 mt-0.5">
                        NISN: {p.nisn}
                      </div>
                    )}
                    {p.noKta && p.noKta !== "-" && (
                      <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                        KTA: {p.noKta}
                      </div>
                    )}
                    {p.evaluationTag && p.evaluationTag !== "-" && (
                      <div className="mt-1">
                        <span className="text-[10px] font-bold bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded border border-blue-700/50">
                          🏷️ {p.evaluationTag}
                        </span>
                      </div>
                    )}
                    {p.kabupatenKota && p.kabupatenKota !== "-" && (
                      <div className="text-xs text-slate-500 font-sans mt-0.5">
                        {p.kabupatenKota}
                        {p.provinsi && p.provinsi !== "-" ? `, ${p.provinsi}` : ""}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1.5">
                      {p.categories && p.categories.length > 0 ? (
                        p.categories.map((c: any) => {
                          const hasGbt = c.gbtLabel && c.gbtLabel !== "-";
                          return (
                            <div
                              key={c.pCatId || c.categoryId}
                              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs"
                            >
                              <span className="font-semibold text-white">{c.categoryName}</span>

                              {c.isFreePass && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
                                  🎁 Free Pass
                                </span>
                              )}

                              {c.isOfficial && (
                                <span className="text-[10px] bg-indigo-900/60 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-700/50 font-semibold">
                                  Official
                                </span>
                              )}

                              <span
                                className={`font-mono text-[11px] px-1.5 py-0.5 rounded border font-bold ${
                                  hasGbt
                                    ? "text-amber-400 bg-amber-500/10 border-amber-500/30"
                                    : "text-slate-500 bg-slate-900 border-slate-800"
                                }`}
                                title={`Nomor Bantalan G-BT Kualifikasi untuk ${c.categoryName}`}
                              >
                                GBT: {c.gbtLabel || "-"}
                              </span>
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-slate-500 text-xs">-</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1.5 items-start">
                      {p.primaryStatus === "LUNAS" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                          <CheckCircle className="w-3 h-3" />
                          <span>Lunas</span>
                        </span>
                      ) : p.primaryStatus === "DITOLAK" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20">
                          <XCircle className="w-3 h-3" />
                          <span>Ditolak</span>
                        </span>
                      ) : p.primaryStatus === "REVISI_BUKTI" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                          <Clock className="w-3 h-3" />
                          <span>Pengajuan Ulang</span>
                        </span>
                      ) : p.primaryStatus === "MENUNGGU_VALIDASI" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                          <Clock className="w-3 h-3" />
                          <span>Validasi</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full border border-slate-700">
                          <span>Pending</span>
                        </span>
                      )}

                      {/* Bukti Bayar Button */}
                      {(() => {
                        const activeBukti =
                          p.buktiUrl || p.categories?.find((c: any) => c.buktiUrl)?.buktiUrl;
                        if (activeBukti) {
                          return (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenBuktiModal({
                                  isOpen: true,
                                  participant: p,
                                  currentUrl: activeBukti,
                                })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/50 px-2 py-0.5 rounded border border-cyan-800/60 transition-colors cursor-pointer"
                              title="Lihat / Ganti Bukti Pembayaran"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Bukti Bayar</span>
                            </button>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenBuktiModal({ isOpen: true, participant: p, currentUrl: "" })
                            }
                            className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-dashed border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
                            title="Unggah Bukti Pembayaran Manual"
                          >
                            <Upload className="w-2.5 h-2.5" />
                            <span>+ Bukti</span>
                          </button>
                        );
                      })()}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1 items-start">
                      {(() => {
                        const isOfficial =
                          p.isOfficial || p.categories?.some((c: any) => c.isOfficial);
                        const fotoAbsen =
                          p.fotoAbsenUrl ||
                          p.categories?.find((c: any) => c.fotoAbsenUrl)?.fotoAbsenUrl;

                        if (isOfficial) {
                          return (
                            <div className="flex flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (p.fotoUrl) {
                                    onOpenPhotoModal({
                                      isOpen: true,
                                      title: `Foto Official Pass — ${p.name}`,
                                      subtitle: `Klub: ${p.kontingen || "-"} • ID: ${p.uniqueId}`,
                                      url: p.fotoUrl,
                                    });
                                  } else {
                                    toast.info("Official ini belum mengunggah foto pass");
                                  }
                                }}
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border transition-all ${
                                  p.fotoUrl
                                    ? "bg-purple-950/50 text-purple-300 border-purple-800/60 hover:bg-purple-900/60 cursor-pointer"
                                    : "bg-slate-900 text-slate-400 border-slate-800 cursor-default"
                                }`}
                                title={
                                  p.fotoUrl
                                    ? "Klik untuk melihat Foto Official Pass"
                                    : "Foto pass belum diunggah"
                                }
                              >
                                <Camera className="w-3 h-3 text-purple-400" />
                                <span>Official Pass</span>
                                {p.fotoUrl && (
                                  <span className="text-[9px] bg-purple-800/60 px-1 rounded">
                                    Foto
                                  </span>
                                )}
                              </button>
                              <span
                                className={`text-[10px] font-medium px-1.5 py-0.2 rounded self-start ${
                                  p.primaryHadir
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "text-slate-500"
                                }`}
                              >
                                {p.primaryHadir ? "✓ Hadir" : "Belum Hadir"}
                              </span>
                            </div>
                          );
                        }

                        // Regular Athlete
                        if (p.primaryHadir) {
                          return (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                Hadir
                              </span>
                              {fotoAbsen && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenPhotoModal({
                                      isOpen: true,
                                      title: `Foto Absensi Lapangan — ${p.name}`,
                                      subtitle: `Klub: ${p.kontingen || "-"} • ID: ${p.uniqueId}`,
                                      url: fotoAbsen,
                                    })
                                  }
                                  className="p-1 rounded bg-indigo-950/60 hover:bg-indigo-900/70 text-indigo-300 border border-indigo-800/50 transition-colors cursor-pointer"
                                  title="Lihat Foto Absen Atlet"
                                >
                                  <Camera className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        }

                        return <span className="text-xs text-slate-500">-</span>;
                      })()}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {/* Tombol Dashboard Peserta (Individual) */}
                      <a
                        href={`${getScoreViewerBaseUrl()}/dashboard?peserta=${encodeURIComponent(
                          p.uniqueId
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/70 text-cyan-400 hover:text-cyan-200 transition-all border border-cyan-800/60"
                        title={`Buka Dashboard Peserta (${p.uniqueId} — ${p.name})`}
                      >
                        <User className="w-3.5 h-3.5" />
                      </a>

                      {/* Tombol Dashboard Kolektif (Jika Kolektif / Multi-Order) */}
                      {(p.registrationType === "Kolektif" ||
                        (p.orderMembersCount && p.orderMembersCount > 1)) &&
                        p.orderId &&
                        p.orderId !== "-" && (
                          <a
                            href={`${getScoreViewerBaseUrl()}/dashboard?kolektif=${encodeURIComponent(
                              p.orderId
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-indigo-950/50 hover:bg-indigo-900/70 text-indigo-400 hover:text-indigo-200 transition-all border border-indigo-800/60"
                            title={`Buka Dashboard Kolektif (${p.orderId})`}
                          >
                            <Users className="w-3.5 h-3.5" />
                          </a>
                        )}

                      <button
                        onClick={() => onOpenEditModal(p)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700"
                        title="Full Edit Atlet & Kategori"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteParticipant(p)}
                        className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 hover:text-rose-200 transition-all border border-rose-800/60"
                        title="Hapus Peserta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
