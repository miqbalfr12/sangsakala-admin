# 🛡️ ARCH: `sangsakala-admin` — Dokumen Arsitektur Internal

> **Status**: Aktif (Living Document)
> **Versi SemVer**: `v2.62.7`
> **Tanggal Dibuat**: 25 September 2026
> **Terakhir Diperbarui**: 21 Oktober 2026 (Gen-2 SSOT: Explicit eventId & eventSlug Scoping on Score Validation Modals, Universal Multi-Target Scoring)
> **Penulis Analisis**: Senior Frontend Developer (AI Agent)
> **Scope**: HANYA `sangsakala-admin`. Sub-project lain diabaikan penuh.
> **Referensi Kode**: Seluruh analisis merujuk kode aktual yang dibaca dari filesystem.

---

## 📌 1. Gambaran Umum Service

`sangsakala-admin` adalah **Dashboard Operasional Panitia** — antarmuka web yang menjadi pusat kendali seluruh kegiatan turnamen FESPATI. Dari sini, tim IT panitia mengelola peserta, mengalokasikan G-BT, memantau antrean scorecard runner secara real-time, mengontrol fase turnamen (Kualifikasi → Eliminasi → Aduan), hingga mencetak dokumen resmi.

### Stack Teknologi

| Komponen | Teknologi | Versi |
|:---|:---|:---|
| **Framework** | Next.js (App Router) | 16.3.1 |
| **Runtime** | React | 19.2.8 |
| **Language** | TypeScript | ^5 |
| **Styling** | Tailwind CSS v4 | ^4 |
| **Icon Library** | Lucide React | ^1.33.0 |
| **Toast Notifications** | Sonner | ^2.0.8 |
| **Realtime** | Socket.io Client | ^4.8.3 |
| **Excel Export** | xlsx | ^0.18.5 |
| **Class Merging** | clsx + tailwind-merge | — |
| **State Management** | **React `useState` / `useRef` murni** — tidak ada library eksternal |
| **Data Fetching** | **`fetch` native** via `lib/api.ts` — tidak ada SWR/React Query |

### Port & Environment

```env
NEXT_PUBLIC_API_URL=http://localhost:4000      # → sangsakala-api (Bun/Hono)
NEXT_PUBLIC_SOCKET_URL=http://localhost:3002   # → sangsakala-socket (Express/Socket.io)
NEXT_PUBLIC_EVENT_SLUG=indonesia-horsebow-competition-2026
```

Server berjalan di **port 3005** (`next start -p 3005`). Di VPS, accessible via subdomain `admin.sangsakala.com` melalui Nginx reverse proxy.

---

## 🗂️ 2. Struktur Folder & Tanggung Jawab

```
sangsakala-admin/
├── middleware.ts                # 🔐 Next.js Edge Middleware — Auth Guard Layer 1 (cookie check)
├── next.config.ts               # Konfigurasi Next.js (minimal — webpack mode)
│
├── app/                         # App Router — seluruh halaman & routing
│   ├── layout.tsx               # Root Layout: Sidebar + Navbar + AuthGuard wrapper + Toaster
│   ├── page.tsx                 # / → Dashboard Ringkasan Turnamen (KPI stats, quick links)
│   ├── globals.css              # Tailwind CSS v4 directives
│   ├── icon.png                 # Favicon
│   ├── opengraph-image.tsx      # OG Image generator (Next.js)
│   │
│   ├── login/
│   │   └── page.tsx             # /login → PIN Keypad Interface (numeric pad custom)
│   ├── participants/
│   │   └── page.tsx             # /participants → Manajemen Peserta (tabel + search + sort + CRUD modal)
│   ├── gbt/
│   │   └── page.tsx             # /gbt → G-BT Manager (visualisasi bantalan, auto-pack, manual override)
│   ├── queue/
│   │   └── page.tsx             # /queue → Antrean Scorecard + Klasemen FESPATI Live (HALAMAN PALING KOMPLEKS)
│   ├── settings/
│   │   └── page.tsx             # /settings → Stage Controller, Event Switcher, Broadcast WA, Maintenance
│   ├── bracket/
│   │   └── page.tsx             # /bracket → Bagan Eliminasi Head-to-Head (Aduan)
│   ├── recap/
│   │   └── page.tsx             # /recap → Rekapitulasi statistik gabungan
│   ├── users/
│   │   └── page.tsx             # /users → CRUD Akun & PIN Panitia
│   ├── category-sheet/
│   │   └── page.tsx             # /category-sheet → Konfigurasi Detail per Kategori
│   ├── print/
│   │   └── page.tsx             # /print → Generator & Print View Dokumen (scoresheet, sertifikat, etiket)
│   ├── activity-logs/
│   │   └── page.tsx             # /activity-logs → Audit Trail semua aksi panitia
│   └── sync-log/
│       └── page.tsx             # /sync-log → [LEGACY] Riwayat log sinkronisasi GAS (arsip)
│
├── components/                  # Shared UI Components
│   ├── AuthGuard.tsx            # 🔐 Client-side Auth Guard Layer 2 (localStorage token check)
│   ├── Navbar.tsx               # Header sticky: Event Switcher dropdown + status DB badge
│   ├── Sidebar.tsx              # Navigasi kiri: 11 menu items + user badge + logout button
│   ├── BroadcastConfirmModal.tsx # Modal konfirmasi blast WA massal + preview template
│   └── CertificateSettingsCard.tsx # Card konfigurasi sertifikat (35KB — fitur terbesar di components)
│
└── lib/                         # Shared Utilities
    ├── api.ts                   # 🌐 API Client: fetchApi(), token manager (localStorage + cookie sync)
    ├── categoryOrder.ts         # 📋 getCategoryOrderRank() + sortCategoriesCanonical() — FESPATI canonical order
    ├── targetFace.ts            # 🎯 MULTI-TARGET FACE: Keypads, physical key filtering, tie-breaker columns, local score calculations, shoot-off score options (RING_6, RING_5, MEGA_MENDUNG, RING_PUTA, PUTA)
    └── broadcastTemplates.ts    # 📣 Template generator pesan WA broadcast per tipe event
```

