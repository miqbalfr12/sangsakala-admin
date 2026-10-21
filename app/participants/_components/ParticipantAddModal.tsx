"use client";

import React from "react";
import { UserPlus, X, Plus, Users, User, Layers, Tag, Search } from "lucide-react";
import { toast } from "sonner";

interface ParticipantAddModalProps {
  isAddOpen: boolean;
  onClose: () => void;
  addForm: any;
  setAddForm: React.Dispatch<React.SetStateAction<any>>;
  categories: any[];
  eventName: string;
  eventSlug: string;
  orderSearch: string;
  setOrderSearch: (val: string) => void;
  ordersSummary: any[];
  submittingAdd: boolean;
  handleAddSubmit: (e: React.FormEvent) => void;
  addFreePassCategoryIds: string[];
  toggleCategoryInAdd: (catId: string) => void;
  toggleFreePassInAdd: (catId: string) => void;
}

export function ParticipantAddModal({
  isAddOpen,
  onClose,
  addForm,
  setAddForm,
  categories,
  eventName,
  eventSlug,
  orderSearch,
  setOrderSearch,
  ordersSummary,
  submittingAdd,
  handleAddSubmit,
  addFreePassCategoryIds,
  toggleCategoryInAdd,
  toggleFreePassInAdd,
}: ParticipantAddModalProps) {
  if (!isAddOpen) return null;

  return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header (Fixed) */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-red-500" />
                  <span>Tambah Peserta / Official Manual</span>
                </h2>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                    Event: {eventName || eventSlug || "Event Aktif"}
                  </span>
                  <span className="text-xs text-slate-400">
                    Daftarkan atlet atau official baru langsung ke dalam sistem.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleAddSubmit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
                {/* SECTION 1: TARGET ORDER & KOORDINATOR */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-blue-400" />
                  <span>1. Tujuan Order / Faktur</span>
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAddForm({ ...addForm, targetMode: "NEW_ORDER", orderId: "" })}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      addForm.targetMode === "NEW_ORDER"
                        ? "bg-red-950/40 border-red-500 text-white"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-red-400" />
                      <span>Buat Order Baru (Default)</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Buat faktur & Order ID mandiri baru (Individu / Kolektif baru).
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddForm({ ...addForm, targetMode: "EXISTING_ORDER" })}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      addForm.targetMode === "EXISTING_ORDER"
                        ? "bg-blue-950/40 border-blue-500 text-white"
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      <span>Gabung ke Order yang Ada</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Satukan peserta/official ini dengan tagihan order kolektif lain.
                    </div>
                  </button>
                </div>

                {addForm.targetMode === "EXISTING_ORDER" ? (
                  <div className="space-y-2 pt-2">
                    <label className="block text-slate-400 text-xs font-semibold">
                      Cari & Pilih Order ID / Koordinator Tujuan ({ordersSummary.length} order pada event ini)
                    </label>

                    {/* Search Input */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Ketik nomor Order ID, nama koordinator, atau klub..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-8 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                      />
                      {orderSearch && (
                        <button
                          type="button"
                          onClick={() => setOrderSearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Filtered Order Options List */}
                    {(() => {
                      const filteredOrders = ordersSummary.filter((o) => {
                        if (!orderSearch.trim()) return true;
                        const q = orderSearch.toLowerCase();
                        return (
                          o.orderId.toLowerCase().includes(q) ||
                          (o.koordinatorName || "").toLowerCase().includes(q) ||
                          (o.koordinatorKlub || "").toLowerCase().includes(q) ||
                          (o.koordinatorWhatsapp || "").includes(q)
                        );
                      });

                      const selectOrder = (selected: any) => {
                        setAddForm((prev: any) => ({
                          ...prev,
                          orderId: selected.orderId,
                          koordinatorName: selected?.koordinatorName !== "-" ? selected?.koordinatorName || "" : "",
                          koordinatorWhatsapp: selected?.koordinatorWhatsapp !== "-" ? selected?.koordinatorWhatsapp || "" : "",
                          koordinatorEmail: selected?.koordinatorEmail !== "-" ? selected?.koordinatorEmail || "" : "",
                          koordinatorKlub: selected?.koordinatorKlub !== "-" ? selected?.koordinatorKlub || "" : "",
                          koordinatorProvinsi: selected?.koordinatorProvinsi !== "-" ? selected?.koordinatorProvinsi || "" : "",
                          koordinatorKabupatenKota: selected?.koordinatorKabupatenKota !== "-" ? selected?.koordinatorKabupatenKota || "" : "",
                        }));
                        toast.success(`Order ${selected.orderId} dipilih (${selected.koordinatorName})`);
                      };

                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                            <span>
                              {orderSearch
                                ? `Ditemukan ${filteredOrders.length} dari ${ordersSummary.length} Order`
                                : `Menampilkan Order (${ordersSummary.length} total)`}
                            </span>
                            {addForm.orderId && (
                              <span className="text-blue-400 font-mono font-bold">
                                Terpilih: {addForm.orderId}
                              </span>
                            )}
                          </div>

                          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 divide-y divide-slate-900 pr-1">
                            {filteredOrders.length === 0 ? (
                              <div className="p-4 text-center text-xs text-slate-500">
                                Tidak ada Order ID atau koordinator yang cocok dengan &quot;{orderSearch}&quot;
                              </div>
                            ) : (
                              filteredOrders.map((o) => {
                                const isSelected = addForm.orderId === o.orderId;
                                return (
                                  <div
                                    key={o.orderId}
                                    onClick={() => selectOrder(o)}
                                    className={`p-2.5 cursor-pointer transition-all flex items-center justify-between gap-3 text-xs ${
                                      isSelected
                                        ? "bg-blue-950/50 text-white font-medium border-l-4 border-l-blue-500"
                                        : "hover:bg-slate-900/80 text-slate-300"
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-blue-400 font-semibold text-[11px]">
                                          {o.orderId}
                                        </span>
                                        <span className="font-bold text-white truncate">
                                          {o.koordinatorName}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                        {o.koordinatorKlub || "Tanpa Klub"} • WA: {o.koordinatorWhatsapp || "-"} • {o.koordinatorKabupatenKota || o.koordinatorProvinsi || ""}
                                      </div>
                                    </div>
                                    <div className="shrink-0 flex items-center gap-2">
                                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">
                                        {o.count} Peserta
                                      </span>
                                      {isSelected && (
                                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                      )}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Selected Order Info Box */}
                    {(() => {
                      const selected = ordersSummary.find((o) => o.orderId === addForm.orderId);
                      if (!selected) return null;
                      return (
                        <div className="mt-2 p-3 bg-blue-950/20 border border-blue-900/50 rounded-lg text-[11px] space-y-1">
                          <div className="text-slate-200 font-semibold flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-green-500" />
                              Koordinator Terpilih: <strong className="text-white">{selected.koordinatorName}</strong>
                            </span>
                            <span className="text-blue-400 font-mono font-bold">{selected.orderId}</span>
                          </div>
                          <div className="text-slate-400 flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
                            <span>WA: <strong className="text-slate-300">{selected.koordinatorWhatsapp}</strong></span>
                            <span>Klub: <strong className="text-slate-300">{selected.koordinatorKlub || "-"}</strong></span>
                            <span>Domisili: <strong className="text-slate-300">{selected.koordinatorKabupatenKota || "-"}, {selected.koordinatorProvinsi || "-"}</strong></span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Custom Order ID (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.orderId}
                          onChange={(e) => setAddForm({ ...addForm, orderId: e.target.value })}
                          placeholder="Kosongkan untuk otomatis ORD-ADM-..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Nama Koordinator (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.koordinatorName}
                          onChange={(e) => setAddForm({ ...addForm, koordinatorName: e.target.value })}
                          placeholder="Kosongkan jika sama dengan nama peserta"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">WhatsApp Koordinator (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.koordinatorWhatsapp}
                          onChange={(e) => setAddForm({ ...addForm, koordinatorWhatsapp: e.target.value })}
                          placeholder="08..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Klub / Lembaga Koordinator (Opsional)</label>
                        <input
                          type="text"
                          value={addForm.koordinatorKlub}
                          onChange={(e) => setAddForm({ ...addForm, koordinatorKlub: e.target.value })}
                          placeholder="Asal klub koordinator..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: BIODATA PESERTA / OFFICIAL */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  2. Biodata Peserta / Official
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      value={addForm.name}
                      onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                      placeholder="Nama lengkap..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">WhatsApp Atlet/Official</label>
                    <input
                      type="text"
                      value={addForm.whatsapp}
                      onChange={(e) => setAddForm({ ...addForm, whatsapp: e.target.value })}
                      placeholder="08..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Jenis Kelamin</label>
                    <select
                      value={addForm.gender}
                      onChange={(e) => setAddForm({ ...addForm, gender: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    >
                      <option value="L">Laki-laki (L)</option>
                      <option value="P">Perempuan (P)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Tanggal Lahir</label>
                    <input
                      type="date"
                      value={addForm.birthDate}
                      onChange={(e) => setAddForm({ ...addForm, birthDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">NISN (Jika Pelajar)</label>
                    <input
                      type="text"
                      value={addForm.nisn}
                      onChange={(e) => setAddForm({ ...addForm, nisn: e.target.value })}
                      placeholder="10 digit atau -"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Klub / Kontingen Atlet</label>
                    <input
                      type="text"
                      value={addForm.kontingen}
                      onChange={(e) => setAddForm({ ...addForm, kontingen: e.target.value })}
                      placeholder="Kosongkan jika sama dengan koordinator"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Asal Sekolah (Jika Pelajar)</label>
                    <input
                      type="text"
                      value={addForm.asalSekolah}
                      onChange={(e) => setAddForm({ ...addForm, asalSekolah: e.target.value })}
                      placeholder="Contoh: SMA Negeri 1..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">No. KTA (FESPATI)</label>
                    <input
                      type="text"
                      value={addForm.noKta}
                      onChange={(e) => setAddForm({ ...addForm, noKta: e.target.value })}
                      placeholder="No. KTA atau -"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Kabupaten / Kota Atlet</label>
                    <input
                      type="text"
                      value={addForm.kabupatenKota}
                      onChange={(e) => setAddForm({ ...addForm, kabupatenKota: e.target.value })}
                      placeholder="Kosongkan jika sama dengan koordinator"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Provinsi Atlet</label>
                    <input
                      type="text"
                      value={addForm.provinsi}
                      onChange={(e) => setAddForm({ ...addForm, provinsi: e.target.value })}
                      placeholder="Kosongkan jika sama dengan koordinator"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Tag Evaluasi / Penjaringan</label>
                    <input
                      type="text"
                      value={addForm.evaluationTag}
                      onChange={(e) => setAddForm({ ...addForm, evaluationTag: e.target.value })}
                      placeholder="Contoh: SELEKCAB (Opsional)"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Kosongkan jika peserta reguler. Isi dengan tag khusus untuk keperluan evaluasi kontingen.</p>
                  </div>
                </div>
              </div>

              {/* SECTION 3: KATEGORI & STATUS PEMBAYARAN */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    3. Pilih Kategori Perlombaan / Official *
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    {addForm.categoryIds.length} Kategori Dipilih
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {categories.map((c) => {
                    const isSelected = addForm.categoryIds.includes(c.id);
                    const isFreePass = addFreePassCategoryIds.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-lg border transition-all space-y-1.5 ${
                          isSelected
                            ? "bg-red-950/30 border-red-500/80 text-white"
                            : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div
                          onClick={() => toggleCategoryInAdd(c.id)}
                          className="flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${
                                isSelected
                                  ? "bg-red-600 border-red-500 text-white"
                                  : "border-slate-700 bg-slate-950"
                              }`}
                            >
                              {isSelected ? "✓" : ""}
                            </div>
                            <span className="font-medium text-xs truncate">{c.name}</span>
                          </div>
                          {c.isOfficial && (
                            <span className="text-[10px] bg-amber-900/50 text-amber-300 px-1.5 py-0.5 rounded border border-amber-700/50 font-semibold shrink-0">
                              Official
                            </span>
                          )}
                        </div>

                        {isSelected && (
                          <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between pl-6">
                            <label
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 cursor-pointer text-[10px] text-amber-300 select-none"
                            >
                              <input
                                type="checkbox"
                                checked={isFreePass}
                                onChange={() => toggleFreePassInAdd(c.id)}
                                className="rounded border-amber-700 text-amber-500 focus:ring-amber-500 w-3 h-3"
                              />
                              <span>Free Pass (Rp 0)</span>
                            </label>
                            {isFreePass && (
                              <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded font-bold">
                                GRATIS
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <label className="block text-slate-400 mb-1 font-medium">Status Pembayaran</label>
                  <select
                    value={addForm.paymentStatus}
                    onChange={(e) => setAddForm({ ...addForm, paymentStatus: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="LUNAS">LUNAS (Langsung Diberi Akses & G-BT)</option>
                    <option value="PENDING">PENDING (Menunggu Pembayaran)</option>
                    <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                    <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                    <option value="DITOLAK">DITOLAK</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS (Fixed Footer) */}
              <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{submittingAdd ? "Menyimpan..." : "Simpan Peserta / Official"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
