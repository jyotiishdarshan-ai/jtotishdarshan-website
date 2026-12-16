import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import type { Role } from "@/types";

export type CurrentUser = { id: string; name: string; email: string; phone: string; role: Role };

/** Reads the session, then checks the account in the database, so a disabled user or changed role applies at once. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await io(); // Accounts are always read at request time, never while prefetching
  const session = await auth();
  if (!session?.user?.id) return null;
  await connectDB();
  const user = await User.findById(session.user.id).lean();
  if (!user || !user.active) return null;
  return { id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role };
});

/** For pages: sends visitors to the login page. */
export async function requireUser(next = "/learn") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
export async function requireAdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/jyotish-admin");
  if (user.role !== "admin") redirect("/learn");
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export class NotAllowedError extends Error {
  constructor() {
    super("You are not signed in as an admin.");
  }
}
export async function assertAdmin() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") throw new NotAllowedError();
  return user;
}