### Peta Navigasi (NAV_ITEMS dari `Sidebar.tsx`)

| Label Sidebar | Route | Tanggung Jawab Utama |
|:---|:---|:---|
| Dashboard | `/` | KPI stats, quick action hub, daftar kategori |
| Peserta | `/participants` | CRUD peserta, search/sort/filter, verifikasi foto, export Excel |
| Rekapitulasi | `/recap` | Summary statistik gabungan per kategori |
| Log Aktivitas | `/activity-logs` | Audit trail real-time semua aksi panitia |
| User Panitia | `/users` | CRUD akun panitia + reset PIN |
| Sheet Kategori | `/category-sheet` | Konfigurasi arrowCount, rambahan, G-BT config per kategori |
| G-BT Manager | `/gbt` | Visualisasi grid bantalan + auto-pack + manual override |
| Antrean & Skor | `/queue` | Live antrean runner + klasemen FESPATI real-time |
| Bagan Aduan | `/bracket` | H2H match bracket eliminasi |
| Cetak Dokumen | `/print` | Generator scoresheet, sertifikat, etiket (print view) |
| Pengaturan | `/settings` | Stage control, event switch, broadcast WA, maintenance mode |

---

## 🔄 3. Alur Proses & Keterkaitan Fungsi (Function Tracing)

### 3.1 Alur Autentikasi (Login Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin Panitia (Browser)
    participant MW as middleware.ts (Next.js Edge)
    participant Login as /login/page.tsx
    participant API as sangsakala-api POST /auth/login
    participant LS as localStorage
    participant Cookie as document.cookie
    participant AG as AuthGuard.tsx

    Admin->>MW: GET /participants (URL apapun selain /login)
    MW->>MW: Cek cookie: req.cookies.get("sangsakala_admin_token")
    alt Cookie TIDAK ADA
        MW-->>Admin: 302 Redirect → /login
    else Cookie ADA
        MW-->>Admin: Next() — lanjut render
    end

    Admin->>Login: Buka /login, ketik PIN via numeric keypad
    Login->>API: POST /auth/login { pin: "082026" }
    API-->>Login: 200 { success: true, accessToken, user: { role, name } }
    Login->>LS: setStoredToken() → localStorage.setItem("sangsakala_admin_token", token)
    Login->>LS: localStorage.setItem("sangsakala_admin_role", role)
    Login->>LS: localStorage.setItem("sangsakala_admin_name", name)
    Login->>Cookie: syncAdminCookie() → document.cookie = "sangsakala_admin_token=..."
    Note over Cookie: Cookie: path=/, max-age=604800 (7 hari), SameSite=Lax, Secure (jika https)
    Note over Cookie: Di produksi: juga set untuk domain=.sangsakala.com (cross-subdomain)
    Login->>Admin: window.location.href = "/" (hard redirect)

    Admin->>AG: AuthGuard.tsx useEffect [pathname]
    AG->>LS: getStoredToken() → baca dari localStorage
    alt Token ADA
        AG->>Cookie: syncAdminCookie() — pastikan cookie segar
        AG->>Admin: setIsAuthenticated(true) → render children
    else Token TIDAK ADA
        AG->>Admin: window.location.href = "/login"
    end
