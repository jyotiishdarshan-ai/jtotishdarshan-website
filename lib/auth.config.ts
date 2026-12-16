import type { NextAuthConfig } from "next-auth";

/** Settings shared with proxy.ts. Must not import the database. */
export const authConfig = {
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = (token.uid as string) ?? "";
      session.user.role = (token.role as "admin" | "student") ?? "student";
      return session;
    },
  },
} satisfies NextAuthConfig;
