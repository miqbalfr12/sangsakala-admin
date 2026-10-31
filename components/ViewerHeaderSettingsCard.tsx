"use client";

import { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";
import {
  Sparkles,
  Upload,
  Plus,
  Trash2,
  ShieldCheck,
  Check,
  Save,
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

interface HeaderLogo {
  url: string;
  lightUrl?: string;
  darkUrl?: string;
  alt?: string;
}

interface SponsorItem {
  name?: string;
  logoUrl: string;
}

export default function ViewerHeaderSettingsCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState<number | null>(null);
  const [uploadingSponsor, setUploadingSponsor] = useState(false);

  const [showFespatiBadge, setShowFespatiBadge] = useState(true);
  const [customBadgeText, setCustomBadgeText] = useState("STANDAR RESMI FESPATI");
  const [logos, setLogos] = useState<HeaderLogo[]>([]);
  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);
  const [newSponsorName, setNewSponsorName] = useState("");
  const [newSponsorUrl, setNewSponsorUrl] = useState("");
  const [eventSlug, setEventSlug] = useState("");

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await fetchApi("/admin/viewer-config");
      if (res.success) {
        setShowFespatiBadge(res.viewerHeader?.showFespatiBadge !== false);
        setCustomBadgeText(res.viewerHeader?.customBadgeText || "STANDAR RESMI FESPATI");
        setLogos(res.viewerHeader?.logos || []);
        setSponsors(res.sponsors || []);
        if (res.event?.slug) {
          setEventSlug(res.event.slug);
        }
      }
    } catch (err: any) {
      toast.error("Gagal memuat konfigurasi header score-viewer");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  /**
   * Helper untuk resolusi gambar preview di Admin:
   * 1. Jika sudah absolut http/https: langsung tampilkan.
   * 2. Jika /uploads/... : arahkan ke https://api.sangsakala.com/uploads/...
   * 3. Jika path relatif score-viewer (/kormi.png, /sponsor/...): arahkan ke domain score-viewer event terkait.
   */
  const resolveAdminPreviewUrl = (url: string | undefined): string => {
    if (!url || !url.trim()) return "";
    const clean = url.trim();
    if (clean.startsWith("http://") || clean.startsWith("https://")) {
      return clean;
    }
    if (clean.startsWith("/uploads/")) {
      return `https://api.sangsakala.com${clean}`;
    }
    const currentViewerDomain = eventSlug
      ? `https://${eventSlug}.sangsakala.com`
      : "https://indonesia-horsebow-competition-2026.sangsakala.com";
    return `${currentViewerDomain}${clean.startsWith("/") ? "" : "/"}${clean}`;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetchApi("/admin/viewer-config", {
        method: "PATCH",
        body: JSON.stringify({
          viewerHeader: {
            showFespatiBadge,
            customBadgeText,
            logos,
          },
          sponsors,
        }),
      });
      if (res.success) {
        toast.success(res.message || "Pengaturan Header & Sponsor berhasil disimpan!");
      } else {
        toast.error(res.message || "Gagal menyimpan pengaturan");
      }
    } catch (err: any) {
      toast.error("Terjadi kesalahan jaringan");
    } finally {
      setSaving(false);
    }
  };

  const handleAddLogo = () => {
    setLogos([...logos, { url: "", alt: "Logo Baru" }]);
  };

  const handleRemoveLogo = (idx: number) => {
    setLogos(logos.filter((_, i) => i !== idx));
  };

  const handleUpdateLogo = (idx: number, field: keyof HeaderLogo, val: string) => {
    const next = [...logos];
    next[idx] = { ...next[idx], [field]: val };
    setLogos(next);
  };

  const handleUploadLogoFile = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(idx);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(",")[1];
        const res = await fetchApi("/admin/viewer-upload", {
          method: "POST",
          body: JSON.stringify({
            fileBase64: base64,
            fileName: file.name,
            mimeType: file.type,
            folder: "logos",
          }),
        });
        if (res.success && res.url) {
          const fullUrl = res.url.startsWith("http") ? res.url : `https://api.sangsakala.com${res.url}`;
          handleUpdateLogo(idx, "url", fullUrl);
          toast.success("Logo berhasil diunggah ke cloud storage!");
        } else {
          toast.error(res.message || "Gagal mengunggah logo");
        }
      } catch (err: any) {
        toast.error("Terjadi kesalahan saat upload");
      } finally {
        setUploadingLogo(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSponsor = () => {
    if (!newSponsorUrl.trim()) {
      toast.error("URL logo sponsor wajib diisi");
      return;
    }
    setSponsors([...sponsors, { name: newSponsorName.trim(), logoUrl: newSponsorUrl.trim() }]);
    setNewSponsorName("");
    setNewSponsorUrl("");
  };

  const handleRemoveSponsor = (idx: number) => {
    setSponsors(sponsors.filter((_, i) => i !== idx));
  };

  const handleUploadSponsorFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingSponsor(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(",")[1];
        const res = await fetchApi("/admin/viewer-upload", {
          method: "POST",
          body: JSON.stringify({
            fileBase64: base64,
            fileName: file.name,
            mimeType: file.type,
            folder: "sponsors",
          }),
        });
        if (res.success && res.url) {
          const fullUrl = res.url.startsWith("http") ? res.url : `https://api.sangsakala.com${res.url}`;
          setNewSponsorUrl(fullUrl);
          if (!newSponsorName) {
            setNewSponsorName(file.name.replace(/\.[^/.]+$/, ""));
          }
          toast.success("File logo sponsor berhasil diunggah!");
        } else {
          toast.error(res.message || "Gagal mengunggah");
        }
      } catch (err: any) {
        toast.error("Terjadi kesalahan saat upload");
      } finally {
        setUploadingSponsor(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
        Memuat konfigurasi header score-viewer...
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-600/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xl">
            ✨
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Header & Sponsor Score-Viewer</h2>
              <span className="text-[10px] bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Multi-Tenant
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Konfigurasi logo asosiasi/turnamen, badge standar resmi, dan sponsor marquee untuk event aktif
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-cyan-600/20 disabled:opacity-50 cursor-pointer"
        >
          <Save className={`w-4 h-4 ${saving ? "animate-spin" : ""}`} />
          <span>{saving ? "Menyimpan..." : "Simpan Pengaturan Viewer"}</span>
        </button>
      </div>

      {/* ── 1. BADGE STANDAR RESMI ── */}
      <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Badge Standar Resmi di Header
            </h3>
            <p className="text-xs text-slate-400">
              Menampilkan label hijau verifikasi regulasi (misal FESPATI, KONI, atau PERPANI)
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={showFespatiBadge}
              onChange={(e) => setShowFespatiBadge(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        {showFespatiBadge && (
          <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
            <label className="text-xs text-slate-300 font-semibold">Teks Badge Standar:</label>
            <input
              type="text"
              value={customBadgeText}
              onChange={(e) => setCustomBadgeText(e.target.value)}
              placeholder="Contoh: STANDAR RESMI FESPATI / STANDAR PERPANI"
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none font-mono"
            />
          </div>
        )}
      </div>

      {/* ── 2. LOGO HEADER RESMI ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-white text-sm">Logo Header Penyelenggara / Turnamen</h3>
            <p className="text-xs text-slate-400">
              Logo yang tampil di sudut kanan header papan skor (KORMI, FESPATI, KONI, Logo Event, dsb.)
            </p>
          </div>
          <button
            onClick={handleAddLogo}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Logo</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {logos.length === 0 ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-center text-xs text-slate-500">
              Belum ada logo terkonfigurasi. Klik Tambah Logo untuk memasukkan logo turnamen.
            </div>
          ) : (
            logos.map((logo, idx) => {
              const previewSrc = resolveAdminPreviewUrl(logo.url);
              return (
                <div
                  key={idx}
                  className="bg-slate-950 border border-slate-800/80 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-3"
                >
                  {/* Preview Thumbnail */}
                  <div className="w-16 h-12 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 p-1">
                    {previewSrc ? (
                      <img
                        src={previewSrc}
                        alt={logo.alt || "Logo"}
                        className="max-h-full max-w-full object-contain filter contrast-105"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-600" />
                    )}
                  </div>

                  {/* Input Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 w-full text-xs">
                    <input
                      type="text"
                      value={logo.alt || ""}
                      onChange={(e) => handleUpdateLogo(idx, "alt", e.target.value)}
                      placeholder="Label / Alt (misal: Logo KORMI)"
                      className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                    <input
                      type="text"
                      value={logo.url}
                      onChange={(e) => handleUpdateLogo(idx, "url", e.target.value)}
                      placeholder="URL Logo Default (Terang/Natural)"
                      className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono text-[11px]"
                    />
                    <input
                      type="text"
                      value={logo.darkUrl || ""}
                      onChange={(e) => handleUpdateLogo(idx, "darkUrl", e.target.value)}
                      placeholder="Opsional: URL Khusus Mode Gelap"
                      className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono text-[11px]"
                    />
                  </div>

                  {/* Upload & Delete Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <label className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer transition-all" title="Unggah file logo baru">
                      <Upload className={`w-3.5 h-3.5 ${uploadingLogo === idx ? "animate-spin" : ""}`} />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadLogoFile(idx, e)}
                      />
                    </label>
                    <button
                      onClick={() => handleRemoveLogo(idx)}
                      className="p-2 bg-red-950/40 hover:bg-red-900 text-red-400 hover:text-white rounded-lg transition-all cursor-pointer"
                      title="Hapus logo ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── 3. SPONSOR MARQUEE ── */}
      <div className="space-y-3 pt-2 border-t border-slate-800">
        <div>
          <h3 className="font-bold text-white text-sm">Daftar Sponsor Turnamen (Marquee Supported By)</h3>
          <p className="text-xs text-slate-400">
            Jika dikosongkan, komponen banner sponsor otomatis tidak tampil di score-viewer
          </p>
        </div>

        {/* Form Tambah Sponsor */}
        <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-2 text-xs">
          <input
            type="text"
            value={newSponsorName}
            onChange={(e) => setNewSponsorName(e.target.value)}
            placeholder="Nama Sponsor (opsional)"
            className="w-full sm:w-1/3 bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
          <input
            type="text"
            value={newSponsorUrl}
            onChange={(e) => setNewSponsorUrl(e.target.value)}
            placeholder="URL Gambar Sponsor (contoh: /sponsor/WRIN.png)"
            className="w-full sm:flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono text-[11px]"
          />
          <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer transition-all shrink-0">
            <Upload className={`w-3.5 h-3.5 ${uploadingSponsor ? "animate-spin" : ""}`} />
            <span>Upload</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadSponsorFile}
            />
          </label>
          <button
            onClick={handleAddSponsor}
            className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah</span>
          </button>
        </div>

        {/* Grid Sponsor */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 pt-1">
          {sponsors.map((s, idx) => {
            const previewSrc = resolveAdminPreviewUrl(s.logoUrl);
            return (
              <div
                key={idx}
                className="group relative bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex flex-col items-center justify-center gap-1 text-center"
              >
                <div className="w-full h-12 flex items-center justify-center">
                  <img
                    src={previewSrc}
                    alt={s.name || "Sponsor"}
                    className="max-h-full max-w-full object-contain filter contrast-105"
                  />
                </div>
                <span className="text-[10px] text-slate-400 truncate w-full">{s.name || `Sponsor ${idx + 1}`}</span>
                <button
                  onClick={() => handleRemoveSponsor(idx)}
                  className="absolute top-1 right-1 p-1 bg-red-950/80 hover:bg-red-800 text-red-200 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Hapus sponsor"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
