import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { letter, sendMail } from "@/lib/mailer";
import { allowForm, allowRequest } from "@/lib/rate-limit";
import { EmailCode } from "@/models";

export type CodePurpose = "signup" | "reset" | "booking";

export const MAIL_OFF = "We cannot send emails right now. Please message us on the contact page.";
export const TOO_MANY_CODES = "Too many codes requested. Please try again in an hour.";
export const WRONG_CODE = "This code is incorrect or has expired. Check it, or ask for a new one.";

const MINUTES = 10;
const MAX_TRIES = 5;
const TEXT: Record<CodePurpose, { subject: string; intro: string }> = {
  signup: { subject: "sign-up code", intro: "You are creating an account on our website. Enter this code to finish:" },
  reset: { subject: "password reset code", intro: "You asked to set a new password for your account. Enter this code on our website:" },
  booking: { subject: "booking code", intro: "You are booking a consultation on our website. Enter this code to confirm your email address:" },
};

// Keyed with the server secret: a plain hash of six digits could be reversed by trying them all.
const sign = (value: string) => {
  const secret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set.");
  return createHmac("sha256", secret).update(value).digest("hex");
};
const codeHash = (purpose: CodePurpose, email: string, code: string) => sign(`otp:${purpose}:${email}:${code}`);

/** Limits the codes one network can ask for, and the emails one address can get. */
export async function allowCode(purpose: CodePurpose, email: string) {
  return (await allowForm(`code-${purpose}`, 15, 3600)) && (await allowRequest(`code-${purpose}-email`, email, 5, 3600));
}

/** Emails a new six-digit code. It replaces any earlier code for the same purpose. */
export async function sendCode(purpose: CodePurpose, email: string) {
  await connectDB();
  const { general, contact } = await getSettings();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await EmailCode.updateOne(
    { purpose, email },
    { $set: { codeHash: codeHash(purpose, email, code), tries: 0, expiresAt: new Date(Date.now() + MINUTES * 60_000) } },
    { upsert: true },
  );
  const { subject, intro } = TEXT[purpose];
  const outro = `The code works for ${MINUTES} minutes. If this was not you, no action is needed.`;
  const signature = [general.siteName, contact.phone, contact.email].filter(Boolean);
  await sendMail({
    to: email,
    fromName: general.siteName,
    subject: `Your ${general.siteName} ${subject}: ${code}`,
    ...letter(general.siteName, [intro, { big: code }, outro], signature),
  });
}

/** True once for the right code. Each try is counted before comparing, so parallel guesses cannot get past the limit. */
export async function redeemCode(purpose: CodePurpose, email: string, code: string) {
  await connectDB();
  const entry = await EmailCode.findOneAndUpdate({ purpose, email, tries: { $lt: MAX_TRIES }, expiresAt: { $gt: new Date() } }, { $inc: { tries: 1 } }).lean();
  if (!entry) return false;
  if (!timingSafeEqual(Buffer.from(entry.codeHash), Buffer.from(codeHash(purpose, email, code)))) return false;
  const { deletedCount } = await EmailCode.deleteOne({ purpose, email, codeHash: entry.codeHash });
  return deletedCount === 1;
}
