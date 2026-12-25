import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { EmailCode } from "@/models";

export type CodePurpose = "signup" | "reset";

const MINUTES = 10;
const MAX_TRIES = 5;
const TEXT: Record<CodePurpose, { subject: string; intro: string }> = {
  signup: { subject: "sign-up code", intro: "You are creating an account on our website. Enter this code to finish:" },
  reset: { subject: "password reset code", intro: "You asked to set a new password for your account. Enter this code on our website:" },
};

// Keyed with the server secret: a plain hash of six digits could be reversed by trying them all.
const sign = (value: string) => {
  const secret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set.");
  return createHmac("sha256", secret).update(value).digest("hex");
};
const codeHash = (purpose: CodePurpose, email: string, code: string) => sign(`otp:${purpose}:${email}:${code}`);

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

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
  // Plain wording, a full HTML page and the same content as text: spam filters distrust bare or mismatched emails.
  await sendMail({
    to: email,
    fromName: general.siteName,
    subject: `Your ${general.siteName} ${subject}: ${code}`,
    text: `Namaste,\n\n${intro}\n\n${code}\n\n${outro}\n\n${signature.join("\n")}\n`,
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(general.siteName)}</title></head><body style="margin:0;background:#ffffff"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;max-width:480px;margin:0 auto;padding:24px;color:#222222"><p>Namaste,</p><p>${intro}</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:20px 0">${code}</p><p>${outro}</p><p style="color:#555555;font-size:14px">${signature.map(escapeHtml).join("<br>")}</p></div></body></html>`,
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
