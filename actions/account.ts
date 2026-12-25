"use server";

import { compare, hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { done, fail, parseInput } from "@/lib/action";
import { signIn, signOut } from "@/lib/auth";
import { canSendMail } from "@/lib/mailer";
import { redeemCode, sendCode, type CodePurpose } from "@/lib/otp";
import { samePhone } from "@/lib/phone";
import { allowForm, allowRequest, clearRequests } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/session";
import {
  changePasswordSchema, forgotPasswordSchema, loginSchema, profileSchema, registerSchema, registerWithCodeSchema, resetWithCodeSchema,
} from "@/lib/validations/forms";
import { User } from "@/models";
import type { ActionResult, Role } from "@/types";

async function passwordLogin(role: Role, home: string, input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = parseInput(loginSchema, input);
  if (!parsed.ok) return parsed;
  try {
    await signIn(role, { ...parsed.data, redirect: false });
    return done({ home });
  } catch (error) {
    if (error instanceof AuthError) {
      if ((error as { code?: string }).code === "too_many") return fail("Too many attempts. Please wait 15 minutes and try again.");
      if (error.type === "CredentialsSignin") return fail("Email or password is incorrect.");
    }
    console.error("[login]", error);
    return fail("We could not sign you in just now. Please try again.");
  }
}

/** Students only. An admin account gets the same answer as a wrong password. */
export async function login(input: unknown) {
  return passwordLogin("student", "/learn", input);
}

/** Admins only. Used by /jyotish-super-admin. */
export async function adminLogin(input: unknown) {
  return passwordLogin("admin", "/jyotish-admin", input);
}

const EMAIL_TAKEN = "An account with this email already exists. Log in instead.";
const PHONE_TAKEN = "An account with this mobile number already exists. Log in instead, or use another number.";
const MAIL_OFF = "We cannot send emails right now. Please message us on the contact page.";
const TOO_MANY_CODES = "Too many codes requested. Please try again in an hour.";
const WRONG_CODE = "This code is incorrect or has expired. Check it, or ask for a new one.";

async function allowCode(purpose: CodePurpose, email: string) {
  return (await allowForm(`code-${purpose}`, 15, 3600)) && (await allowRequest(`code-${purpose}-email`, email, 5, 3600));
}

/** Sign-up, step 1: checks the details and emails a code. Nothing is saved to the account list yet. */
export async function sendSignupCode(input: unknown): Promise<ActionResult> {
  const parsed = parseInput(registerSchema, input);
  if (!parsed.ok) return parsed;
  const { email, phone, website } = parsed.data;
  if (website) return fail("We could not create this account.");
  if (!canSendMail()) return fail(MAIL_OFF);
  try {
    if (!(await allowCode("signup", email))) return fail(TOO_MANY_CODES);
    if (await User.exists({ email })) return fail(EMAIL_TAKEN, { email: "Already registered" });
    if (await User.exists({ phone: samePhone(phone) })) return fail(PHONE_TAKEN, { phone: "Already registered" });
    await sendCode("signup", email);
    return done(undefined, "Code sent");
  } catch (error) {
    console.error("[signup code]", error);
    return fail("We could not send the code just now. Check your email address and try again.");
  }
}

/** Sign-up, step 2: the account is created only with the code from the email. */
export async function register(input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = parseInput(registerWithCodeSchema, input);
  if (!parsed.ok) return parsed;
  const { password, website, code, ...profile } = parsed.data;
  if (website) return fail("We could not create this account.");
  try {
    if (!(await allowForm("register", 30, 3600))) return fail("Too many attempts from this network. Please try again in an hour.");
    if (await User.exists({ email: profile.email })) return fail(EMAIL_TAKEN);
    if (await User.exists({ phone: samePhone(profile.phone) })) return fail(PHONE_TAKEN);
    if (!(await redeemCode("signup", profile.email, code))) return fail(WRONG_CODE, { code: "Incorrect or expired" });
    await User.create({ ...profile, passwordHash: await hash(password, 12), role: "student" });
    await signIn("student", { email: profile.email, password, redirect: false });
    return done({ home: "/learn" });
  } catch (error) {
    console.error("[register]", error);
    return fail("We could not create your account just now. Please try again.");
  }
}

/** Forgot password, step 1. The answer is the same whether or not a student account exists for this email. */
export async function sendResetCode(input: unknown): Promise<ActionResult> {
  const parsed = parseInput(forgotPasswordSchema, input);
  if (!parsed.ok) return parsed;
  const { email } = parsed.data;
  if (!canSendMail()) return fail(MAIL_OFF);
  try {
    if (!(await allowCode("reset", email))) return fail(TOO_MANY_CODES);
  } catch (error) {
    console.error("[reset code]", error);
    return fail("We could not send the code just now. Please try again.");
  }
  // Runs after the response, so its timing gives nothing away either.
  after(async () => {
    try {
      if (await User.exists({ email, role: "student", active: true })) await sendCode("reset", email);
    } catch (error) {
      console.error("[reset code]", error);
    }
  });
  return done(undefined, "Code sent");
}

/** Forgot password, step 2: sets the new password and signs the student in. */
export async function resetPassword(input: unknown): Promise<ActionResult<{ home: string }>> {
  const parsed = parseInput(resetWithCodeSchema, input);
  if (!parsed.ok) return parsed;
  const { email, code, password } = parsed.data;
  try {
    if (!(await allowForm("reset-password", 30, 3600))) return fail("Too many attempts from this network. Please try again in an hour.");
    if (!(await redeemCode("reset", email, code))) return fail(WRONG_CODE, { code: "Incorrect or expired" });
    const result = await User.updateOne({ email, role: "student", active: true }, { $set: { passwordHash: await hash(password, 12) } });
    if (!result.matchedCount) return fail(WRONG_CODE);
  } catch (error) {
    console.error("[reset password]", error);
    return fail("We could not change your password just now. Please try again.");
  }
  try {
    await clearRequests("login-account-student", email, 900); // earlier wrong passwords no longer count
    await signIn("student", { email, password, redirect: false });
    return done({ home: "/learn" });
  } catch (error) {
    console.error("[reset password sign-in]", error);
    return done({ home: "/login" });
  }
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function adminLogout() {
  await signOut({ redirectTo: "/jyotish-super-admin" });
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");
  const parsed = parseInput(profileSchema, input);
  if (!parsed.ok) return parsed;
  await User.updateOne({ _id: user.id }, { $set: parsed.data });
  revalidatePath(user.role === "admin" ? "/jyotish-admin/account" : "/account");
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