```

**Mekanisme Dual-Guard:** Proteksi berlapis dua:

| Lapisan | Komponen | Metode | Kecepatan | Keterbatasan |
|:---|:---|:---|:---|:---|
| **Layer 1** | `middleware.ts` | Cek cookie + Verifikasi Kriptografis via API | Server-side, di Edge Runtime | Melakukan `fetch` ke `GET /auth/verify` untuk memvalidasi *signature* JWT. Jika 401, cookie dihapus & redirect ke `/login`. |
| **Layer 2** | `AuthGuard.tsx` | Cek localStorage di client | Client-side, setelah hydration | Bisa ada flash loading sebelum redirect |

> [!NOTE]
> **Mengapa dua mekanisme?** `middleware.ts` berjalan di Edge (server) dan hanya bisa membaca cookie — itulah mengapa `lib/api.ts` menyalin token dari `localStorage` ke cookie via `syncAdminCookie()`. `AuthGuard.tsx` diperlukan sebagai *fallback* client-side dan untuk kasus di mana cookie dan localStorage tidak sinkron.

### 3.2 Token Storage — Arsitektur Dual-Store

```
┌──────────────────────────────────────────────────────────────────────┐
│ localStorage                                                          │
│ ├── "sangsakala_admin_token"  ← Access JWT (4 jam dari API)          │
│ ├── "sangsakala_admin_role"   ← "master" | "admin" | "data-entry"    │
│ └── "sangsakala_admin_name"   ← Nama display di sidebar              │
│                                                                       │
│ Dibaca oleh: getStoredToken(), getStoredUser()                        │
│ Ditulis oleh: setStoredToken() → selalu diikuti syncAdminCookie()     │
│ Dihapus oleh: clearStoredToken() → juga menghapus cookie             │
└──────────────────────────────────────────────────────────────────────┘
         │ sync (satu arah, localStorage → Cookie)
         ▼
┌──────────────────────────────────────────────────────────────────────┐
│ document.cookie (HTTP Cookie)                                         │
│ ├── "sangsakala_admin_token"  ← Sama dengan localStorage             │
│ └── "sangsakala_admin_role"   ← Sama dengan localStorage             │
│                                                                       │
│ Dibaca oleh: middleware.ts (Next.js Edge)                             │
│ Di produksi: domain=.sangsakala.com (agar bisa cross-subdomain)       │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.3 API Client Pattern — `lib/api.ts`

Tidak ada SWR, React Query, atau library fetching eksternal. Seluruh HTTP request menggunakan **`fetchApi()` — native fetch dengan JWT auto-injection**:

```typescript
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = getStoredToken();                    // Baca dari localStorage
  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`); // Auto-inject JWT
  }

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

  // Auto-logout jika token kadaluarsa (401 dari API)
  if (res.status === 401 && typeof window !== "undefined") {
    clearStoredToken();
    if (!window.location.pathname.includes("/login")) {
      window.location.href = "/login";              // Hard redirect ke login
    }
  }

  return res.json();
}
```

**Pola penggunaan di setiap halaman:**
```typescript
// GET request biasa
const res = await fetchApi("/admin/stats");

// POST dengan body JSON
const res = await fetchApi("/admin/active-event", {
  method: "PATCH",
  body: JSON.stringify({ slug: newSlug }),
});

