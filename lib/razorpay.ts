import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { mailBookOrder } from "@/lib/book-mail";
import { connectDB } from "@/lib/db";
import { openCourse } from "@/lib/enrollment";
import { getRazorpayKeys, isRazorpayConfigured } from "@/lib/razorpay-keys";
import type { SiteSettings } from "@/lib/validations/settings";
import { BookOrder, Booking, Payment } from "@/models";

/** Online payment needs both: switched on in the admin, and keys. */
export const onlinePaymentReady = async (mode: SiteSettings["payments"]["mode"]) => mode === "razorpay" && (await isRazorpayConfigured());

const basicAuth = (keyId: string, keySecret: string) => `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;

/** Asks Razorpay for one order, which only works with a matching key and secret. Nothing is created. */
export async function testRazorpayKeys(keyId: string, keySecret: string): Promise<"ok" | "refused" | "unreachable"> {
  try {
    const response = await fetch("https://api.razorpay.com/v1/orders?count=1", { headers: { Authorization: basicAuth(keyId, keySecret) }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    return response.ok ? "ok" : response.status === 401 ? "refused" : "unreachable";
  } catch {
    return "unreachable";
  }
}

export async function createRazorpayOrder(amount: number, currency: string, receipt: string) {
  const keys = await getRazorpayKeys();
  if (!keys) throw new Error("The Razorpay keys are missing.");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: basicAuth(keys.keyId, keys.keySecret),
    },
    body: JSON.stringify({ amount, currency, receipt }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Razorpay order failed: ${response.status} ${await response.text()}`);
  const order = (await response.json()) as { id: string; amount: number; currency: string };
  return { ...order, keyId: keys.keyId };
}

function matches(payload: string, secret: string, signature: string) {
  if (!secret) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
export const verifyCheckoutSignature = async (orderId: string, paymentId: string, signature: string) =>
  matches(`${orderId}|${paymentId}`, (await getRazorpayKeys())?.keySecret ?? "", signature);
export const verifyWebhookSignature = async (body: string, signature: string) =>
  matches(body, (await getRazorpayKeys())?.webhookSecret ?? "", signature);

/**
 * Marks an order paid and gives what was bought. Called by both the browser callback and the
 * webhook. Only the first call that completes changes anything, so a late webhook cannot undo
 * an unenrollment made in the admin.
 */
export async function fulfilOrder(orderId: string, paymentId: string) {
  await connectDB();
  const payment = await Payment.findOne({ orderId }).lean();
  if (!payment || payment.status === "paid") return payment;
  if (payment.purpose === "course")
    await openCourse({ user: payment.user, course: payment.course, source: "razorpay", payment: payment._id, toMonth: payment.toMonth ?? null });
  else if (payment.purpose === "book") {
    const order = await BookOrder.findOneAndUpdate({ _id: payment.bookOrder, status: "unpaid" }, { $set: { status: "paid", paymentId } }).lean();
    if (order) after(() => mailBookOrder(order, "paid"));
  } else await Booking.updateOne({ _id: payment.booking }, { $set: { paymentStatus: "paid" } });
  // Last, so a failure above is retried by the next call.
  await Payment.updateOne({ orderId }, { $set: { status: "paid", paymentId } });
  return payment;
}
