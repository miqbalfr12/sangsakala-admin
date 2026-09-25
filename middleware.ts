import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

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

  // Jika belum login dan bukan di halaman /login, redirect ke /login
  if (!token && pathname !== "/login" && !pathname.startsWith("/opengraph-image")) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (token) {
    // SECURITY PATCH: Validasi Signature Token via API Backend (Isu C: Keamanan Token Admin)
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    
    try {
      // Panggil endpoint /auth/verify untuk mengecek validitas kriptografi JWT
      const verifyRes = await fetch(`${API_URL}/auth/verify`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!verifyRes.ok) {
        // Jika 401 Unauthorized (invalid signature / expired)
        const response = NextResponse.redirect(new URL("/login", request.url));
        response.cookies.delete("sangsakala_admin_token");
        response.cookies.delete("sangsakala_admin_user");
        return response;
      }
    } catch (err) {
      console.warn("⚠️ API Verifikasi offline saat middleware berjalan:", err);
      // Jika API offline, kita biarkan lolos sementara karena toh halaman admin yang memanggil API data 
      // nantinya akan gagal dan ter-logout juga oleh interceptor axios/fetch.
    }

    // Jika token valid dan mencoba mengakses /login, lempar ke dashboard
    if (pathname === "/login") {
      const homeUrl = new URL("/", request.url);
      return NextResponse.redirect(homeUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*$).*)",
  ],
};
