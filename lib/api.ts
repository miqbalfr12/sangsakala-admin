const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  let token = localStorage.getItem("sangsakala_admin_token");
  if (!token) {
    const match = document.cookie.match(/(?:^|;\s*)sangsakala_admin_token=([^;]*)/);
    if (match && match[1]) {
      try {
        token = decodeURIComponent(match[1]);
        if (token) {
          localStorage.setItem("sangsakala_admin_token", token);
        }
      } catch (e) {
        token = match[1];
      }
    }
  }
  return token;
}

export function syncAdminCookie() {
  if (typeof window === "undefined") return;
  const token = localStorage.getItem("sangsakala_admin_token");
  const role = localStorage.getItem("sangsakala_admin_role") || "admin";
  if (token) {
    const hostname = window.location.hostname;
    const isProd = hostname.endsWith("sangsakala.com");
    const securePart = isProd || window.location.protocol === "https:" ? "; Secure" : "";
    const maxAge = 60 * 60 * 24 * 7; // 7 days
    document.cookie = `sangsakala_admin_token=${encodeURIComponent(token)}; path=/; max-age=${maxAge}${securePart}; SameSite=Lax`;
    document.cookie = `sangsakala_admin_role=${encodeURIComponent(role)}; path=/; max-age=${maxAge}${securePart}; SameSite=Lax`;
    if (isProd) {
      document.cookie = `sangsakala_admin_token=${encodeURIComponent(token)}; path=/; domain=.sangsakala.com; max-age=${maxAge}${securePart}; SameSite=Lax`;
      document.cookie = `sangsakala_admin_role=${encodeURIComponent(role)}; path=/; domain=.sangsakala.com; max-age=${maxAge}${securePart}; SameSite=Lax`;
    }
  }
}

export function setStoredToken(token: string, role: string, name: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("sangsakala_admin_token", token);
  localStorage.setItem("sangsakala_admin_role", role);
  localStorage.setItem("sangsakala_admin_name", name);
  syncAdminCookie();
}

export function clearStoredToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("sangsakala_admin_token");
  localStorage.removeItem("sangsakala_admin_role");
  localStorage.removeItem("sangsakala_admin_name");

  const hostname = window.location.hostname;
  const isProd = hostname.endsWith("sangsakala.com");
  const securePart = isProd || window.location.protocol === "https:" ? "; Secure" : "";
  
  // Hapus cookie root
  document.cookie = `sangsakala_admin_token=; path=/; max-age=0${securePart}; SameSite=Lax`;
  document.cookie = `sangsakala_admin_role=; path=/; max-age=0${securePart}; SameSite=Lax`;
  document.cookie = `sangsakala_admin_user=; path=/; max-age=0${securePart}; SameSite=Lax`;
  document.cookie = `sangsakala_admin_name=; path=/; max-age=0${securePart}; SameSite=Lax`;

  // Hapus cookie domain level .sangsakala.com
  if (isProd) {
    document.cookie = `sangsakala_admin_token=; path=/; domain=.sangsakala.com; max-age=0${securePart}; SameSite=Lax`;
    document.cookie = `sangsakala_admin_role=; path=/; domain=.sangsakala.com; max-age=0${securePart}; SameSite=Lax`;
    document.cookie = `sangsakala_admin_user=; path=/; domain=.sangsakala.com; max-age=0${securePart}; SameSite=Lax`;
    document.cookie = `sangsakala_admin_name=; path=/; domain=.sangsakala.com; max-age=0${securePart}; SameSite=Lax`;
  }
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("sangsakala_admin_token");
  const role = localStorage.getItem("sangsakala_admin_role");
  const name = localStorage.getItem("sangsakala_admin_name");
  if (!token) return null;
  syncAdminCookie();
  return { token, role: role || "admin", name: name || "Administrator" };
}

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && typeof window !== "undefined") {
    clearStoredToken();
    if (!window.location.pathname.includes("/login")) {
      window.location.href = "/login";
    }
  }

  return res.json();
}
