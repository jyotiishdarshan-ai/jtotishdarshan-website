import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { connectDB } from "@/lib/db";
import { RateLimit } from "@/models";

/** First hop set by the hosting proxy (Vercel sets x-forwarded-for itself, so it cannot be spoofed there). */
export function ipFrom(h: Headers) {
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/**
 * Fixed-window limiter kept in MongoDB, so it also holds across serverless instances.
 * Returns false once `limit` is passed within `windowSeconds`. Keys are hashed: no raw IPs are stored.
 */
export async function allowRequest(name: string, id: string, limit: number, windowSeconds: number) {
  await connectDB();
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const key = createHash("sha256").update(`${name}:${id}:${window}`).digest("hex");
  const update = () =>
    RateLimit.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowSeconds * 1000) } },
      { upsert: true, returnDocument: "after" },
    ).lean();
  const entry = await update().catch((e: { code?: number }) => {
    if (e.code === 11000) return update(); // two first requests raced on the insert
    throw e;
  });
  return (entry?.count ?? 1) <= limit;
}

export async function allowForm(name: string, limit = 5, windowSeconds = 600) {
  return allowRequest(name, ipFrom(await headers()), limit, windowSeconds);
}
