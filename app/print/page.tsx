"use client";

import {useEffect, useState, useMemo} from "react";
import {fetchApi} from "@/lib/api";
import {
 Printer,
 FileText,
 Award,
 CreditCard,
 Target,
 RefreshCw,
 Swords,
 UserCheck,
 Users,
 Image,
 CheckSquare,
 Square,
 Check,
 X,
 Settings,
 Save,
} from "lucide-react";
import {toast} from "sonner";
import {sortCategoriesCanonical} from "@/lib/categoryOrder";
import CertificateSettingsCard from "@/components/CertificateSettingsCard";

// Enkripsi Sandi Geser Caesar Cipher (+3) Salt SS26 persis GenerateScoringSheet.js
const SECRET_KEY = "SS26";
function encryptQRText(text: string): string {
 const salted = SECRET_KEY + "*" + text;
 let encrypted = "";
 for (let i = 0; i < salted.length; i++) {
  const charCode = salted.charCodeAt(i);
  if (charCode >= 65 && charCode <= 90) {
   // A-Z
   encrypted += String.fromCharCode(((charCode - 65 + 3) % 26) + 65);
  } else if (charCode >= 97 && charCode <= 122) {
   // a-z
   encrypted += String.fromCharCode(((charCode - 97 + 3) % 26) + 97);
  } else {
   encrypted += salted.charAt(i);
  }
 }
 return encrypted;
}