// Parallel fetch (Promise.all pattern — digunakan di dashboard)
const [statsRes, eventsRes] = await Promise.all([
  fetchApi("/admin/stats"),
  fetchApi("/admin/events").catch(() => null),
]);
```

### 3.4 Alur Event Switcher (Manajemen Multi-Event)

Event Switcher hadir di **dua tempat** — `Navbar.tsx` (global, header) dan beberapa halaman individual (`/queue`, `/settings`):

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin
    participant Navbar as Navbar.tsx
    participant API as sangsakala-api
    participant DB as app_settings (PostgreSQL)
    participant Pages as Semua Halaman

    Navbar->>API: GET /admin/events [pada setiap route change]
    API-->>Navbar: { events: [...], activeEventSlug: "selekcab-2026" }
    Navbar->>Navbar: setEventsList(events), setActiveEvent(current)
    Note over Navbar: Re-fetch dipicu oleh useEffect([pathname])

    Admin->>Navbar: Pilih event baru dari <select>
    Navbar->>API: PATCH /admin/active-event { slug: "indonesia-horsebow-2026" }
    API->>DB: UPDATE app_settings SET value = "indonesia-horsebow-2026" WHERE key = "active_event_slug"
    API-->>Navbar: { success: true }
    Navbar->>Pages: window.location.reload()
    Note over Pages: Seluruh halaman memuat ulang data dengan event baru
```

> [!IMPORTANT]
> `Navbar.tsx` memanggil `loadActiveEvent()` (GET `/admin/events`) pada **setiap perubahan pathname** (`useEffect([pathname])`). Ini memastikan event yang ditampilkan selalu sinkron, tapi berarti ada satu API call ekstra setiap kali user navigasi antar halaman.

---

## 📡 4. Integrasi Real-time: Socket.io

Hanya halaman `/queue` yang memiliki koneksi Socket.io aktif. Halaman lain menggunakan **manual refresh** (tombol "Segarkan").

### Implementasi di `queue/page.tsx`

```typescript
useEffect(() => {
  // Deteksi URL socket: produksi vs lokal
  const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ||
    (window.location.hostname.includes("sangsakala.com")
      ? "https://socket.sangsakala.com"
      : "http://localhost:3002");

  const socket: Socket = io(SOCKET_URL, {
    transports: ["websocket", "polling"],  // WebSocket prioritas, polling sebagai fallback
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
  });

  socket.on("connect", () => {
    setIsSocketConnected(true);
    loadQueue(true);           // Silent refresh saat reconnect
    if (selectedCatIdRef.current) loadRankings(true);
  });

  socket.on("disconnect", () => setIsSocketConnected(false));

  // Debounce: tunggu 500ms setelah event terakhir sebelum refresh
  let refreshDebounce: NodeJS.Timeout | null = null;
  const triggerSilentRefresh = () => {
    if (refreshDebounce) clearTimeout(refreshDebounce);
    refreshDebounce = setTimeout(() => {
      loadQueue(true);
      if (selectedCatIdRef.current) loadRankings(true);
    }, 500);
  };

  // Daftar event yang memicu refresh data
  socket.on("queue_added", triggerSilentRefresh);
  socket.on("new_queue_item", triggerSilentRefresh);
  socket.on("item_completed", triggerSilentRefresh);
  socket.on("queue_completed", triggerSilentRefresh);
  socket.on("livescore_updated", triggerSilentRefresh);
  socket.on("score_updated", triggerSilentRefresh);

  // Fallback polling 60 detik jika socket putus
  const fallbackInterval = setInterval(() => {
    if (!socket.connected) {
      loadQueue(true);
      if (selectedCatIdRef.current) loadRankings(true);
    }
  }, 60000);

  return () => {
    if (refreshDebounce) clearTimeout(refreshDebounce);
    clearInterval(fallbackInterval);
    socket.disconnect();      // Cleanup saat unmount
  };
}, [categories]);             // ← Re-subscribe hanya jika list kategori berubah
```

**Tabel Event Socket.io yang Didengarkan:**

| Event | Source | Aksi yang Dipicu |
|:---|:---|:---|
| `queue_added` | Runner upload foto baru | `triggerSilentRefresh()` → `loadQueue` + `loadRankings` |
| `new_queue_item` | Runner (alias event lama) | `triggerSilentRefresh()` |
| `item_completed` | Data-entry selesai input | `triggerSilentRefresh()` |
| `queue_completed` | Data-entry selesai (alias) | `triggerSilentRefresh()` |
| `livescore_updated` | `sangsakala-api` POST `/clear-cache` | `triggerSilentRefresh()` |
| `score_updated` | (event alternatif) | `triggerSilentRefresh()` |

> [!NOTE]
> **Debounce 500ms di sisi client**: Ini melengkapi debounce 3 detik yang ada di `sangsakala-socket`. Jika 5 event socket datang bersamaan dalam 500ms, hanya 1 fetch API yang dieksekusi. Ini mencegah "refresh storm" di sisi client admin.

**`useRef` untuk Closure Stale State** — Pola teknis penting di `queue/page.tsx`:

