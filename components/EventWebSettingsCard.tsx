"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import {
  Globe,
  Save,
  Lock,
  Unlock,
  CreditCard,
  Phone,
  FileText,
  MessageCircle,
  HelpCircle,
  CheckCircle,
  Plus,
  Trash2,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  activeEventSlug: string;
  eventId: string;
  eventName: string;
}

export default function EventWebSettingsCard({ activeEventSlug, eventId, eventName }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [description, setDescription] = useState("");
  const [apresiasiJuara, setApresiasiJuara] = useState("");
  const [thbUrl, setThbUrl] = useState("");
  const [wagUrl, setWagUrl] = useState("");
  const [skPemenangUrl, setSkPemenangUrl] = useState("");
  const [allowMultipleCategories, setAllowMultipleCategories] = useState(false);

  // Jadwal & Gembok Pendaftaran
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("23:59");
  const [isLocked, setIsLocked] = useState(false);
  const [lockMessage, setLockMessage] = useState("");

  // Bank Info
  const [bankName, setBankName] = useState("BCA");
  const [accountNumber, setAccountNumber] = useState("4460447688");
  const [accountName, setAccountName] = useState("Ratih");

  // Contacts
  const [contacts, setContacts] = useState<Array<{ name: string; phone: string }>>([]);

  const loadData = async () => {
    if (!activeEventSlug) return;
    setLoading(true);
    try {
      const res = await fetchApi(`/events/public/${activeEventSlug}`);
      if (res.success && res.event) {
        const ev = res.event;
        setDescription(ev.description || "");
        setApresiasiJuara(ev.apresiasiJuara || "");
        setThbUrl(ev.thbUrl || "");
        setWagUrl(ev.wagUrl || "");
        setSkPemenangUrl(ev.skPemenangUrl || "");
        setAllowMultipleCategories(Boolean(ev.allowMultipleCategories));
        setEndDate(ev.registrationEndDate || "");
        setEndTime(ev.registrationEndTime || "23:59");
        setIsLocked(Boolean(ev.isRegistrationLocked));
        setLockMessage(ev.registrationLockMessage || "");

        if (ev.bankInfo) {
          setBankName(ev.bankInfo.bank || "BCA");
          setAccountNumber(ev.bankInfo.accountNumber || "4460447688");
          setAccountName(ev.bankInfo.accountName || "Ratih");
        }
        setContacts(ev.contacts || []);
      }
    } catch (err: any) {
      toast.error("Gagal memuat pengaturan web event");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeEventSlug]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetchApi(`/admin/events/${eventId || activeEventSlug}/web-config`, {
        method: "PATCH",
        body: JSON.stringify({
          description,
          web: {
            description,
            apresiasiJuara,
            thbUrl,
            wagUrl,
            skPemenangUrl,
            allowMultipleCategories,
            registration: {
              endDate,
              endTime,
              isLocked,
              lockMessage,
            },
            bankInfo: {
              bank: bankName,
              accountNumber,
              accountName,
            },
            contacts,
          },
        }),
      });

      if (res.success) {
        toast.success(res.message || "Pengaturan publikasi website berhasil disimpan!");
      } else {
        toast.error(res.message || "Gagal menyimpan pengaturan");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan saat menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const handleAddContact = () => {
    setContacts([...contacts, { name: "", phone: "" }]);
  };

  const handleRemoveContact = (idx: number) => {
    setContacts(contacts.filter((_, i) => i !== idx));
  };

  const handleUpdateContact = (idx: number, field: "name" | "phone", val: string) => {
    const next = [...contacts];
    next[idx][field] = val;
    setContacts(next);
  };

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">
        Memuat pengaturan website sangsakala-web...
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xl">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Publikasi Website (sangsakala.com)</h2>
              <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Live Portal
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Kelola deskripsi landing page, jadwal pendaftaran, gembok form, link THB, WAG, dan rekening bank
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
        >
          <Save className={`w-4 h-4 ${saving ? "animate-spin" : ""}`} />
          <span>{saving ? "Menyimpan..." : "Simpan Pengaturan Web"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        {/* Kolom 1: Informasi Event & Registrasi */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold">Deskripsi Lengkap Event (Landing Page):</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi kejuaraan yang tampil di sangsakala.com/events/..."
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold">Apresiasi Juara / Total Hadiah:</label>
            <input
              type="text"
              value={apresiasiJuara}
              onChange={(e) => setApresiasiJuara(e.target.value)}
              placeholder="Contoh: Total Hadiah Pembinaan Rp 35 Juta + Medali & Sertifikat"
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Gembok & Batas Pendaftaran */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="font-bold text-white flex items-center gap-1.5">
                  {isLocked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5 text-emerald-400" />}
                  Status Gembok Pendaftaran
                </span>
                <p className="text-[11px] text-slate-400">
                  {isLocked ? "Formulir pendaftaran ditutup sementara." : "Pendaftaran terbuka untuk umum."}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isLocked}
                  onChange={(e) => setIsLocked(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>

            {isLocked && (
              <div className="space-y-1">
                <label className="text-slate-400 text-[11px]">Pesan Saat Pendaftaran Terkunci:</label>
                <input
                  type="text"
                  value={lockMessage}
                  onChange={(e) => setLockMessage(e.target.value)}
                  placeholder="Contoh: Pendaftaran ditutup karena kuota telah terpenuhi."
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/60">
              <div>
                <label className="text-slate-400 text-[11px]">Tanggal Batas Pendaftaran:</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-[11px]">Jam Batas (WIB):</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Kolom 2: Tautan Komunikasi, Rekening Bank & Helpdesk */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold">Link Technical Handbook (THB PDF):</label>
            <input
              type="text"
              value={thbUrl}
              onChange={(e) => setThbUrl(e.target.value)}
              placeholder="Contoh: /thb/THB-IHC-2026.pdf atau https://drive.google.com/..."
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-[11px]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold">Link Grup WhatsApp (WAG) Peserta:</label>
            <input
              type="text"
              value={wagUrl}
              onChange={(e) => setWagUrl(e.target.value)}
              placeholder="Contoh: https://chat.whatsapp.com/..."
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-[11px]"
            />
          </div>

          {/* Rekening Pembayaran Manual */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <span className="font-bold text-white flex items-center gap-1.5 text-xs">
              <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
              Rekening Bank Tujuan Transfer Manual
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-slate-400 text-[11px]">Bank:</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="BCA / Mandiri"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold"
                />
              </div>
              <div>
                <label className="text-slate-400 text-[11px]">No. Rekening:</label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="4460447688"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-slate-400 text-[11px]">Atas Nama:</label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Ratih"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Helpdesk Panitia */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                Nomor Kontak Helpdesk / Panitia
              </span>
              <button
                type="button"
                onClick={handleAddContact}
                className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Tambah Kontak
              </button>
            </div>

            <div className="space-y-2">
              {contacts.map((c, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) => handleUpdateContact(idx, "name", e.target.value)}
                    placeholder="Nama Kontak (misal: Admin Konfirmasi)"
                    className="w-1/2 bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
                  />
                  <input
                    type="text"
                    value={c.phone}
                    onChange={(e) => handleUpdateContact(idx, "phone", e.target.value)}
                    placeholder="No. WA (0812... / WAG ID)"
                    className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveContact(idx)}
                    className="p-1.5 text-red-400 hover:text-white bg-red-950/40 hover:bg-red-900 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