export default function PrintCenterPage() {
 const [categories, setCategories] = useState<any[]>([]);
 const [selectedCatId, setSelectedCatId] = useState("");
 const [docType, setDocType] = useState<"scoring" | "certificate" | "etiket">(
  "scoring",
 );
 const [selectedTahap, setSelectedTahap] = useState<
  "kualifikasi" | "eliminasi" | "aduan"
 >("kualifikasi");
 const [attendanceFilter, setAttendanceFilter] = useState<"hadir" | "all">(
  "hadir",
 );
 const [photoFilter, setPhotoFilter] = useState<"has_photo" | "all">("all");
 const [selectedEtiketIds, setSelectedEtiketIds] = useState<Set<string>>(
  new Set(),
 );
 const [selectedGelombang, setSelectedGelombang] = useState("all");
 const [selectedAduanRound, setSelectedAduanRound] = useState<
  "all" | "r32" | "r16" | "r8" | "r4" | "final"
 >("all");
 const [aduanMatches, setAduanMatches] = useState<any[]>([]);

 const filteredAduanMatches = useMemo(() => {
  if (selectedAduanRound === "all") return aduanMatches;
  if (selectedAduanRound === "final") {
   return aduanMatches.filter((m) => m.roundKey === "final" || m.roundKey === "j3");
  }
  return aduanMatches.filter((m) => m.roundKey === selectedAduanRound);
 }, [aduanMatches, selectedAduanRound]);
 const [namaWasit, setNamaWasit] = useState("");
 const [showCertBg, setShowCertBg] = useState(true);
 const [certificateConfig, setCertificateConfig] = useState<any>(null);
 const [isCertSettingsOpen, setIsCertSettingsOpen] = useState(false);
 const [activeEventSlug, setActiveEventSlug] = useState("");
 const [activeEventName, setActiveEventName] = useState("");
 const [slots, setSlots] = useState<any[]>([]);
 const [loading, setLoading] = useState(false);
 const [editedJuara, setEditedJuara] = useState<Record<string, string>>({});
 const [isSavingJuara, setIsSavingJuara] = useState<Record<string, boolean>>({});
 const [categoryOffsets, setCategoryOffsets] = useState<{
  [catId: string]: number;
 }>({});

 const loadCategoryOffsets = async (sortedCategories: any[]) => {
  try {
   const offsetMap: {[catId: string]: number} = {};
   let currentOffset = 0;

   const results = await Promise.all(
    sortedCategories.map((cat) => fetchApi(`/admin/gbt/${cat.id}`)),
   );

   sortedCategories.forEach((cat, index) => {
    const res = results[index];
    const catSlots = res?.success && Array.isArray(res.slots) ? res.slots : [];
    offsetMap[cat.id] = currentOffset;
    currentOffset += catSlots.length;
   });

   setCategoryOffsets(offsetMap);
  } catch (err: any) {
   console.error("Gagal menghitung offset sertifikat:", err);
  }
 };

 const loadCategories = async () => {
  try {
   const res = await fetchApi("/admin/stats");
   if (res.success && res.categories) {
    const sorted = sortCategoriesCanonical(res.categories);
    setCategories(sorted);
    if (sorted.length > 0) setSelectedCatId(sorted[0].id);

    // Pre-calculate cumulative offsets for continuous certificate numbering
    loadCategoryOffsets(sorted);
   }
  } catch (err: any) {
   toast.error("Gagal memuat kategori");
  }
 };

 const loadSlots = async (
  catId = selectedCatId,
  tahap = selectedTahap,
  type = docType,
 ) => {
  if (!catId) return;
  setLoading(true);
  try {
   if (type === "scoring" && tahap === "aduan") {
    const roundParam =
     selectedAduanRound !== "all" ? `&round=${selectedAduanRound}` : "";
    const res = await fetchApi(
     `/admin/gbt/aduan/preview/${catId}?targetRound=${selectedAduanRound === "all" ? "" : selectedAduanRound}`,
    );
    if (res.success) {
     const matches = res.matches || [];
     setAduanMatches(matches);
     setSlots([]);
    }
   } else {
    const queryTahap = type === "scoring" ? tahap : "kualifikasi";
    const res = await fetchApi(`/admin/gbt/${catId}?tahap=${queryTahap}`);
    if (res.success) {
     const fetchedSlots = res.slots || [];
     if (type === "certificate") {
      fetchedSlots.sort((a: any, b: any) => (a.certificateNumber || "").localeCompare(b.certificateNumber || ""));
     }
     setSlots(fetchedSlots);
     const initialPick = new Set<string>();
     fetchedSlots.forEach((s: any, idx: number) => {
      initialPick.add(s.pCatId || s.uniqueId || String(idx));
     });
     setSelectedEtiketIds(initialPick);
     setAduanMatches([]);
    }
   }
  } catch (err: any) {
   toast.error("Gagal memuat data atlet");
  } finally {
   setLoading(false);
  }
 };

  const loadCertificateConfig = async () => {
   try {
    const res = await fetchApi("/admin/certificate-config");
    if (res.success && res.certificate) {
     setCertificateConfig(res.certificate);
     if (res.eventSlug) setActiveEventSlug(res.eventSlug);
     if (res.eventName) setActiveEventName(res.eventName);
    }
   } catch (err: any) {
    console.error("Gagal memuat konfigurasi e-sertifikat:", err);
   }
  };

  useEffect(() => {
   loadCategories();
   loadCertificateConfig();
  }, []);

 useEffect(() => {
  if (selectedCatId) {
   loadSlots(selectedCatId, selectedTahap, docType);
  }
 }, [selectedCatId, selectedTahap, docType, selectedAduanRound]);

   
  const handleSyncCert = async () => {
    if (!confirm('Yakin ingin mensinkronkan semua Nomor Sertifikat ke Database? Proses ini memakan waktu beberapa detik.')) return;
    try {
      const activeEventId = categories.find((c: any) => c.id === selectedCatId)?.eventId || (categories[0] as any)?.eventId;
      const data = await fetchApi('/admin/gbt/aduan/sync-certificates', {
        method: 'POST',
        body: JSON.stringify({
          eventId: activeEventId,
          categoryId: selectedCatId || undefined,
        }),
      });
      if (data.success) {
        alert(`Berhasil mensinkronkan ${data.totalSynced} Sertifikat!`);
      } else {
        alert('Gagal: ' + data.message);
      }
    } catch (err) {
      alert('Terjadi kesalahan jaringan.');
    }
  };

  
  const handleUpdateJuaraLabel = async (pCatId: string) => {
    const newLabel = editedJuara[pCatId];
    if (newLabel === undefined) return;
    setIsSavingJuara(prev => ({ ...prev, [pCatId]: true }));
    try {
      const data = await fetchApi('/admin/gbt/aduan/update-juara', { method: 'POST', body: JSON.stringify({ pCatId, juaraLabel: newLabel }) });
      if (data.success) {
        setSlots(prev => prev.map(s => s.pCatId === pCatId ? { ...s, juaraLabel: newLabel } : s));
        alert('Berhasil disimpan & disinkronkan ke Dasbor!');
      } else {
        alert('Gagal: ' + data.message);
      }
    } catch (err) {
      alert('Terjadi kesalahan jaringan.');
    } finally {
      setIsSavingJuara(prev => ({ ...prev, [pCatId]: false }));
    }
  };

  const handleClearJuara = async () => {
    if (!selectedCatId || selectedCatId === 'all') {
      alert('Pilih satu kategori spesifik (bukan Semua Kategori).');
      return;
    }
    if (!confirm('Yakin ingin membersihkan semua status juara untuk kategori ini?')) return;
    try {
      const data = await fetchApi(`/admin/gbt/aduan/clear-juara/${selectedCatId}`, { method: 'POST' });
      if (data.success) {
        alert('Berhasil membersihkan status juara!');
        loadSlots(selectedCatId, selectedTahap, docType);
      } else {
        alert('Gagal: ' + data.message);
      }
    } catch (err) {
      alert('Error: ' + (err as Error).message);
    }
  };

  const handlePrint = () => {
  window.print();
 };

 // Helper Pick All & Unpick All untuk E-Tiket
 const handlePickAllEtiket = (currentList: any[]) => {
  const next = new Set(selectedEtiketIds);
  currentList.forEach((s, idx) => {
   next.add(s.pCatId || s.uniqueId || String(idx));
  });
  setSelectedEtiketIds(next);
 };

 const handleUnpickAllEtiket = (currentList: any[]) => {
  const next = new Set(selectedEtiketIds);
  currentList.forEach((s, idx) => {
   next.delete(s.pCatId || s.uniqueId || String(idx));
  });
  setSelectedEtiketIds(next);
 };

 const togglePickEtiket = (id: string) => {
  const next = new Set(selectedEtiketIds);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  setSelectedEtiketIds(next);
 };

 // Daftar gelombang unik yang tersedia di data slot aktif
 const availableGelombang = Array.from(
  new Set(
   slots.map((s) => s.gelombang).filter((g) => g !== undefined && g !== null),
  ),
 ).sort((a, b) => Number(a) - Number(b));

 // 1. Filter Gelombang
 const gelombangFilteredSlots =
  selectedGelombang === "all"
   ? slots
   : slots.filter((s) => String(s.gelombang) === selectedGelombang);

 // 2. Filter Kehadiran (Scoring) & Filter Foto (E-Tiket)
 const filteredSlots = gelombangFilteredSlots.filter((s) => {
  if (docType === "scoring" && selectedTahap === "kualifikasi") {
   if (attendanceFilter === "hadir") {
    return Boolean(s.hadir);
   }
  }
  if (docType === "etiket") {
   // Check Photo Filter
   if (photoFilter === "has_photo" && !s.fotoUrl) {
    return false;
   }
  }
  return true;
 });

 const totalInScope = gelombangFilteredSlots.length;
 const totalHadir = gelombangFilteredSlots.filter((s) =>
  Boolean(s.hadir),
 ).length;
 const totalTidakHadir = totalInScope - totalHadir;
 const totalWithPhoto = gelombangFilteredSlots.filter((s) =>
  Boolean(s.fotoUrl),
 ).length;
 const totalNoPhoto = totalInScope - totalWithPhoto;

 const currentCategory = categories.find((c) => c.id === selectedCatId);

 // Parameter dinamis sesuai tahapan pertandingan
 const rambahanCount =
  selectedTahap === "kualifikasi"
   ? currentCategory?.rambahanKualifikasi || 6
   : selectedTahap === "eliminasi"
     ? currentCategory?.rambahanEliminasi || 2
     : currentCategory?.rambahanAduan || 2;

 const arrowCount =
  selectedTahap === "kualifikasi"
   ? currentCategory?.arrowKualifikasi || 6
   : selectedTahap === "eliminasi"
     ? currentCategory?.arrowEliminasi || 6
     : currentCategory?.arrowAduan || 3;

 const renderCompactScoringSheet = (
  participant: any,
  match: any,
  face: string,
 ) => {
  const feeder = face === "A" ? match.feederA : match.feederB;
  const isTrueBye =
   !participant && feeder && String(feeder).toUpperCase() === "BYE";

  if (isTrueBye) {
   return (
    <div className="h-[47%] flex items-center justify-center text-gray-400 text-sm">
     BYE
    </div>
   );
  }

  const p = participant || {
   uniqueId: "-",
   name: feeder || "Menunggu...",
   kontingen: "-",
  };

  const qrPayload = participant
   ? `${p.uniqueId}*${p.name}*${currentCategory?.slug || "kat"}*aduan - ${match.round || ""}*${arrowCount}`
   : "UNDETERMINED";
  const qrEncrypted = participant ? encryptQRText(qrPayload) : "UNDETERMINED";
  const qrIdUrl = participant
   ? `https://quickchart.io/qr?text=${encodeURIComponent(p.uniqueId)}&size=200&margin=1`
   : `https://quickchart.io/qr?text=UNDETERMINED&size=200&margin=1`;
  const qrRunnerUrl = participant
   ? `https://quickchart.io/qr?text=${encodeURIComponent(qrEncrypted)}&size=200&margin=1`
   : `https://quickchart.io/qr?text=UNDETERMINED&size=200&margin=1`;

  return (
   <div className="p-3 print:p-2 sm:p-4 h-[47%] flex flex-col justify-between">
    {/* Header / Biodata Compact */}
     <div className="flex items-center gap-2 mb-2">
      {/* QR ID on the left */}
      {participant ? (
       <div className="flex flex-col items-center bg-gray-50 p-1 rounded border border-gray-300 shrink-0">
        <img
         src={qrIdUrl}
         alt="ID"
         className="w-20 h-20 print:w-20 print:h-20 object-contain"
        />
        <span className="text-[10px] font-mono font-bold mt-0.5">ID QR</span>
       </div>
      ) : (
       <div className="w-[88px] h-[106px] print:w-[88px] print:h-[106px] rounded border border-dashed border-gray-300 shrink-0 bg-transparent" />
      )}

      {/* Target Face & Posisi (Format Standar G-BT: 14-5A) */}
      <div className="h-[106px] px-2 flex-shrink-0 bg-red-600 text-white flex items-center justify-center font-black text-base print:text-sm rounded-lg shadow-sm border border-red-800 tracking-tight text-center min-w-[56px]">
       {match.gelombang || "-"}-{match.bantalan || "-"}{face}
      </div>

      {/* Biodata */}
      <div className="flex-1 bg-gray-50 p-2 rounded border border-gray-300 flex items-center justify-between text-xs self-stretch min-w-0">
       <div className="flex flex-col justify-center min-w-0 flex-1 pr-2">
        <div className="font-mono font-bold text-sm tracking-wide">
         {p.uniqueId}
        </div>
        <div
         className={`font-bold text-sm truncate ${!participant ? "text-red-500 italic" : "text-black"}`}
         title={p.name}>
         {p.name}
        </div>
       </div>
       <div className="text-right flex flex-col justify-center shrink-0">
        <div className="text-[10px] text-gray-500 font-bold">KONTINGEN</div>
        <div className="font-bold text-xs truncate max-w-[130px]">
         {p.kontingen || "-"}
        </div>
       </div>
      </div>

      {/* QR Runner */}
      {participant ? (
       <div className="flex flex-col items-center bg-red-50 p-1 rounded border border-red-300 shrink-0">
        <img
         src={qrRunnerUrl}
         alt="Runner"
         className="w-20 h-20 print:w-20 print:h-20 object-contain"
        />
        <span className="text-[10px] font-mono font-bold text-red-700 mt-0.5">
         RUNNER
        </span>
       </div>
      ) : (
       <div className="w-[88px] h-[106px] print:w-[88px] print:h-[106px] rounded border border-dashed border-gray-300 shrink-0 bg-transparent" />
      )}
     </div>

     {/* Score Table Compact */}
    <table className="w-full table-fixed text-center border-collapse border border-black text-[10px] print:text-[10px]">
     <thead>
      <tr className="bg-gray-200">
       <th
        className="border border-black p-0.5 w-8"
        rowSpan={2}>
        Rmb.
       </th>
       <th
        className="border border-black p-0.5"
        colSpan={arrowCount}>
        Anak Panah (1-{arrowCount})
       </th>
       <th
        className="border border-black p-0.5 w-8"
        rowSpan={2}>
        Jml 5
       </th>
       <th
        className="border border-black p-0.5 w-8"
        rowSpan={2}>
        Jml 6
       </th>
       <th
        className="border border-black p-0.5 w-8 text-red-600 font-bold"
        rowSpan={2}>
        +
       </th>
       <th
        className="border border-black p-0.5 w-10"
        rowSpan={2}>
        Total
       </th>
       <th
        className="border border-black p-0.5 w-12"
        rowSpan={2}>
        Kumulatif
       </th>
      </tr>
      <tr className="bg-gray-100">
       {Array.from({length: arrowCount}, (_, i) => (
        <th
         key={i + 1}
         className="border border-black font-mono text-[9px]">
         {i + 1}
        </th>
       ))}
      </tr>
     </thead>
     <tbody>
      {Array.from({length: rambahanCount}, (_, r) => (
       <tr
        key={r + 1}
        className="h-6 print:h-5">
        <td className="border border-black font-bold font-mono bg-gray-50">
         {r + 1}
        </td>
        {Array.from({length: arrowCount}, (_, a) => (
         <td
          key={a + 1}
          className="border border-black"></td>
        ))}
        <td className="border border-black"></td>
        <td className="border border-black"></td>
        <td className="border border-black bg-red-50/40"></td>
        <td className="border border-black font-mono font-bold bg-gray-50"></td>
        <td className="border border-black font-mono font-bold bg-gray-100"></td>
       </tr>
      ))}
      {/* Shoot Off Row */}
      <tr className="h-6 print:h-5 bg-yellow-50">
       <td className="border border-black font-bold text-[9px]">S.O.</td>
       {Array.from({length: arrowCount}, (_, a) => (
        <td
         key={a + 1}
         className="border border-black text-[9px] text-gray-400"></td>
       ))}
       <td
        className="border border-black bg-gray-200"
        colSpan={2}>
        Jarak Pusat
       </td>
       <td className="border border-black text-red-600 bg-red-50/40"></td>
       <td
        className="border border-black bg-gray-200"
        colSpan={2}>
        Menang: Y / N
       </td>
      </tr>
      <tr className="h-7 print:h-6 bg-gray-200 font-bold">
       <td
        className="border border-black"
        colSpan={arrowCount + 1}>
        TOTAL SKOR AKHIR
       </td>
       <td className="border border-black"></td>
       <td className="border border-black"></td>
       <td className="border border-black text-red-600"></td>
       <td className="border border-black font-mono text-xs"></td>
       <td className="border border-black font-mono text-xs bg-gray-300"></td>
      </tr>
     </tbody>
    </table>

    {/* Tanda Tangan Compact */}
    <div className="flex justify-between items-end text-[10px] mt-1 print:mt-1 pt-1 border-t border-gray-300">
     <div className="w-1/3 text-center">
      <p className="font-semibold text-gray-700 mb-6">Pemanah</p>
      <p className="text-gray-900 font-bold border-b border-black inline-block min-w-[100px]">
       {p.name}
      </p>
     </div>
     <div className="w-1/3 text-center">
      <p className="font-semibold text-gray-700 mb-6">Wasit / Pencatat</p>
      <p className="text-gray-900 font-bold border-b border-black inline-block min-w-[100px]">
       {namaWasit.trim() || "\u00A0"}
      </p>
     </div>
    </div>
   </div>
  );
 };

 return (
  <div className="space-y-6">
   {/* ========================================== */}
   {/* HEADER & CONFIGURATION BAR (PRINT:HIDDEN) */}
   {/* ========================================== */}
   <div className="print:hidden space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
     <div>
      <h1 className="text-2xl font-bold text-white tracking-tight">
       Pusat Cetak Dokumen
      </h1>
      <p className="text-sm text-slate-400">
       Generate Scoring Sheet resmi dual-QR, Sertifikat turnamen, dan Pass
       Official siap cetak A4
      </p>
     </div>

     <div className="flex gap-3">
      {docType === "certificate" && (
       <>
        <button
         onClick={() => setIsCertSettingsOpen(true)}
         className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all self-start active:scale-95 shadow-sm"
         title="Buka Pengaturan E-Sertifikat & Penandatangan Resmi">
         <Settings className="w-4 h-4 text-amber-400" />
         <span>Pengaturan E-Sertifikat</span>
        </button>
        <button
         onClick={() => setShowCertBg(!showCertBg)}
         className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all self-start active:scale-95 ${
          showCertBg
           ? "bg-rose-600 text-white"
           : "bg-slate-800 text-slate-300 border border-slate-700"
         }`}>
         <span>{showCertBg ? "Background ON" : "Background OFF"}</span>
        </button>
       </>
      )}
      <button
       onClick={handlePrint}
       className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-red-600/30 transition-all self-start active:scale-95">
       <Printer className="w-4 h-4" />
       <span>Cetak Dokumen Sekarang (Ctrl + P)</span>
      </button>
     </div>
    </div>

    {/* Configuration Bar */}
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
     <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* Jenis Dokumen */}
      <div>
       <label className="block text-xs font-medium text-slate-400 mb-1.5">
        Jenis Dokumen
       </label>
       <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
        <button
         type="button"
         onClick={() => setDocType("scoring")}
         className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
          docType === "scoring"
           ? "bg-red-600 text-white"
           : "text-slate-400 hover:text-white"
         }`}>
         <FileText className="w-3.5 h-3.5" />
         <span>Scoring</span>
        </button>
        <button
         type="button"
         onClick={() => setDocType("certificate")}
         className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
          docType === "certificate"
           ? "bg-red-600 text-white"
           : "text-slate-400 hover:text-white"
         }`}>
         <Award className="w-3.5 h-3.5" />
         <span>Sertifikat</span>
        </button>
        <button
         type="button"
         onClick={() => setDocType("etiket")}
         className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
          docType === "etiket"
           ? "bg-red-600 text-white"
           : "text-slate-400 hover:text-white"
         }`}>
         <CreditCard className="w-3.5 h-3.5" />
         <span>E-Tiket</span>
        </button>
       </div>
      </div>

      {/* Kategori Turnamen */}
      <div>
              <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs font-medium text-slate-400">
         Kategori Turnamen
        </label>
        {selectedCatId && selectedCatId !== 'all' && (
          <div className="flex gap-2">
           <button onClick={handleSyncCert} className="text-[10px] text-blue-400 hover:text-blue-300 underline font-bold px-2 py-0.5 border border-blue-900 rounded bg-blue-950/30">
            Sinkronkan No Surat
           </button>
           <button onClick={handleClearJuara} className="text-[10px] text-red-400 hover:text-red-300 underline font-bold px-2 py-0.5 border border-red-900 rounded bg-red-950/30">
          Reset Status Juara
         </button>
          </div>
        )}
       </div>
       <select
        value={selectedCatId}
        onChange={(e) => {
         setSelectedCatId(e.target.value);
         setSelectedGelombang("all");
        }}
        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500">
        {categories.map((c) => (
         <option
          key={c.id}
          value={c.id}>
          {c.name} {c.isOfficial ? "(Official)" : ""}
         </option>
        ))}
       </select>
      </div>

      {/* Pilihan Gelombang */}
      <div>
       <label className="block text-xs font-medium text-slate-400 mb-1.5">
        Pilihan Gelombang
       </label>
       <select
        value={selectedGelombang}
        onChange={(e) => setSelectedGelombang(e.target.value)}
        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500">
        <option value="all">Semua Gelombang ({slots.length} Atlet)</option>
        {availableGelombang.length > 0 ? (
         availableGelombang.map((g) => (
          <option
           key={String(g)}
           value={String(g)}>
           Gelombang {g} (
           {slots.filter((s) => String(s.gelombang) === String(g)).length}{" "}
           Atlet)
          </option>
         ))
        ) : (
         <>
          <option value="1">Gelombang 1</option>
          <option value="2">Gelombang 2</option>
          <option value="3">Gelombang 3</option>
         </>
        )}
       </select>
      </div>
     </div>

     {/* Opsi Tambahan untuk Lembar Skor */}
     {docType === "scoring" && (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80">
       {/* Tahap Pertandingan */}
       <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">
         Tahap Pertandingan yang Dicetak
        </label>
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
         <button
          type="button"
          onClick={() => {
           setSelectedTahap("kualifikasi");
           setSelectedGelombang("all");
          }}
          className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
           selectedTahap === "kualifikasi"
            ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
            : "text-slate-400 hover:text-white"
          }`}>
          <Target className="w-3 h-3" />
          <span>Kualifikasi</span>
         </button>
         <button
          type="button"
          onClick={() => {
           setSelectedTahap("eliminasi");
           setSelectedGelombang("all");
          }}
          className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
           selectedTahap === "eliminasi"
            ? "bg-amber-600 text-white shadow-md shadow-amber-600/20"
            : "text-slate-400 hover:text-white"
          }`}>
          <Swords className="w-3 h-3" />
          <span>Eliminasi</span>
         </button>
         <button
          type="button"
          onClick={() => {
           setSelectedTahap("aduan");
           setSelectedGelombang("all");
          }}
          className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
           selectedTahap === "aduan"
            ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
            : "text-slate-400 hover:text-white"
          }`}>
          <Award className="w-3 h-3" />
          <span>Aduan (Bagan)</span>
         </button>
        </div>
       </div>

       {/* Filter Kehadiran (Scoring Kualifikasi) / Info Kelolosan (Eliminasi & Aduan) */}
       {selectedTahap === "kualifikasi" ? (
        <div>
         <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-medium text-slate-400">
           Status Kehadiran Cetak
          </label>
          <span className="text-[10px] text-emerald-400 font-semibold">
           {totalHadir} Hadir / {totalTidakHadir} Skip
          </span>
         </div>
         <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
           type="button"
           onClick={() => setAttendanceFilter("hadir")}
           className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
            attendanceFilter === "hadir"
             ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
             : "text-slate-400 hover:text-white"
           }`}
           title="Hanya cetak lembar scoring untuk atlet yang sudah berstatus Hadir (Daftar Ulang)">
           <UserCheck className="w-3.5 h-3.5" />
           <span>Hanya Hadir ({totalHadir})</span>
          </button>
          <button
           type="button"
           onClick={() => setAttendanceFilter("all")}
           className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
            attendanceFilter === "all"
             ? "bg-slate-700 text-white shadow-md"
             : "text-slate-400 hover:text-white"
           }`}
           title="Cetak semua lembar scoring tanpa memandang status kehadiran">
           <Users className="w-3.5 h-3.5" />
           <span>Semua ({totalInScope})</span>
          </button>
         </div>
        </div>
       ) : selectedTahap === "eliminasi" ? (
        <div>
         <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-medium text-slate-400">
           Info Kelolosan Eliminasi
          </label>
          <span className="text-[10px] text-amber-400 font-semibold">
           Kuota {currentCategory?.kuotaEliminasi ?? 32} Atlet
          </span>
         </div>
         <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-300 flex items-center gap-2">
          <Swords className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
           <strong className="text-white">{slots.length} Atlet Lolos</strong>{" "}
           siap cetak lembar eliminasi.
          </span>
         </div>
        </div>
       ) : (
        <div className="space-y-3">
         <div>
          <div className="flex items-center justify-between mb-1.5">
           <label className="block text-xs font-medium text-slate-400">
            Info Kelolosan Aduan
           </label>
           <span className="text-[10px] text-blue-400 font-semibold">
            Kuota {currentCategory?.quotaAduan ?? 16} Atlet
           </span>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-300 flex items-center gap-2">
           <Award className="w-4 h-4 text-blue-400 shrink-0" />
           <span>
            <strong className="text-white">
             {filteredAduanMatches.length} Pertandingan
            </strong>{" "}
            siap cetak.
           </span>
          </div>
         </div>
         <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
           Tahapan Babak Aduan
          </label>
          <div className="flex flex-wrap gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
           {[
            {id: "all", label: "📋 Semua Babak"},
            {id: "r16", label: "🏹 Babak 1/8 (16 Besar)"},
            {id: "r8", label: "⚔️ Quarter Final (1/4)"},
            {id: "r4", label: "🥉 Semi Final (1/2)"},
            {id: "final", label: "🏆 Final & Juara 3"},
           ].map((r) => (
            <button
             key={r.id}
             type="button"
             onClick={() => {
              setSelectedAduanRound(r.id as any);
             }}
             className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-all ${selectedAduanRound === r.id ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"}`}>
             {r.label}
            </button>
           ))}
          </div>
         </div>
        </div>
       )}

       {/* Nama Wasit / Pencatat */}
       <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">
         Nama Wasit / Pencatat (Opsional)
        </label>
        <input
         type="text"
         value={namaWasit}
         onChange={(e) => setNamaWasit(e.target.value)}
         placeholder="Kosongkan untuk ditulis manual oleh wasit di lapangan"
         className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-red-500"
        />
       </div>
      </div>
     )}

     {/* Opsi Tambahan untuk E-Tiket (Pass Official / Athlete) */}
     {docType === "etiket" && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80">
       {/* Filter Foto */}
       <div>
        <div className="flex items-center justify-between mb-1.5">
         <label className="block text-xs font-medium text-slate-400">
          Filter Foto Pass
         </label>
         <span className="text-[10px] text-purple-400 font-semibold">
          {totalWithPhoto} Ada Foto / {totalNoPhoto} Tanpa Foto
         </span>
        </div>
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
         <button
          type="button"
          onClick={() => setPhotoFilter("has_photo")}
          className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
           photoFilter === "has_photo"
            ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
            : "text-slate-400 hover:text-white"
          }`}
          title="Hanya tampilkan/cetak pass untuk peserta yang SUDAH memiliki foto">
          <Image className="w-3.5 h-3.5 text-purple-200" />
          <span>Ada Foto ({totalWithPhoto})</span>
         </button>
         <button
          type="button"
          onClick={() => setPhotoFilter("all")}
          className={`py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
           photoFilter === "all"
            ? "bg-slate-700 text-white shadow-md"
            : "text-slate-400 hover:text-white"
          }`}
          title="Tampilkan semua pass peserta termasuk yang belum mengunggah foto">
          <Users className="w-3.5 h-3.5" />
          <span>Semua ({totalInScope})</span>
         </button>
        </div>
       </div>

       {/* Pick / Select to Print Controls */}
       <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">
         Pilih Lembar Cetak (Pick to Print)
        </label>
        <div className="grid grid-cols-2 gap-2">
         <button
          type="button"
          onClick={() => handlePickAllEtiket(gelombangFilteredSlots)}
          className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          title="Pilih seluruh lembar E-Tiket">
          <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
          <span>Pick All</span>
         </button>
         <button
          type="button"
          onClick={() => handleUnpickAllEtiket(gelombangFilteredSlots)}
          className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          title="Kosongkan semua pilihan lembar E-Tiket">
          <Square className="w-3.5 h-3.5 text-rose-400" />
          <span>Unpick All</span>
         </button>
        </div>
       </div>
      </div>
     )}
    </div>

    {/* Informational Banner di atas lembar preview */}
    {docType === "scoring" && (
     <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
      <div className="flex items-center gap-2">
       <span
        className={`w-2 h-2 rounded-full animate-pulse ${
         selectedTahap === "kualifikasi"
          ? "bg-emerald-500"
          : selectedTahap === "eliminasi"
            ? "bg-amber-500"
            : "bg-blue-500"
        }`}
       />
       <span>
        Menampilkan{" "}
        <strong className="text-white">{filteredSlots.length}</strong> lembar
        Scoring {selectedTahap.toUpperCase()} siap cetak.
       </span>
      </div>
      {selectedTahap === "kualifikasi" &&
       attendanceFilter === "hadir" &&
       totalTidakHadir > 0 && (
        <span className="text-amber-400 font-medium">
         {totalTidakHadir} atlet tidak hadir otomatis di-skip.
        </span>
       )}
      {selectedTahap === "eliminasi" && (
       <span className="text-amber-400 font-medium">
        Babak Eliminasi (Kuota {currentCategory?.kuotaEliminasi ?? 32} Atlet).
       </span>
      )}
      {selectedTahap === "aduan" && (
       <span className="text-blue-400 font-medium">
        Babak Aduan 1v1 (Kuota {currentCategory?.quotaAduan ?? 16} Atlet).
       </span>
      )}
     </div>
    )}

    {docType === "etiket" && (
     <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
      <div className="flex items-center gap-2">
       <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
       <span>
        Siap cetak{" "}
        <strong className="text-white">{filteredSlots.length}</strong> dari{" "}
        <strong>{totalInScope}</strong> E-Tiket / Pass.
       </span>
      </div>
      <div className="flex items-center gap-3 text-[11px]">
       {photoFilter === "has_photo" && totalNoPhoto > 0 && (
        <span className="text-purple-400 font-medium">
         {totalNoPhoto} peserta tanpa foto di-filter out.
        </span>
       )}
       <span className="text-slate-400">
        Centang/Uncentang kotak pada masing-masing card untuk cetak susulan
        perorangan.
       </span>
      </div>
     </div>
    )}
   </div>

   {/* Printable Sheet View */}
   <div className="print:m-0 space-y-8">
    {loading ? (
     <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-500">
      Menyiapkan lembar cetak...
     </div>
    ) : filteredSlots.length === 0 && filteredAduanMatches.length === 0 ? (
     <div className="bg-slate-900 border border-slate-800 rounded-xl p-16 text-center text-slate-400 space-y-2">
      <p className="text-base font-semibold text-white">
       Tidak ada lembar cetak untuk filter ini
      </p>
      {docType === "scoring" &&
      selectedTahap === "kualifikasi" &&
      attendanceFilter === "hadir" ? (
       <p className="text-xs text-slate-500 max-w-md mx-auto">
        Belum ada atlet yang berstatus{" "}
        <span className="text-emerald-400 font-semibold">
         HADIR (Daftar Ulang)
        </span>{" "}
        pada kategori atau gelombang ini ({totalTidakHadir} atlet belum hadir).
        Ubah pilihan filter kehadiran ke{" "}
        <span className="text-slate-300 font-semibold">
         "Semua ({totalInScope})"
        </span>{" "}
        jika ingin tetap mencetak lembar scoring kosong.
       </p>
      ) : docType === "scoring" &&
        selectedTahap !== "kualifikasi" &&
        (currentCategory?.slug?.includes("u9") ||
         currentCategory?.name?.toLowerCase().includes("u9")) ? (
       <p className="text-xs text-amber-400 max-w-md mx-auto">
        Kategori U9 hanya memainkan babak Kualifikasi. Juara ditentukan langsung
        dari hasil Kualifikasi tanpa babak {selectedTahap.toUpperCase()}.
       </p>
      ) : (
       <p className="text-xs text-slate-500">
        Tidak ada data atlet yang sesuai dengan pilihan kategori/gelombang/tahap
        saat ini.
       </p>
      )}
     </div>
    ) : docType === "scoring" &&
      selectedTahap === "aduan" &&
      !currentCategory?.isOfficial ? (
     // ==========================================
     // TEMPLATE: SCORING SHEET ADUAN (2 per A4)
     // ==========================================
     filteredAduanMatches.map((match, matchIdx) => {
      const pA = match.participantA;
      const pB = match.participantB;
      
      const isTrueByeA = !pA && match.feederA && String(match.feederA).toUpperCase() === "BYE";
      const isTrueByeB = !pB && match.feederB && String(match.feederB).toUpperCase() === "BYE";
      if (isTrueByeA && isTrueByeB) return null;

      return (
       <div
        key={match.matchId || matchIdx}
        className="bg-white text-black max-w-3xl mx-auto font-sans border border-slate-300 print:border-none print:m-0 print:p-0 mb-8 print-page h-[1050px] flex flex-col justify-between overflow-hidden">
        {/* Match Header (shared) */}
        <div className="text-center border-b-2 border-black py-1.5 print:py-1 bg-gray-100 print:bg-gray-100 shrink-0">
         <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">
          INDONESIA HORSEBOW COMPETITION 2026 • SCORING SHEET ADUAN
         </div>
         <div className="text-sm font-black mt-0.5">
          {match.round} — Match #{match.matchNumber}
         </div>
         <div className="text-[11px] font-semibold mt-0.5">
          Kategori: {currentCategory?.name} • Gelombang {match.gelombang || "-"}{" "}
          • Bantalan {match.bantalan || "-"}
         </div>
        </div>

        {/* TOP HALF: Target A Scoring Sheet */}
        {renderCompactScoringSheet(pA, match, "A")}

        {/* Separator */}
        <div className="border-t-2 border-dashed border-gray-400 my-0 print:my-0 shrink-0" />

        {/* BOTTOM HALF: Target B Scoring Sheet */}
        {renderCompactScoringSheet(pB, match, "B")}
       </div>
      );
     })
    ) : docType === "scoring" && !currentCategory?.isOfficial ? (
     // ==========================================
     // TEMPLATE 1: SCORING SHEET DUAL-QR FESPATI
     // ==========================================
     filteredSlots.map((slot, idx) => {
      const qrPayload = `${slot.uniqueId}*${slot.name}*${currentCategory?.slug || "kat"}*${selectedTahap}*${arrowCount}`;
      const qrEncrypted = encryptQRText(qrPayload);
      const qrIdUrl = `https://quickchart.io/qr?text=${encodeURIComponent(slot.uniqueId)}&size=300&margin=1`;
      const qrRunnerUrl = `https://quickchart.io/qr?text=${encodeURIComponent(qrEncrypted)}&size=300&margin=1`;

      return (
       <div
        key={slot.pCatId || idx}
        className="bg-white text-black p-6 sm:p-8 rounded-xl print:rounded-none shadow-xl print:shadow-none print:m-0 print:p-2 sm:print:p-3 print-page max-w-3xl mx-auto font-sans border border-slate-300 print:border-none">
        {/* Header Scoring Sheet dengan Dual QR (Ukuran Seimbang) */}
        <div className="border-b-2 border-black pb-2.5 print:pb-1.5 mb-3 print:mb-2 flex items-center justify-between gap-3 sm:gap-4">
         {/* QR Kiri: ID Peserta (Ukuran Sama dengan Scan Runner QR) */}
         <div className="flex flex-col items-center bg-gray-50 p-1.5 rounded-lg border-2 border-dashed border-gray-400">
          <img
           src={qrIdUrl}
           alt={`ID ${slot.uniqueId}`}
           className="w-28 h-28 sm:w-32 sm:h-32 print:w-28 print:h-28 object-contain"
          />
          <span className="text-[10px] font-mono font-black text-gray-800 uppercase tracking-wider mt-1 bg-gray-200 px-2 py-0.5 rounded border border-gray-300">
           ID: {slot.uniqueId}
          </span>
         </div>

         {/* Judul Tengah */}
         <div className="text-center flex-1 px-2">
          <h3 className="text-[11px] sm:text-xs font-bold text-gray-600 uppercase tracking-widest">
           INDONESIA HORSEBOW COMPETITION 2026
          </h3>
          <h2 className="text-lg sm:text-xl font-black tracking-tight uppercase mt-0.5">
           SCORING SHEET {selectedTahap.toUpperCase()}
          </h2>
          <p className="text-xs font-semibold text-gray-800 uppercase tracking-wide mt-0.5">
           Kategori: {currentCategory?.name || "-"}
          </p>
         </div>

         {/* QR Kanan: Enkripsi Sandi Caesar SS26 Runner */}
         <div className="flex flex-col items-center bg-gray-50 p-1.5 rounded-lg border-2 border-dashed border-gray-400">
          <img
           src={qrRunnerUrl}
           alt="Runner Score QR"
           className="w-28 h-28 sm:w-32 sm:h-32 print:w-28 print:h-28 object-contain"
          />
          <span className="text-[10px] font-mono font-black text-red-700 uppercase tracking-wider mt-1 bg-red-100 px-2 py-0.5 rounded border border-red-300">
           SCAN RUNNER QR
          </span>
         </div>
        </div>

        {/* Kotak Biodata Atlet + Nomor Bantalan Slot */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs mb-3 print:mb-2 bg-gray-50 p-2.5 print:p-2 rounded-lg border border-gray-300">
         <div>
          <p className="text-gray-500 text-[10px]">ID PESERTA</p>
          <p className="font-mono font-bold text-sm text-gray-900">
           {slot.uniqueId}
          </p>
          <p className="text-gray-500 text-[10px] mt-1">NAMA LENGKAP</p>
          <p className="font-bold text-sm text-gray-900">{slot.name}</p>
         </div>

         <div>
          <p className="text-gray-500 text-[10px]">KATEGORI LOMBA</p>
          <p className="font-semibold text-gray-900">
           {currentCategory?.name || "-"}
          </p>
          <p className="text-gray-500 text-[10px] mt-1">KLUB / KONTINGEN</p>
          <p className="font-semibold text-gray-900">{slot.kontingen || "-"}</p>
         </div>

         <div className="text-right flex flex-col justify-between">
          <div>
           <span className="text-gray-500 text-[10px] block">GELOMBANG</span>
           <strong className="text-sm text-gray-900">
            Gelombang {slot.gelombang}
           </strong>
          </div>
          <div>
           <span className="text-gray-500 text-[10px] block">
            NOMOR BANTALAN (SLOT)
           </span>
           <strong className="font-mono font-black text-base text-red-700 bg-red-100 border border-red-300 px-2.5 py-0.5 rounded inline-block mt-0.5">
            {slot.label}
           </strong>
          </div>
         </div>
        </div>

        {/* Tabel Skor Resmi FESPATI Dinamis */}
        <table className="w-full text-center border-collapse border border-black text-xs mb-3 print:mb-2 print:text-[11px]">
         <thead>
          <tr className="bg-gray-200">
           <th
            className="border border-black p-1.5 print:p-1 w-12"
            rowSpan={2}>
            Ramb.
           </th>
           <th
            className="border border-black p-1.5 print:p-1"
            colSpan={arrowCount}>
            Anak Panah (Arrow 1 s/d {arrowCount})
           </th>
           <th
            className="border border-black p-1.5 print:p-1 w-10"
            rowSpan={2}>
            Jml 5
           </th>
           <th
            className="border border-black p-1.5 print:p-1 w-10"
            rowSpan={2}>
            Jml 6
           </th>
           <th
            className="border border-black p-1.5 print:p-1 w-10 text-red-600 font-bold"
            rowSpan={2}>
            +
           </th>
           <th
            className="border border-black p-1.5 print:p-1 w-14"
            rowSpan={2}>
            Total
           </th>
           <th
            className="border border-black p-1.5 print:p-1 w-16"
            rowSpan={2}>
            Kumulatif
           </th>
          </tr>
          <tr className="bg-gray-100">
           {Array.from({length: arrowCount}, (_, i) => (
            <th
             key={i + 1}
             className="border border-black py-1 font-mono text-[11px]">
             {i + 1}
            </th>
           ))}
          </tr>
         </thead>
         <tbody>
          {Array.from({length: rambahanCount}, (_, r) => (
           <tr
            key={r + 1}
            className="h-8 print:h-7.5">
            <td className="border border-black font-bold font-mono bg-gray-50">
             {r + 1}
            </td>
            {Array.from({length: arrowCount}, (_, a) => (
             <td
              key={a + 1}
              className="border border-black"></td>
            ))}
            <td className="border border-black"></td>
            <td className="border border-black"></td>
            <td className="border border-black bg-red-50/40"></td>
            <td className="border border-black font-mono font-bold bg-gray-50"></td>
            <td className="border border-black font-mono font-bold bg-gray-100"></td>
           </tr>
          ))}
          <tr className="h-9 print:h-8 bg-gray-200 font-bold">
           <td
            className="border border-black"
            colSpan={arrowCount + 1}>
            TOTAL SKOR AKHIR
           </td>
           <td className="border border-black"></td>
           <td className="border border-black"></td>
           <td className="border border-black text-red-600"></td>
           <td className="border border-black font-mono text-sm"></td>
           <td className="border border-black font-mono text-sm bg-gray-300"></td>
          </tr>
         </tbody>
        </table>

        {/* Tanda Tangan */}
        <div className="grid grid-cols-2 gap-6 sm:gap-8 text-center text-xs mt-4 print:mt-2.5 pt-3 print:pt-1.5 border-t border-gray-300">
         <div>
          <p className="font-semibold text-gray-700">Pemanah</p>
          <div className="h-10 print:h-8 mt-1"></div>
          <p className="text-gray-900 font-bold">( {slot.name} )</p>
         </div>
         <div>
          <p className="font-semibold text-gray-700">Wasit / Pencatat</p>
          <div className="h-10 print:h-8 mt-1"></div>
          <p className="text-gray-900 font-bold">
           ( {namaWasit.trim() || "...................................."} )
          </p>
         </div>
        </div>
       </div>
      );
     })
    ) : docType === "scoring" && currentCategory?.isOfficial ? (
     // ==========================================
     // OFFICIAL NON-TANDING SCORING NOTICE
     // ==========================================
     <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center max-w-xl mx-auto space-y-3">
      <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto text-xl">
       🎫
      </div>
      <h3 className="text-lg font-bold text-white">
       Kategori Official / Pendamping
      </h3>
      <p className="text-xs text-slate-400 leading-relaxed">
       Official/Pendamping tidak bertanding dan tidak memiliki jadwal G-BT
       ataupun Scoring Sheet. Silakan ganti jenis dokumen ke{" "}
       <strong className="text-white">E-Tiket</strong> untuk mencetak ID
       Card/Official Pass.
      </p>
     </div>
    ) : docType === "certificate" ? (
     // ==========================================
     // TEMPLATE 2: SERTIFIKAT TURNAMEN
     // Format Nomor: 001/IHC/P-XXXXXX/IX-2026 (Urutan berkelanjutan antar kategori)
     // ==========================================
     filteredSlots.map((slot, idx) => {
      const certNumber = slot.certificateNumber || 'BELUM DISINKRON';

      // Build category display name for "JUARA X KATEGORI" line
      const catName = currentCategory?.name || "Horsebow";
      // Use custom juaraLabel if available, otherwise fallback to "Peserta {Kategori}"
      const juaraLabel = slot.juaraLabel || `PESERTA ${catName.toUpperCase()}`;

      // Format nama peserta menjadi Title Case (bukan UPPERCASE semua)
      const participantName = slot.name
        ? slot.name
            .toLowerCase()
            .split(" ")
            .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ")
        : "-";

      // Ambil konfigurasi dinamis e-sertifikat (atau fallback bawaan)
      const bgCert = certificateConfig?.bgCert || "/bg-sertifikat-ihc-01.png";
      const eventTitle = certificateConfig?.eventTitle || "INDONESIA HORSEBOW COMPETITION 2026";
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
       title: certificateConfig?.signerPengcab?.title || "KETUA PENGCAB FESPATI GARUT",
       date: certificateConfig?.signerPengcab?.date || "19 September 2026",
       logoUrl: certificateConfig?.signerPengcab?.logoUrl || "/logo-fespati-garut.png",
      };
      const signer3 = {
       name: certificateConfig?.signerJuri?.name || "",
       title: certificateConfig?.signerJuri?.title || "KOMITE WASIT & JURI PERTANDINGAN",
       date: certificateConfig?.signerJuri?.date || "19 September 2026",
       logoUrl: certificateConfig?.signerJuri?.logoUrl || "/logo-ihc.png",
      };

      return (
       <div key={slot.pCatId || idx} className="flex gap-6 items-start mb-10 print:mb-0 print:block">
        {/* Edit Panel - Screen Only */}
        <div className="print:hidden bg-slate-900 border border-slate-700 shadow-xl rounded-xl p-4 w-64 shrink-0 sticky top-10 flex flex-col gap-3">
          <h3 className="text-white text-xs font-black uppercase tracking-wider border-b border-slate-700 pb-2">Edit Sertifikat</h3>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">No. Sertifikat:</label>
            <p className="text-xs text-emerald-400 font-mono font-bold break-all">{slot.certificateNumber || 'Belum disinkron'}</p>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Gelar Juara:</label>
            <input type="text" value={editedJuara[slot.pCatId] ?? juaraLabel} onChange={(e) => setEditedJuara((prev: any) => ({ ...prev, [slot.pCatId]: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-emerald-500" placeholder="Ex: JUARA 1 HORSEBOW" />
          </div>
          <button onClick={() => handleUpdateJuaraLabel(slot.pCatId)} disabled={isSavingJuara[slot.pCatId]} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded py-2 text-xs disabled:opacity-50">
            {isSavingJuara[slot.pCatId] ? 'Menyimpan...' : 'Simpan Gelar'}
          </button>
          <div className="border-t border-slate-700 pt-2 flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Nama:</label>
            <p className="text-xs text-white font-semibold">{slot.name}</p>
            <label className="text-[10px] text-slate-400 uppercase font-semibold mt-1">Kontingen:</label>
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
          src={bgCert.startsWith("http") || bgCert.startsWith("/") ? bgCert : `https://api.sangsakala.com${bgCert}`}
          alt="Background"
          className="absolute inset-0 w-full h-full object-cover z-0"
         />
        )}

        {/* Dynamic Text Container */}
        <div className="absolute inset-0 z-10">
         {/* Nomor Sertifikat — Poppins Light ~14.9pt */}
         <div
          className="absolute text-black"
          style={{
           top: "4.4%",
           //  top: "6.4%",
           left: "7%",
           fontFamily: "'Poppins', sans-serif",
           fontWeight: 600,
           fontSize: "53.491pt",
           letterSpacing: "0.5px",
          }}>
          SERTIFIKAT
         </div>
         {/* Nomor Sertifikat — Poppins Light ~14.9pt */}
         <div
          className="absolute text-slate-800"
          style={{
           top: "15%",
           //  top: "17%",
           left: "7%",
           fontFamily: "'Poppins', sans-serif",
           fontWeight: 300,
           fontSize: "14.892pt",
           letterSpacing: "0.5px",
          }}>
          {certNumber}
         </div>

         {/* JUARA X KATEGORI — Poppins Italic ~43.7pt */}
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

         {/* "Dengan bangga dianugerahkan kepada:" — Poppins Light Italic */}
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

         {/* Nama Peserta — Adobe Handwriting Ernie 34pt + underline */}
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

         {/* Judul Event — Poppins Bold */}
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

         {/* Sub-text: tempat & tanggal — Poppins Light Italic */}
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

         {/* Tanggal — Poppins SemiBold */}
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
          <div style={{fontWeight: 700}}>{signer1.name}</div>
          <div style={{fontWeight: 400, fontSize: "8pt"}}>{signer1.title}</div>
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
          <div style={{fontWeight: 700}}>{signer2.name}</div>
          <div style={{fontWeight: 400, fontSize: "8pt"}}>
           {signer2.title}
          </div>
         </div>

         {/* Tanda Tangan - Dewan Wasit/Juri (Jika ada nama) */}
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
           <div style={{fontWeight: 700}}>{signer3.name}</div>
           <div style={{fontWeight: 400, fontSize: "8pt"}}>
            {signer3.title}
           </div>
          </div>
         )}

         {/* Footer — Poppins Light Italic */}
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
     })
    ) : (
     // ==========================================
     // TEMPLATE 3: E-TIKET & OFFICIAL PASS
     // Standar Presisi ID Card (Ukuran Kertas/Insert: 65mm x 105mm)
     // 6 Kartu per halaman A4 (3 Kolom x 2 Baris) sangat efisien, pas, dan hemat kertas
     // ==========================================
     <div className="print:block space-y-6">
      <div className="print:grid print:grid-cols-3 print:gap-x-2 print:gap-y-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-center">
       {filteredSlots.map((slot, idx) => {
        const slotId = slot.pCatId || slot.uniqueId || String(idx);
        const isPicked = selectedEtiketIds.has(slotId);
        const qrIdUrl = `https://quickchart.io/qr?text=${encodeURIComponent(slot.uniqueId)}&size=300&margin=0`;
        const isOfficial =
         currentCategory?.isOfficial ||
         currentCategory?.slug?.includes("official") ||
         currentCategory?.name?.toLowerCase().includes("official");

        if (isOfficial) {
         return (
          <div
           key={slotId}
           className={`flex flex-col items-center transition-all ${!isPicked ? "opacity-40 grayscale print:hidden" : ""}`}>
           {/* Checkbox Header (Screen Only, Hidden when Printed) */}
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
              {/* Logo Atas FESPATI - IHC 2026 - Sangsakala */}
              <img
               src="/idcard/logo-atas.png"
               alt="Logo Header"
               className="h-8 print:h-[8.5mm] object-contain my-0.5 mx-auto"
              />

              {/* Garis Pemisah Putih */}
              <div className="w-[88%] h-[1px] bg-white/70 mx-auto my-0.5"></div>

              {/* Nama Event */}
              <h3 className="text-[8.5px] print:text-[8px] font-extrabold tracking-wider uppercase text-white leading-tight">
               INDONESIA HORSEBOW COMPETITION 2026
              </h3>

              {/* Nama Peserta dengan format << NAMA >> */}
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

             {/* Bagian Tengah: Bingkai Frame Foto Putih */}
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
               {/* Role Official */}
               <h2 className="text-2xl print:text-[20px] font-black tracking-widest uppercase text-white drop-shadow-lg py-0.5">
                OFFICIAL
               </h2>
              </div>

              {/* Garis Pemisah Putih */}
              <div className="w-[88%] h-[1px] bg-white/70 mx-auto my-0.5"></div>

              {/* Logo Sponsor Bawah */}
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

        // Athlete Pass (Ukuran 67mm x 108mm Kompensasi Print Presisi)
        return (
         <div
          key={slotId}
          className={`flex flex-col items-center transition-all ${!isPicked ? "opacity-40 grayscale print:hidden" : ""}`}>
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
           style={{breakInside: "avoid", pageBreakInside: "avoid"}}>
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
     )}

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
   </div>
  </div>
 );
}
