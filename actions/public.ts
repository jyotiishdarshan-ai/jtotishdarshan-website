"use server";

import { done, fail, parseInput } from "@/lib/action";
import { getServices, getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { allowForm } from "@/lib/rate-limit";
import { createRazorpayOrder, fulfilOrder, onlinePaymentReady, razorpayKeyId, verifyCheckoutSignature } from "@/lib/razorpay";
import { getCurrentUser } from "@/lib/session";
import { bookingSchema, enquirySchema } from "@/lib/validations/forms";
import { Booking, Enquiry, Payment } from "@/models";
import type { ActionResult, Checkout } from "@/types";

const SLOW_DOWN = "You have sent several messages in a short time. Please wait ten minutes, or message us on WhatsApp.";
const SERVER_ERROR = "We could not send this just now. Please try again, or message us on WhatsApp.";

export async function sendEnquiry(input: unknown): Promise<ActionResult> {
  const parsed = parseInput(enquirySchema, input);
  if (!parsed.ok) return parsed;
  const { website, ...data } = parsed.data;
  if (website) return done(undefined); // a bot filled the hidden field: pretend it worked
  try {
    if (!(await allowForm("enquiry"))) return fail(SLOW_DOWN);
    await connectDB();
    await Enquiry.create(data);
    return done(undefined);
  } catch (error) {
    console.error("[enquiry]", error);
    return fail(SERVER_ERROR);
  }
}

export async function createBooking(input: unknown): Promise<ActionResult<{ checkout: Checkout | null }>> {
  const parsed = parseInput(bookingSchema, input);
  if (!parsed.ok) return parsed;
  const { website, service: serviceId, ...data } = parsed.data;
  if (website) return done({ checkout: null });
  try {
    if (!(await allowForm("booking"))) return fail(SLOW_DOWN);
    const [services, settings, user] = await Promise.all([getServices(), getSettings(), getCurrentUser()]);
    const service = services.find((s) => s._id === serviceId);
    if (!service) return fail("That service is no longer available.", { service: "Choose another service" });

    // The price always comes from the database, never from the browser.
    const booking = await Booking.create({
      ...data, service: service._id, serviceTitle: service.title, user: user?.id ?? null, amount: service.price, currency: service.currency,
    });

    if (!service.price || !onlinePaymentReady(settings.payments.mode)) return done({ checkout: null });
    const order = await createRazorpayOrder(Math.round(service.price * 100), service.currency, `booking_${booking._id}`).catch((e) => {
      console.error("[booking payment]", e);
      return null; // the request is saved; payment can be arranged later
    });
    if (!order) return done({ checkout: null });
    await Payment.create({ purpose: "booking", user: user?.id ?? null, booking: booking._id, amount: order.amount, currency: order.currency, orderId: order.id });
    return done({
      checkout: {
        keyId: razorpayKeyId(), orderId: order.id, amount: order.amount, currency: order.currency, name: settings.general.siteName,
        description: service.title, prefill: { name: data.name, email: data.email, contact: data.phone },
      },
    });
  } catch (error) {
    console.error("[booking]", error);
    return fail(SERVER_ERROR);
  }
}

/** Razorpay Checkout returns these three values to the browser. The signature proves they are genuine. */
export async function confirmPayment(input: { orderId: string; paymentId: string; signature: string }): Promise<ActionResult> {
  const [orderId, paymentId, signature] = [input?.orderId, input?.paymentId, input?.signature].map((v) => String(v ?? ""));
  if (!verifyCheckoutSignature(orderId, paymentId, signature))
    return fail("We could not verify this payment. If money was deducted, contact us with your payment ID.");
  try {
    return (await fulfilOrder(orderId, paymentId)) ? done(undefined) : fail("We could not find this order. Please contact us with your payment ID.");
  } catch (error) {
    console.error("[confirm payment]", error);
    return fail("Your payment went through, but confirming it is taking longer than usual. It will update shortly.");
  }
}
