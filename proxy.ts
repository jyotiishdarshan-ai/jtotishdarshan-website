import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

/**
 * First gate only (Next.js 16 calls middleware "proxy"). Every admin page, action and API
 * checks the role again on the server through lib/session.ts.
 */
export default auth((request) => {
  const { pathname, search, origin } = request.nextUrl;
  const role = request.auth?.user?.role;

  if (pathname.startsWith("/api/admin")) {
    if (!role) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    if (role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
    return;
  }
  if (pathname.startsWith("/jyotish-admin")) {
    // Everyone else sees an ordinary 404, so the panel never points to its login page.
    if (role !== "admin") return NextResponse.rewrite(new URL("/page-not-found", origin));
    return;
  }

  // Student pages
  if (role === "admin") return NextResponse.redirect(new URL("/jyotish-admin", origin));
  if (!role) {
    const login = new URL("/login", origin);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
});

export const config = { matcher: ["/jyotish-admin/:path*", "/api/admin/:path*", "/learn/:path*", "/account/:path*"] };
