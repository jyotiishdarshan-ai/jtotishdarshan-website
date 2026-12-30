import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { connectDB, isDbConfigured } from "@/lib/db";
import { Secret } from "@/models";

export type RazorpayKeys = { keyId: string; keySecret: string; webhookSecret: string };
/** What the admin panel may show. The secrets themselves never leave the server. */
export type RazorpayStatus = { source: "admin" | "server" | null; keyId: string; test: boolean; webhook: boolean };

/** The keys are locked with NEXTAUTH_SECRET, so a copy of the database alone does not reveal them. */
function lockKey() {
  const secret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set.");
  return createHash("sha256").update(`razorpay-keys:${secret}`).digest();
}
function lock(text: string) {
  if (!text) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", lockKey(), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}
function unlock(locked: string) {
  if (!locked) return "";
  const [iv, tag, data] = locked.split(".").map((part) => Buffer.from(part, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", lockKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

async function savedKeys(): Promise<RazorpayKeys | null> {
  if (!isDbConfigured()) return null;
  await connectDB();
  const saved = await Secret.findOne({ key: "razorpay" }).lean();
  if (!saved) return null;
  try {
    return { keyId: saved.keyId, keySecret: unlock(saved.keySecret), webhookSecret: unlock(saved.webhookSecret) };
  } catch {
    console.error("[razorpay keys] The saved keys cannot be read, probably because NEXTAUTH_SECRET changed. Enter them again in Settings, Payments.");
    return null;
  }
}

function serverKeys(): RazorpayKeys | null {
  const { RAZORPAY_KEY_ID: keyId, RAZORPAY_KEY_SECRET: keySecret, RAZORPAY_WEBHOOK_SECRET: webhookSecret } = process.env;
  return keyId && keySecret ? { keyId, keySecret, webhookSecret: webhookSecret ?? "" } : null;
}

/** Keys entered in the admin panel win over the environment variables. */
export const getRazorpayKeys = async () => (await savedKeys()) ?? serverKeys();

export async function getRazorpayStatus(): Promise<RazorpayStatus> {
  const saved = await savedKeys();
  const keys = saved ?? serverKeys();
  return { source: saved ? "admin" : keys ? "server" : null, keyId: keys?.keyId ?? "", test: Boolean(keys?.keyId.startsWith("rzp_test_")), webhook: Boolean(keys?.webhookSecret) };
}

/** Cached, because public pages ask. Only the yes or no is kept, never a key. */
export async function isRazorpayConfigured(): Promise<boolean> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return (await getRazorpayKeys()) !== null;
}

/** An empty webhook secret keeps the present one, as long as the account stays the same. */
export async function storeRazorpayKeys({ keyId, keySecret, webhookSecret }: RazorpayKeys) {
  const old = webhookSecret ? null : await savedKeys();
  const webhook = webhookSecret || (old?.keyId === keyId ? old.webhookSecret : "");
  await connectDB();
  await Secret.updateOne({ key: "razorpay" }, { $set: { keyId, keySecret: lock(keySecret), webhookSecret: lock(webhook) } }, { upsert: true });
}

export async function deleteRazorpayKeys() {
  await connectDB();
  await Secret.deleteOne({ key: "razorpay" });
}
