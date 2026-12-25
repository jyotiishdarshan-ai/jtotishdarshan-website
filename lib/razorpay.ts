import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { connectDB } from "@/lib/db";
import type { SiteSettings } from "@/lib/validations/settings";
import { Booking, Enrollment, Payment } from "@/models";

const keyId = () => process.env.RAZORPAY_KEY_ID ?? "";
const keySecret = () => process.env.RAZORPAY_KEY_SECRET ?? "";

export const isRazorpayConfigured = () => Boolean(keyId() && keySecret());
export const razorpayKeyId = keyId;

/** Online payment needs both: switched on in the admin, and keys present on the server. */
export const onlinePaymentReady = (mode: SiteSettings["payments"]["mode"]) => mode === "razorpay" && isRazorpayConfigured();

export async function createRazorpayOrder(amount: number, currency: string, receipt: string) {
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${keyId()}:${keySecret()}`).toString("base64")}`,
    },
    body: JSON.stringify({ amount, currency, receipt }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Razorpay order failed: ${response.status} ${await response.text()}`);
  return (await response.json()) as { id: string; amount: number; currency: string };
}

function matches(payload: string, secret: string, signature: string) {
  if (!secret) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
export const verifyCheckoutSignature = (orderId: string, paymentId: string, signature: string) =>
  matches(`${orderId}|${paymentId}`, keySecret(), signature);
export const verifyWebhookSignature = (body: string, signature: string) =>
  matches(body, process.env.RAZORPAY_WEBHOOK_SECRET ?? "", signature);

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
    await Enrollment.updateOne(
      { user: payment.user, course: payment.course },
      { $set: { status: "active", source: "razorpay", payment: payment._id } },
      { upsert: true },
    );
  else await Booking.updateOne({ _id: payment.booking }, { $set: { paymentStatus: "paid" } });
  // Last, so a failure above is retried by the next call.
  await Payment.updateOne({ orderId }, { $set: { status: "paid", paymentId } });
  return payment;
}
