import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const url = request.nextUrl.clone();
  const { pathname } = url;

  // 1. Security Headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );

  // 2. Bot & Crawler Optimization
  const userAgent = request.headers.get("user-agent") || "";
  const isBot = /googlebot|bingbot|yandex|duckduckbot|baiduspider|twitterbot|facebookexternalhit/i.test(userAgent);
  if (isBot) {
    response.headers.set("X-Robots-Tag", "index, follow");
  }

  // 3. Geo & Country Detection
  const country = request.geo?.country || request.headers.get("cf-ipcountry") || "IN";
  response.headers.set("X-User-Country", country);

  // 4. A/B Testing Variant Cookie Assignment
  let experimentVariant = request.cookies.get("desk_ab_variant")?.value;
  if (!experimentVariant) {
    experimentVariant = Math.random() < 0.5 ? "A" : "B";
    response.cookies.set("desk_ab_variant", experimentVariant, {
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      httpOnly: false,
      sameSite: "lax"
    });
  }

  // 5. Admin Protected Routes Guard
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const sessionToken = request.cookies.get("session")?.value || request.cookies.get("admin_token")?.value;
    if (!sessionToken) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("returnTo", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets (/css, /js, /images)
     */
    "/((?!api|_next/static|_next/image|css|js|images|favicon.ico).*)"
  ]
};
