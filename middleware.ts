import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function clearAdminCookies(response: NextResponse, host: string) {
  const cookieNames = [
    "sangsakala_admin_token",
    "sangsakala_admin_role",
    "sangsakala_admin_user",
    "sangsakala_admin_name",
  ];
  for (const name of cookieNames) {
    // 1. Path root default
    response.cookies.delete(name);
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
    // 2. Domain .sangsakala.com jika di domain utama/subdomain
    if (host.includes("sangsakala.com")) {
      response.cookies.set(name, "", { path: "/", domain: ".sangsakala.com", maxAge: 0 });
    }
    // 3. Domain spesifik host
    response.cookies.set(name, "", { path: "/", domain: host, maxAge: 0 });
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.nextUrl.hostname;

  // Lewati file statis, internal, opengraph-image, dan favicon
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/opengraph-image") ||
    pathname.startsWith("/icon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get("sangsakala_admin_token")?.value;

  // 1. Jika pengguna membuka halaman /login
  if (pathname === "/login") {
    // Jika tidak ada token sama sekali, izinkan akses ke /login
    if (!token) {
      return NextResponse.next();
    }

    // Jika ada token, verifikasi apakah masih valid
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const verifyRes = await fetch(`${API_URL}/auth/verify`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (verifyRes.ok) {
        // Token valid: lempar ke dashboard /
        const homeUrl = new URL("/", request.url);
        return NextResponse.redirect(homeUrl);
      } else {
        // Token TIDAK valid / expired:
        // PENTING: DILARANG me-redirect ke /login lagi karena pengguna SUDAH DI /login (mencegah ERR_TOO_MANY_REDIRECTS)
        // Cukup hapus cookie lama dan render halaman /login
        const response = NextResponse.next();
        clearAdminCookies(response, host);
        return response;
      }
    } catch (err) {
      console.warn("⚠️ API Verifikasi offline/timeout saat middleware berjalan di /login:", err);
      // Jika backend gagal dihubungi, bersihkan cookie dan tetap tampilkan /login
      const response = NextResponse.next();
      clearAdminCookies(response, host);
      return response;
    }
  }

  // 2. Jika pengguna membuka halaman selain /login tanpa token
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Jika pengguna membuka halaman selain /login dengan token
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const verifyRes = await fetch(`${API_URL}/auth/verify`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!verifyRes.ok) {
      // Token expired atau invalid signature: redirect ke /login dan hapus cookies
      const response = NextResponse.redirect(new URL("/login", request.url));
      clearAdminCookies(response, host);
      return response;
    }
  } catch (err) {
    console.warn("⚠️ API Verifikasi offline/timeout saat middleware berjalan:", err);
    // SECURITY: Fail-closed — jika backend tidak bisa dihubungi, tolak akses.
    // Client-side fetchApi() interceptor akan menangani re-auth saat API kembali online.
    const response = NextResponse.redirect(new URL("/login", request.url));
    clearAdminCookies(response, host);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*$).*)",
  ],
};