```typescript
// Refs untuk menghindari stale closure di dalam callback socket
const activeEventRef = useRef(activeEvent);
const selectedCatIdRef = useRef(selectedCatId);
const queueStatusRef = useRef(queueStatus);
const activeStageRef = useRef(activeStage);

// Sinkronkan ref setiap kali state berubah
useEffect(() => { activeEventRef.current = activeEvent; }, [activeEvent]);
useEffect(() => { selectedCatIdRef.current = selectedCatId; }, [selectedCatId]);
// ... dst
```

Karena callback socket (`triggerSilentRefresh`) dibuat sekali di `useEffect([], [categories])`, ia akan "tertangkap" (closure) pada nilai state awal. Dengan menyimpan state ke `useRef` dan selalu membaca `.current` di dalam callback, admin dashboard selalu menggunakan nilai state terkini tanpa perlu menutup dan membuka koneksi socket setiap kali state berubah.

---

## 🧠 5. State Management & Logika Khusus

### 5.1 Filosofi State: "Co-located, No Global Store"

`sangsakala-admin` **tidak menggunakan** Zustand, Redux, React Context, atau library state management apapun. Setiap halaman mengelola state-nya sendiri secara lokal:

```
Tidak ada global store. State per-halaman sepenuhnya independen.
Komunikasi antar halaman: melalui URL params atau re-fetch dari API.
```

**Pola state yang konsisten di setiap halaman:**

```typescript
// Pattern standar yang ditemukan di seluruh halaman:
const [data, setData] = useState<any[]>([]);       // Data utama
const [loading, setLoading] = useState(true);       // Loading state
const [isModalOpen, setIsModalOpen] = useState(false); // Modal state
const [editForm, setEditForm] = useState({...});    // Form state (manual, tanpa RHF)
```

> [!NOTE]
> **Tidak ada React Hook Form / Zod di admin**. Semua form menggunakan `useState` murni + validasi inline. Ini berbeda dari sebagian frontend modern, tapi konsisten dengan filosofi minimalis yang dipilih untuk project ini.

### 5.2 `useMemo` untuk Filter & Sort Peserta

Halaman `/participants` (tabel terbesar di dashboard) menggunakan `useMemo` untuk menghindari re-komputasi filter+sort setiap render:

```typescript
// Dari participants/page.tsx — client-side filter + sort yang efisien
const filteredParticipants = useMemo(() => {
  let result = [...participants];

  // Filter berdasarkan search, kategori, status
  if (search) {
    result = result.filter(p =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.uniqueId?.toLowerCase().includes(search.toLowerCase()) ||
      p.kontingen?.toLowerCase().includes(search.toLowerCase())
    );
  }
  if (selectedCat) {
    result = result.filter(p => p.categories?.some((c: any) => c.id === selectedCat));
  }
  if (selectedStatus) {
    result = result.filter(p => p.categories?.some((c: any) => c.paymentStatus === selectedStatus));
  }

  // Sort multi-field (sortField: "name" | "uniqueId" | "status" | "gbt" | dll.)
  result.sort((a, b) => {
    // ... sort logic per field
    return sortDirection === "asc" ? comparison : -comparison;
  });

  return result;
}, [participants, search, selectedCat, selectedStatus, sortField, sortDirection]);
```

### 5.3 Expandable Row (Drill-down Rambahan)

Halaman `/queue` menampilkan tabel klasemen FESPATI dengan kemampuan drill-down per atlet — klik baris untuk melihat skor detail per rambahan:

```typescript
const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

const toggleRow = (participantId: string) => {
  setExpandedRows(prev => {
    const next = new Set(prev);
    if (next.has(participantId)) next.delete(participantId);
    else next.add(participantId);
    return next;  // Return Set baru (immutable pattern)
  });
};

// Di JSX:
{isExpanded && (
  <tr className="bg-slate-950/70">
    <td colSpan={8}>
      {/* Tampilkan rambahan data: ["+", "6", "5", ...] per rambahan */}
    </td>
  </tr>
)}
```

### 5.4 Sorting Multi-Field di Tabel Peserta

```typescript
type SortField = "regNum" | "uniqueId" | "name" | "kontingen" | "category" | "gbt" | "status" | "absen";
type SortDirection = "asc" | "desc";

const [sortField, setSortField] = useState<SortField>("regNum");
const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

const handleSort = (field: SortField) => {
  if (sortField === field) {
    setSortDirection(prev => prev === "asc" ? "desc" : "asc"); // Toggle
  } else {
    setSortField(field);
    setSortDirection("asc"); // Reset ke ascending saat ganti field
  }
};
```

