"use client";

import React from "react";
import { Edit2, X, Trash2, Save, ExternalLink, Camera, Tag, Layers, Plus } from "lucide-react";
import { toast } from "sonner";

interface ParticipantEditModalProps {
  editingPart: any | null;
  onClose: () => void;
  editForm: any;
  setEditForm: React.Dispatch<React.SetStateAction<any>>;
  categories: any[];
  ordersSummary: any[];
  handleSaveEdit: (e: React.FormEvent) => void;
  handleDeleteParticipant: (participant: any) => void;
  saving: boolean;
  openPhotoModal: (title: string, subtitle: string, url: string) => void;
  getScoreViewerBaseUrl: () => string;
  getPhotoUrl: (url: string) => string;
  updatingCatStatusId: string | null;
  handleChangeCategoryStatus: (pCatId: string, status: string) => void;
  togglingFreePassCatId: string | null;
  handleToggleCategoryFreePass: (pCatId: string, isFreePass: boolean) => void;
  removingCatId: string | null;
  handleRemoveCategory: (catId: string, catName: string) => void;
  selectedNewCat: string;
  setSelectedNewCat: (catId: string) => void;
  newCatStatus: string;
  setNewCatStatus: (status: string) => void;
  isNewCatFreePass: boolean;
  setIsNewCatFreePass: (val: boolean) => void;
  addingCat: boolean;
  handleAddCategory: () => void;
}

