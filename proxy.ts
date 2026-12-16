import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

/**
 * First gate only (Next.js 16 calls middleware "proxy"). Every admin page, action and API
 * checks the role again on the server through lib/session.ts.
 */
export default auth((request) => {
  const { pathname, search } = request.nextUrl;
  const user = request.auth?.user;
  const isAdminApi = pathname.startsWith("/api/admin");
  const isAdmin = isAdminApi || pathname.startsWith("/jyotish-admin");

  if (!user) {
    if (isAdminApi) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    const login = new URL("/login", request.nextUrl.origin);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  if (isAdmin && user.role !== "admin") {
    if (isAdminApi) return NextResponse.json({ error: "Admins only" }, { status: 403 });
    return NextResponse.redirect(new URL("/learn", request.nextUrl.origin));
  }
});

export const config = { matcher: ["/jyotish-admin/:path*", "/api/admin/:path*", "/learn/:path*", "/account/:path*"] };