### 5.5 Canonical Category Sorting (`lib/categoryOrder.ts`)

Ini adalah shared utility yang **dipakai di 5+ halaman** untuk memastikan urutan kategori selalu sesuai aturan FESPATI:

```
U9-PA(1) → U9-PI(2) → U12-PA(3) → U12-PI(4) → U15-PA(5) → U15-PI(6)
→ U18-PA(7) → U18-PI(8) → Dewasa-PA(9) → Dewasa-PI(10)
→ Jemparing-PA(11) → Jemparing-PI(12) → Official(99)
```

Logika deteksi menggunakan **slug normalization** (`replace(/[^a-z0-9]/g, "")`) untuk toleran terhadap variasi format nama:

```typescript
// Contoh deteksi robust:
if (s.includes("u9pa") || (n.includes("u9") && (n.includes("putra") || n.includes("pa")))) return 1;
```

`sortCategoriesCanonical()` juga secara eksplisit **mengeluarkan** kategori `demo-template` dan `simulasi` dari daftar — ini adalah proteksi terhadap data test yang tidak sengaja muncul di UI produksi.

---

## 🔐 6. Proteksi Routing — Dual Auth Guard

```mermaid
flowchart TD
    A["User request ke URL apapun"] --> B["middleware.ts (Edge Runtime)"]
    B --> C{"Cookie sangsakala_admin_token ada?"}
    C -- "Tidak ada & bukan /login" --> D["302 Redirect → /login"]
    C -- "Ada & URL = /login" --> E["302 Redirect → /"]
    C -- "Ada & bukan /login" --> F["Next() — render halaman"]
    C -- "Tidak ada & URL = /login" --> G["Next() — render login"]

    F --> H["RootLayout renders AuthGuard"]
    H --> I["AuthGuard useEffect: getStoredToken()"]
    I --> J{"localStorage token ada?"}
    J -- "Tidak" --> K["window.location.href = /login"]
    J -- "Ya" --> L["syncAdminCookie() — refresh cookie"]
    L --> M["setIsAuthenticated(true)"]
    M --> N["Render children (halaman yang diminta)"]

    G --> O["Login Page: PIN Keypad"]
    O --> P["POST /auth/login → dapat JWT"]
    P --> Q["setStoredToken() + syncAdminCookie()"]
    Q --> R["window.location.href = /"]
```

**Kasus Edge yang Ditangani:**

| Kasus | Penanganan |
|:---|:---|
| Tab baru dibuka tanpa login | `middleware.ts` redirect ke `/login` |
| Token logout dari tab lain | `clearStoredToken()` hapus localStorage + cookie; halaman lain tetap "terlihat" sampai refresh |
| Token expired (API kembalikan 401) | `fetchApi()` auto-clear token + hard redirect ke `/login` |
| User coba akses `/login` saat sudah login | `middleware.ts` redirect ke `/` |

> [!IMPORTANT]
> **Kelemahan Desain**: Token tidak diverifikasi signature-nya di sisi client — hanya keberadaannya. Jika seseorang memasukkan token palsu ke localStorage, middleware akan melewatkannya. Proteksi sesungguhnya ada di `sangsakala-api` (JWT verify di setiap request), bukan di Next.js middleware ini.

---

## 🖼️ 7. Analisis Halaman-Halaman Kritis

### 7.1 `/queue` — Halaman Paling Kompleks (2300+ baris)

**Fitur & Pembaruan Arsitektur (Pasca-Selekcab Garut 2026):**
- Layout dua kolom: antrean scorecard (kiri) + klasemen FESPATI / bagan aduan (kanan)
- Live Socket.io dengan debounce 500ms
- Event Switcher inline (PATCH `/admin/active-event`)
- Toggle babak: Kualifikasi / Eliminasi / Aduan
  - Aduan memiliki sub-filter babak: 1/16 → 1/8 → 1/4 → Semifinal → Final
- **Isolasi Ketat Foto Scorecard Antar-Tahap**:
  - `allRambahans` pada item berstatus `ADUAN` diisolasi ketat dari data `viewerData.kualifikasi`.
  - Mengeliminasi bug rembesan foto Kualifikasi ke Aduan saat rambahan diklik (`switchModalRambahan`).