export function ParticipantEditModal({
  editingPart,
  onClose,
  editForm,
  setEditForm,
  categories,
  ordersSummary,
  handleSaveEdit,
  handleDeleteParticipant,
  saving,
  openPhotoModal,
  getScoreViewerBaseUrl,
  getPhotoUrl,
  updatingCatStatusId,
  handleChangeCategoryStatus,
  togglingFreePassCatId,
  handleToggleCategoryFreePass,
  removingCatId,
  handleRemoveCategory,
  selectedNewCat,
  setSelectedNewCat,
  newCatStatus,
  setNewCatStatus,
  isNewCatFreePass,
  setIsNewCatFreePass,
  addingCat,
  handleAddCategory,
}: ParticipantEditModalProps) {
  if (!editingPart) return null;

  return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header (Fixed) */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-red-400" />
                  <span>Full Edit Peserta & Kategori</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  {editingPart.uniqueId} — <strong className="text-slate-200">{editingPart.name}</strong>
                </p>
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
            <form onSubmit={handleSaveEdit} className="flex-1 flex flex-col overflow-hidden text-xs">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
                {/* SECTION 1: BIODATA ATLET */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">1. Biodata Atlet</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Email</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Jenis Kelamin</label>
                    <select
                      value={editForm.gender}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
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
                      value={editForm.birthDate}
                      onChange={(e) => setEditForm({ ...editForm, birthDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Asal Sekolah</label>
                    <input
                      type="text"
                      value={editForm.asalSekolah}
                      onChange={(e) => setEditForm({ ...editForm, asalSekolah: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="Contoh: SMA 1..."
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">NISN</label>
                    <input
                      type="text"
                      value={editForm.nisn}
                      onChange={(e) => setEditForm({ ...editForm, nisn: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="10 digit NISN atau -"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">No. KTA (FESPATI)</label>
                    <input
                      type="text"
                      value={editForm.noKta}
                      onChange={(e) => setEditForm({ ...editForm, noKta: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="No. KTA atau -"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Klub / Kontingen</label>
                    <input
                      type="text"
                      value={editForm.kontingen}
                      onChange={(e) => setEditForm({ ...editForm, kontingen: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Nomor WhatsApp</label>
                    <input
                      type="text"
                      value={editForm.whatsapp}
                      onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Kabupaten / Kota</label>
                    <input
                      type="text"
                      value={editForm.kabupatenKota}
                      onChange={(e) => setEditForm({ ...editForm, kabupatenKota: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="Contoh: Purwakarta / Kab. Bandung"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Provinsi</label>
                    <input
                      type="text"
                      value={editForm.provinsi}
                      onChange={(e) => setEditForm({ ...editForm, provinsi: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="Contoh: Jawa Barat"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Tag Evaluasi / Penjaringan</label>
                    <input
                      type="text"
                      value={editForm.evaluationTag}
                      onChange={(e) => setEditForm({ ...editForm, evaluationTag: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                      placeholder="Contoh: SELEKCAB (Opsional)"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Kosongkan jika peserta reguler. Isi dengan tag khusus untuk keperluan evaluasi kontingen.</p>
                  </div>
                </div>
              </div>

              {/* SECTION 2: INFORMASI ORDER & KOORDINATOR */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-blue-400" />
                    <span>2. Informasi Order & Koordinator</span>
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {editingPart.orderMembersCount || 1} Peserta di Order ini
                  </span>
                </div>

                <div className="p-3 bg-blue-950/20 border border-blue-800/40 rounded-lg text-[11px] text-blue-300 leading-relaxed">
                  💡 <strong>Penggabungan / Pindah Order:</strong> Anda dapat mengubah <strong>Order ID</strong> untuk memindahkan atau menggabungkan peserta ini ke grup/invoice lain. Koordinator akan otomatis menyesuaikan dengan Order tujuan, sedangkan Klub & Lokasi atlet di atas <u>tidak akan terhapus</u>.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">
                      Order ID (Grup Tagihan)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editForm.orderId}
                        onChange={(e) => setEditForm({ ...editForm, orderId: e.target.value })}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                        placeholder="Contoh: ORD-XXXXXX"
                      />
                      <select
                        value={ordersSummary.some((o) => o.orderId === editForm.orderId) ? editForm.orderId : ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const targetOrder = ordersSummary.find((o) => o.orderId === val);
                          if (targetOrder) {
                            setEditForm((prev: any) => ({
                              ...prev,
                              orderId: targetOrder.orderId,
                              koordinatorName: targetOrder.koordinatorName !== "-" ? targetOrder.koordinatorName : "",
                              koordinatorWhatsapp: targetOrder.koordinatorWhatsapp !== "-" ? targetOrder.koordinatorWhatsapp : "",
                              koordinatorEmail: targetOrder.koordinatorEmail !== "-" ? targetOrder.koordinatorEmail : "",
                              koordinatorKlub: targetOrder.koordinatorKlub !== "-" ? targetOrder.koordinatorKlub : "",
                              koordinatorProvinsi: targetOrder.koordinatorProvinsi !== "-" ? targetOrder.koordinatorProvinsi : "",
                              koordinatorKabupatenKota: targetOrder.koordinatorKabupatenKota !== "-" ? targetOrder.koordinatorKabupatenKota : "",
                            }));
                            toast.success(
                              `Order ${targetOrder.orderId} dipilih. Data koordinator diselaraskan ke: ${targetOrder.koordinatorName}`
                            );
                          }
                        }}
                        className="bg-slate-900 border border-slate-700 text-slate-300 text-xs rounded-lg px-2 focus:outline-none focus:border-blue-500 max-w-[150px] cursor-pointer"
                        title="Pilih dari Order yang ada untuk digabungkan"
                      >
                        <option value="">-- Pilih Order Tujuan --</option>
                        {ordersSummary.map((o) => (
                          <option key={o.orderId} value={o.orderId}>
                            {o.orderId} — {o.koordinatorName} ({o.koordinatorKlub || "No Club"})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Banner Info Order Terpilih */}
                    {(() => {
                      const selected = ordersSummary.find((o) => o.orderId === editForm.orderId);
                      if (!selected) return null;
                      return (
                        <div className="mt-2 p-2.5 bg-blue-950/30 border border-blue-800/40 rounded-lg text-[11px] flex items-center justify-between">
                          <div className="text-blue-300">
                            <span className="font-semibold text-white">Order Terpilih:</span>{" "}
                            {selected.orderId} — {selected.koordinatorName} ({selected.koordinatorKlub || "No Club"})
                          </div>
                          <span className="text-[10px] bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded font-mono font-semibold">
                            {selected.count} Peserta
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Nama Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorName}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">WhatsApp Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorWhatsapp}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorWhatsapp: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Email Koordinator</label>
                    <input
                      type="email"
                      value={editForm.koordinatorEmail}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorEmail: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Klub Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorKlub}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorKlub: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Kabupaten/Kota Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorKabupatenKota}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorKabupatenKota: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Provinsi Koordinator</label>
                    <input
                      type="text"
                      value={editForm.koordinatorProvinsi}
                      onChange={(e) => setEditForm({ ...editForm, koordinatorProvinsi: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Checkbox Terapkan ke semua di Order ini */}
                <div className="pt-2 border-t border-slate-800/80">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editForm.updateAllInOrder}
                      onChange={(e) => setEditForm({ ...editForm, updateAllInOrder: e.target.checked })}
                      className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4 mt-0.5"
                    />
                    <div>
                      <span className="text-slate-200 font-semibold text-xs">
                        Terapkan perubahan Koordinator ke SEMUA peserta dalam Order ini ({editingPart.orderMembersCount || 1} peserta)
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Jika dicentang, nama, WA, email, klub, dan domisili koordinator di atas akan diperbarui serentak untuk seluruh peserta di grup {editForm.orderId || editingPart.orderId}.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* SECTION 3: MANAJEMEN KATEGORI YANG DIIKUTI */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    3. Kategori Perlombaan yang Diikuti
                  </h3>
                  <span className="text-[10px] text-slate-500">
                    {editingPart.categories?.length || 0} Kategori Aktif
                  </span>
                </div>

                {/* List Badges Kategori Saat Ini */}
                <div className="flex flex-col gap-2">
                  {editingPart.categories && editingPart.categories.length > 0 ? (
                    editingPart.categories.map((c: any) => (
                      <div
                        key={c.categoryId || c.pCatId}
                        className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 text-slate-200 p-2.5 rounded-lg text-xs"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <Tag className="w-3.5 h-3.5 text-red-400" />
                          <span className="font-semibold text-white">{c.categoryName}</span>
                          
                          <select
                            value={c.paymentStatus || "PENDING"}
                            disabled={!c.pCatId || c.pCatId.startsWith("new-") || updatingCatStatusId === c.pCatId}
                            onChange={(e) => handleChangeCategoryStatus(c.pCatId, e.target.value)}
                            className={`text-[11px] font-bold rounded px-2 py-0.5 border cursor-pointer ${
                              c.paymentStatus === "LUNAS"
                                ? "bg-emerald-950/70 text-emerald-300 border-emerald-600/70"
                                : c.paymentStatus === "MENUNGGU_VALIDASI" || c.paymentStatus === "REVISI_BUKTI"
                                ? "bg-amber-950/70 text-amber-300 border-amber-600/70"
                                : c.paymentStatus === "DITOLAK"
                                ? "bg-rose-950/70 text-rose-300 border-rose-600/70"
                                : "bg-slate-950 text-slate-300 border-slate-700"
                            }`}
                            title="Ubah status pembayaran hanya untuk kategori ini"
                          >
                            <option value="LUNAS">LUNAS</option>
                            <option value="PENDING">PENDING</option>
                            <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                            <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                            <option value="DITOLAK">DITOLAK</option>
                          </select>

                          {c.gbtLabel && c.gbtLabel !== "-" && (
                            <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 font-bold">
                              GBT: {c.gbtLabel}
                            </span>
                          )}
                          {c.isFreePass && (
                            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
                              🎁 Free Pass
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 ml-auto">
                          {c.pCatId && (
                            <button
                              type="button"
                              disabled={!c.pCatId || c.pCatId.startsWith("new-") || togglingFreePassCatId === c.pCatId}
                              onClick={() => handleToggleCategoryFreePass(c.pCatId, !c.isFreePass)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-all cursor-pointer disabled:opacity-50 ${
                                c.isFreePass
                                  ? "bg-amber-950/50 text-amber-300 border-amber-700/60 hover:bg-amber-900/60"
                                  : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                              }`}
                              title={c.isFreePass ? "Batalkan status Free Pass" : "Jadikan kategori ini Free Pass (Rp 0)"}
                            >
                              {togglingFreePassCatId === c.pCatId
                                ? "Memproses..."
                                : c.isFreePass
                                ? "Batalkan Free Pass"
                                : "⭐ Jadikan Free Pass"}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={removingCatId === c.categoryId}
                            onClick={() => handleRemoveCategory(c.categoryId, c.categoryName)}
                            className="text-slate-400 hover:text-red-400 hover:bg-red-500/10 p-1.5 rounded transition-colors cursor-pointer"
                            title={`Hapus dari ${c.categoryName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-500 italic">Belum terdaftar di kategori apapun.</span>
                  )}
                </div>

                {/* Form Tambah Kategori Baru */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <select
                      value={selectedNewCat}
                      onChange={(e) => setSelectedNewCat(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="">-- Tambah ke Kategori Lain --</option>
                      {categories
                        .filter((c) => !editingPart.categories?.some((ec: any) => ec.categoryId === c.id))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.isOfficial ? "(Official)" : ""}
                          </option>
                        ))}
                    </select>

                    <select
                      value={newCatStatus}
                      onChange={(e) => setNewCatStatus(e.target.value)}
                      disabled={isNewCatFreePass}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                      title="Status pembayaran awal kategori ini"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="LUNAS">LUNAS</option>
                      <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                      <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                      <option value="DITOLAK">DITOLAK</option>
                    </select>

                    <button
                      type="button"
                      disabled={!selectedNewCat || addingCat}
                      onClick={handleAddCategory}
                      className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{addingCat ? "Menambah..." : "Tambah Kategori"}</span>
                    </button>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] text-slate-300">
                    <input
                      type="checkbox"
                      checked={isNewCatFreePass}
                      onChange={(e) => setIsNewCatFreePass(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <span>Daftarkan kategori baru ini sebagai <strong className="text-amber-400">Free Pass (Rp 0 & LUNAS)</strong></span>
                  </label>
                </div>
              </div>

              {/* SECTION 4: STATUS PEMBAYARAN & ABSEN */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  4. Status Pembayaran & Kehadiran
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Status Pembayaran Global</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                    >
                      <option value="LUNAS">LUNAS</option>
                      <option value="PENDING">PENDING</option>
                      <option value="MENUNGGU_VALIDASI">MENUNGGU VALIDASI</option>
                      <option value="REVISI_BUKTI">PENGAJUAN ULANG</option>
                      <option value="DITOLAK">DITOLAK</option>
                    </select>
                    <label className="flex items-start gap-2 mt-2 cursor-pointer select-none text-[11px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={editForm.updateAllCategoriesStatus || false}
                        onChange={(e) => setEditForm({ ...editForm, updateAllCategoriesStatus: e.target.checked })}
                        className="rounded border-slate-700 text-red-600 focus:ring-red-500 w-3.5 h-3.5 mt-0.5"
                      />
                      <span>Terapkan status di atas ke <strong>SEMUA kategori</strong> atlet ini saat tombol simpan ditekan</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Status Absensi Lapangan</label>
                    <div className="flex items-center gap-3 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.hadir}
                          onChange={(e) => setEditForm({ ...editForm, hadir: e.target.checked })}
                          className="rounded border-slate-700 text-red-600 focus:ring-red-500 w-4 h-4"
                        />
                        <span className="text-slate-200 font-semibold">Tandai Sudah Hadir (Absen)</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS (Fixed Footer) */}
              <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDeleteParticipant(editingPart)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-200 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Peserta</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/30 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Menyimpan..." : "Simpan Seluruh Perubahan"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
  );
}
