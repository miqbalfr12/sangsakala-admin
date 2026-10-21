import { toast } from "sonner";

export async function handleExportExcel(
  sheetData: any,
  filteredRows: any[],
  numRambahanKual: number,
  numRambahanElim: number
) {
  if (!sheetData || !filteredRows.length) {
    toast.error("Tidak ada data untuk diekspor");
    return;
  }

  const cat = sheetData.category;
  const headers = [
    "No",
    "No Urut Daftar",
    "ID Peserta",
    "Nama Atlet",
    "Jenis Kelamin",
    "Tanggal Lahir",
    "Umur",
    "Klub / Kontingen",
    "Asal Sekolah",
    "NISN",
    "No. KTA",
    "Kabupaten/Kota",
    "Provinsi",
    "Gelombang",
    "No Bantalan",
    "Face Target",
    "Slot G-BT",
  ];

  // Tambah Rambahan Kualifikasi
  for (let i = 1; i <= numRambahanKual; i++) {
    headers.push(`R${i} (Kual)`);
  }
  headers.push(
    "Total Kualifikasi",
    "Jml 5 (Kual)",
    "Jml 6 (Kual)",
    "Jml + (Kual)",
    "Rank Kualifikasi"
  );

  // Tambah Rambahan Eliminasi
  for (let i = 1; i <= numRambahanElim; i++) {
    headers.push(`R${i} (Elim)`);
  }
  headers.push("Total Eliminasi", "Rank Eliminasi", "Lolos Aduan");

  // Tambah Babak Aduan Lengkap (5 Babak + Seed + Medali)
  headers.push(
    "Seed Aduan",
    "Babak 1/16",
    "Babak 1/8",
    "Quarter Final (1/4)",
    "Semi Final (1/2)",
    "Final / Juara 3",
    "Hasil Medali Aduan",
    "Status Tagihan",
    "Kehadiran",
    "WhatsApp",
    "Email",
    "No. Surat",
    "Gelar Juara"
  );

  const dataRows = filteredRows.map((r, i) => {
    const row: (string | number)[] = [
      i + 1,
      r.regOrder ?? (i + 1),
      r.uniqueId || "",
      r.name || "",
      r.gender || "",
      r.birthDate || "",
      r.age ?? "",
      r.kontingen || "",
      r.sekolah || "",
      r.nisn && r.nisn !== "-" ? r.nisn : "-",
      r.noKta && r.noKta !== "-" ? r.noKta : "-",
      r.kabupatenKota || "-",
      r.provinsi || "-",
      r.gelombang ?? "",
      r.bantalan ?? "",
      r.target || "",
      r.gbt || "",
    ];

    // Kualifikasi rambahan
    for (let k = 0; k < numRambahanKual; k++) {
      row.push(r.kualifikasi?.rambahanTotals?.[k] ?? "");
    }
    row.push(
      r.kualifikasi?.total ?? "",
      r.kualifikasi?.jml5 ?? "",
      r.kualifikasi?.jml6 ?? "",
      r.kualifikasi?.jmlPlus ?? "",
      r.kualifikasi?.rank ?? ""
    );

    // Eliminasi rambahan
    for (let e = 0; e < numRambahanElim; e++) {
      row.push(r.eliminasi?.rambahanTotals?.[e] ?? "");
    }
    row.push(
      r.eliminasi?.total ?? "",
      r.eliminasi?.rank ?? "",
      r.eliminasi?.isPass ? "YA" : "TIDAK"
    );

    // Aduan 5 Babak + Status
    row.push(
      r.aduan?.seed ?? "",
      r.aduan?.r16 || "",
      r.aduan?.r8 || "",
      r.aduan?.r4 || "",
      r.aduan?.r2 || "",
      r.aduan?.finalJ3 || "",
      r.aduan?.result || "",
      r.status || "",
      r.hadir ? "Hadir" : "Belum",
      r.whatsapp ? String(r.whatsapp) : "",
      r.email || "",
      r.certificateNumber || "-",
      r.juaraLabel || "-"
    );

    return row;
  });

  try {
    const XLSX = await import("xlsx");
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    const workbook = XLSX.utils.book_new();
    const sheetName = (cat.name || "Sheet").slice(0, 31).replace(/[:\\/?*\[\]]/g, " ");
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const fileName = `Sheet_${cat.slug || "kategori"}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    toast.success(`Berhasil mengunduh Excel (.xlsx) ${cat.name}`);
  } catch (err) {
    console.error("Gagal ekspor Excel:", err);
    toast.error("Gagal membuat file Excel");
  }
}

export function handleExportCSV(
  sheetData: any,
  filteredRows: any[],
  numRambahanKual: number,
  numRambahanElim: number
) {
  if (!sheetData || !filteredRows.length) {
    toast.error("Tidak ada data untuk diekspor");
    return;
  }

  const cat = sheetData.category;
  const headers = [
    "No",
    "No Urut Daftar",
    "ID Peserta",
    "Nama Atlet",
    "Jenis Kelamin",
    "Tanggal Lahir",
    "Umur",
    "Klub / Kontingen",
    "Asal Sekolah",
    "NISN",
    "No. KTA",
    "Kabupaten/Kota",
    "Provinsi",
    "Gelombang",
    "No Bantalan",
    "Face Target",
    "Slot G-BT",
  ];

  // Tambah Rambahan Kualifikasi
  for (let i = 1; i <= numRambahanKual; i++) {
    headers.push(`R${i} (Kual)`);
  }
  headers.push(
    "Total Kualifikasi",
    "Jml 5 (Kual)",
    "Jml 6 (Kual)",
    "Jml + (Kual)",
    "Rank Kualifikasi"
  );

  // Tambah Rambahan Eliminasi
  for (let i = 1; i <= numRambahanElim; i++) {
    headers.push(`R${i} (Elim)`);
  }
  headers.push("Total Eliminasi", "Rank Eliminasi", "Lolos Aduan");

  // Tambah Babak Aduan Lengkap (5 Babak + Seed + Medali)
  headers.push(
    "Seed Aduan",
    "Babak 1/16",
    "Babak 1/8",
    "Quarter Final (1/4)",
    "Semi Final (1/2)",
    "Final / Juara 3",
    "Hasil Medali Aduan",
    "Status Tagihan",
    "Kehadiran",
    "WhatsApp",
    "Email",
    "No. Surat",
    "Gelar Juara"
  );

  const csvRows = filteredRows.map((r, i) => {
    const row: (string | number)[] = [
      i + 1,
      r.regOrder ?? (i + 1),
      `"${r.uniqueId}"`,
      `"${r.name}"`,
      r.gender,
      `"${r.birthDate}"`,
      r.age,
      `"${r.kontingen}"`,
      `"${r.sekolah}"`,
      r.nisn && r.nisn !== "-" ? `'${r.nisn}` : `"-"`,
      r.noKta && r.noKta !== "-" ? `'${r.noKta}` : `"-"`,
      `"${r.kabupatenKota || "-"}"`,
      `"${r.provinsi || "-"}"`,
      r.gelombang,
      r.bantalan,
      r.target,
      `"${r.gbt}"`,
    ];

    // Kualifikasi rambahan
    for (let k = 0; k < numRambahanKual; k++) {
      row.push(r.kualifikasi?.rambahanTotals?.[k] ?? "");
    }
    row.push(
      r.kualifikasi?.total ?? "",
      r.kualifikasi?.jml5 ?? "",
      r.kualifikasi?.jml6 ?? "",
      r.kualifikasi?.jmlPlus ?? "",
      r.kualifikasi?.rank ?? ""
    );

    // Eliminasi rambahan
    for (let e = 0; e < numRambahanElim; e++) {
      row.push(r.eliminasi?.rambahanTotals?.[e] ?? "");
    }
    row.push(
      r.eliminasi?.total ?? "",
      r.eliminasi?.rank ?? "",
      r.eliminasi?.isPass ? "YA" : "TIDAK"
    );

    // Aduan 5 Babak + Status
    row.push(
      r.aduan?.seed ?? "",
      `"${r.aduan?.r16 || ""}"`,
      `"${r.aduan?.r8 || ""}"`,
      `"${r.aduan?.r4 || ""}"`,
      `"${r.aduan?.r2 || ""}"`,
      `"${r.aduan?.finalJ3 || ""}"`,
      `"${r.aduan?.result || ""}"`,
      r.status,
      r.hadir ? "Hadir" : "Belum",
      `'${r.whatsapp}`,
      `"${r.email}"`,
      `"${r.certificateNumber || "-"}"`,
      `"${r.juaraLabel || "-"}"`
    );

    return row;
  });

  const csvContent =
    "data:text/csv;charset=utf-8," +
    [headers.join(","), ...csvRows.map((e) => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Sheet_${cat.slug}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  toast.success(`Berhasil mengunduh CSV ${cat.name}`);
}