- **Dukungan Validasi & Scorecard Tab Aduan (Bagan)**:
  - Setiap kartu match pada Tab Aduan (Bagan) dan modal detail match (`selectedMatch`) memiliki tombol `[Validasi & Scorecard]`.
  - Validator dapat memvalidasi lembar skor fisik pertandingan 1v1 kedua atlet secara langsung dari antrean queue.
- **Keypad Sentuh & Keyboard Fisik Adaptif 5 Sasaran**:
  - Keypad on-screen dan event listener keyboard fisik laptop menyaring input angka legal sesuai profil sasaran (`RING_6`, `RING_5`, `MEGA_MENDUNG`, `RING_PUTA`, `PUTA`) via `lib/targetFace.ts`.
- Expandable row: klik baris atlet → tampilkan skor per rambahan per anak panah
- Modal foto scorecard (preview fullscreen dengan gambar dari API)
- Fallback polling 60 detik saat socket putus

**Kolom Klasemen & Tie-Breaker Adaptif**:
```
RING_6       : Total | Jml + | Jml 6 | Jml 5
RING_5       : Total | Jml + | Jml 5 | Jml 4
MEGA_MENDUNG : Total | Jml 10 | Jml 9 | Jml 8
RING_PUTA    : Total | Jml 2 | Jml 1
PUTA         : Total | Jml 1
```

Kolom `Jml +` diberikan warna merah untuk menegaskan prioritasnya sebagai tie-breaker utama.

### 7.2 `/settings` — Command Center Turnamen (1504 baris, 70KB)

Halaman terbesar di seluruh dashboard. Berisi:

| Fitur | Endpoint API | Fungsi |
|:---|:---|:---|
| **Event Switcher** | `PATCH /admin/active-event` | Switch event aktif global |
| **Stage Controller** | `PATCH /admin/stages/:catId` | Toggle showKualifikasi/showEliminasi/showAduan per kategori |
| **Batch Stage Control** | `POST /admin/stages/batch` | Buka/kunci semua kategori sekaligus |
| **Broadcast WA** | `POST /admin/broadcast/wa` | Blast notifikasi WhatsApp ke semua peserta |
| **Force Logout All** | via Socket `force_logout_all` | Kick semua sesi panitia |
| **Maintenance Mode** | `PATCH /admin/events/:id` (config jsonb) | Aktifkan halaman maintenance di score-viewer |
| **Certificate Settings** | via `CertificateSettingsCard` | Konfigurasi template sertifikat |

### 7.3 `/participants` — Tabel Data Terbesar (2304 baris, 114KB)

Fitur lengkap manajemen peserta:
- **Search real-time** (client-side `useMemo`) — tidak ada debounce, langsung filter saat ketik
- **Multi-column sort** (8 field: regNum, name, kontingen, category, gbt, status, absen, dll.)
- **Filter kombinasi**: kategori + status pembayaran
- **Modal Edit** — update biodata, status payment, hadir, koordinator
- **Modal Tambah Peserta** — dua mode: `EXISTING_ORDER` (tambah kategori ke order yang ada) atau `NEW_ORDER` (peserta baru)
- **Export Excel** via library `xlsx`
- **Preview foto** absen dan scorecard (lightbox modal)

### 7.4 `/print` — Print-Safe Layout

`layout.tsx` root sudah menyertakan class Tailwind `print:hidden` dan `print:block` secara sistematis:

```tsx
<div className="print:hidden">
  <Sidebar />        {/* Sembunyi saat print */}
</div>
<div className="flex-1 flex flex-col print:block">
  <div className="print:hidden">
    <Navbar />         {/* Sembunyi saat print */}
  </div>
  <main className="print:p-0 print:m-0 print:overflow-visible">
    {children}         {/* Konten halaman — termasuk di print */}
  </main>
</div>
```

Saat browser `Ctrl+P`, hanya konten halaman (scoresheet/sertifikat) yang dicetak — sidebar dan navbar hilang otomatis.

### 7.5 `/gbt` & `/category-sheet` — Manajemen Aduan, Multi-Target, & Stage Lock Warning

