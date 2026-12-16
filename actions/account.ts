"use server";

import { compare, hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { done, fail, parseInput } from "@/lib/action";
import { signIn, signOut } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { allowForm, allowRequest } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/session";
import { changePasswordSchema, loginSchema, profileSchema, registerSchema } from "@/lib/validations/forms";
import { User } from "@/models";
import type { ActionResult } from "@/types";

/** Signs in, and returns where this role should land. */
export async function login(input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = parseInput(loginSchema, input);
  if (!parsed.ok) return parsed;
  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
    const user = await User.findOne({ email: parsed.data.email }).select("role").lean();
    return done({ home: user?.role === "admin" ? "/jyotish-admin" : "/learn" });
  } catch (error) {
    if (error instanceof AuthError) {
      if ((error as { code?: string }).code === "too_many") return fail("Too many attempts. Please wait 15 minutes and try again.");
      if (error.type === "CredentialsSignin") return fail("Email or password is incorrect.");
    }
    console.error("[login]", error);
    return fail("We could not sign you in just now. Please try again.");
  }
}

export async function register(input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = parseInput(registerSchema, input);
  if (!parsed.ok) return parsed;
  const { password, website, ...profile } = parsed.data;
  if (website) return fail("We could not create this account.");
  try {
    if (!(await allowForm("register", 5, 3600))) return fail("Too many accounts created from this network. Please try again in an hour.");
    await connectDB();
    if (await User.exists({ email: profile.email })) return fail("An account with this email already exists. Log in instead.", { email: "Already registered" });
    await User.create({ ...profile, passwordHash: await hash(password, 12), role: "student" });
    await signIn("credentials", { email: profile.email, password, redirect: false });
    return done({ home: "/learn" });
  } catch (error) {
    console.error("[register]", error);
    return fail("We could not create your account just now. Please try again.");
  }
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");
  const parsed = parseInput(profileSchema, input);
  if (!parsed.ok) return parsed;
  await User.updateOne({ _id: user.id }, { $set: parsed.data });
  revalidatePath("/account");
  return done(undefined, "Profile saved");
}

export async function changePassword(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");
  const parsed = parseInput(changePasswordSchema, input);
  if (!parsed.ok) return parsed;
  if (!(await allowRequest("change-password", user.id, 8, 900))) return fail("Too many attempts. Please wait 15 minutes.");
  const account = await User.findById(user.id).select("+passwordHash").lean();
  if (!account || !(await compare(parsed.data.current, account.passwordHash)))
    return fail("Your current password is incorrect.", { current: "Incorrect password" });
  await User.updateOne({ _id: user.id }, { $set: { passwordHash: await hash(parsed.data.password, 12) } });
  return done(undefined, "Password changed");
}