1. **Pengesahan Cepat Aduan & Kunci Podium (`GbtAduan.tsx`)**:
   - Toolbar Tab Final: Tombol `[⚡ Sahkan Hasil Final & Kunci Podium]` berada di samping `[Release Sertifikat Juara]` dan `[🟢 Rilis G-BT]`. Memicu `POST /admin/gbt/aduan/categories/:catId/finalize-final` untuk mengesahkan match dan mengunci podium ke tabel `rankings`.
   - Kartu Match Individu: Tombol `[⚡ Sahkan Selesai]` (`POST /admin/gbt/aduan/matches/:id/finalize-early`) mengesahkan match yang selesai lebih awal (misal 1 rambahan) agar tidak berstatus pending.
   - Header Bagan: Tombol `[🔄 Re-Seed dari Eliminasi]` (`POST /admin/gbt/aduan/categories/:catId/reseed`) untuk menyusun ulang bagan aduan babak pertama dari hasil peringkat tahap Eliminasi.
2. **Modal Shoot-Off Adaptif (`ShootoffModal.tsx`)**:
   - `SCORE_OPTIONS` otomatis berganti menyesuaikan `targetFaceType`:
     - `RING_6`: `["0 (M)", "1", "2", "3", "4", "5", "6", "+ (Center)"]`
     - `RING_5`: `["0 (M)", "1", "2", "3", "4", "5", "+ (Center)"]`
     - `MEGA_MENDUNG`: `["0 (M)", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]`
     - `RING_PUTA`: `["0 (M)", "1", "2"]`
     - `PUTA`: `["0 (M)", "1"]`
   - Logika `parseVal` matematis dan penentu anak panah terdekat (*Closest to Center*).
3. **Banner Peringatan Gembok Tahapan (`app/category-sheet/page.tsx`)**:
   - Banner amber otomatis muncul jika data skor Eliminasi atau Aduan sedang berlangsung di internal namun tab publik di score-viewer masih berstatus `LOCKED`.
   - Tombol shortcut langsung mengarahkan panitia ke `/gbt` untuk membuka gembok.
4. **Isolasi Event Sinkronisasi Sertifikat (`app/print/page.tsx`)**:
   - `handleSyncCert` mengirim `{ eventId, categoryId }` aktif agar penomoran sertifikat terisolasi penuh pada turnamen yang sedang dibuka.

---

## 📊 8. Ringkasan Dependency Graph Antar File

```mermaid
flowchart TD
    MW[middleware.ts] -->|cek cookie| ALL[Semua Route]

    subgraph Layout["app/layout.tsx (Root Layout)"]
        AG[AuthGuard.tsx]
        SB[Sidebar.tsx]
        NB[Navbar.tsx]
        Toaster[sonner Toaster]
    end

    ALL --> Layout

    NB -->|fetchApi| APIEVENTS[GET /admin/events]
    NB -->|fetchApi| APISWITCH[PATCH /admin/active-event]
    SB -->|getStoredUser| LIBAPI[lib/api.ts]
    AG -->|getStoredToken| LIBAPI
    AG -->|syncAdminCookie| LIBAPI

    subgraph Pages["app/*/page.tsx"]
        P1[page.tsx — Dashboard]
        P2[login/page.tsx]
        P3[participants/page.tsx]
        P4[queue/page.tsx]
        P5[settings/page.tsx]
        P6[gbt/page.tsx]
        P7[bracket/page.tsx]
        P8[print/page.tsx]
    end

    P2 -->|fetch native| APILOGIN[POST /auth/login]
    P2 -->|setStoredToken| LIBAPI
    P1 -->|fetchApi| APISTATS[GET /admin/stats]
    P3 -->|fetchApi| APIPARTS[GET /admin/participants]
    P4 -->|fetchApi| APIQUEUE[GET /queue]
    P4 -->|fetchApi| APIVIEWER[GET /scores/viewer/:catId]
    P4 -->|io()| SOCKET[sangsakala-socket :3002]
    P5 -->|fetchApi| APISTAGES[PATCH /admin/stages]
    P5 -->|fetchApi| APIBCAST[POST /admin/broadcast/wa]
    P6 -->|fetchApi| APIGBT[GET+POST /admin/gbt]

    Pages -->|fetchApi| LIBAPI
    Pages -->|sortCategoriesCanonical| CATORDER[lib/categoryOrder.ts]
    P5 -->|BroadcastConfirmModal| BCM[components/BroadcastConfirmModal.tsx]
    P5 -->|CertificateSettingsCard| CSC[components/CertificateSettingsCard.tsx]

    LIBAPI -->|Bearer JWT| API[sangsakala-api :4000]
    LIBAPI -->|401 → clearToken| LIBAPI
```

---

*Dokumen ini dihasilkan dari analisis kode sumber aktual `sangsakala-admin` (Next.js 16, React 19) pada 25 September 2026.*
