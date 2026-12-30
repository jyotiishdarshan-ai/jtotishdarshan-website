"use server";

import { done, fail, parseInput } from "@/lib/action";
import { getServices, getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { canSendMail } from "@/lib/mailer";
import { allowCode, MAIL_OFF, redeemCode, sendCode, TOO_MANY_CODES, WRONG_CODE } from "@/lib/otp";
import { allowForm } from "@/lib/rate-limit";
import { createRazorpayOrder, fulfilOrder, onlinePaymentReady, verifyCheckoutSignature } from "@/lib/razorpay";
import { getCurrentUser } from "@/lib/session";
import { bookingSchema, bookingWithCodeSchema, enquirySchema } from "@/lib/validations/forms";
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

/** Booking, step 1: checks the details and emails a code. Nothing is saved yet. */
export async function sendBookingCode(input: unknown): Promise<ActionResult> {
  const parsed = parseInput(bookingSchema, input);
  if (!parsed.ok) return parsed;
  const { email, website } = parsed.data;
  if (website) return done(undefined);
  if (!canSendMail()) return fail(MAIL_OFF);
  try {
    if (!(await allowCode("booking", email))) return fail(TOO_MANY_CODES);
    await sendCode("booking", email);
    return done(undefined);
  } catch (error) {
    console.error("[booking code]", error);
    return fail("We could not send the code just now. Check your email address and try again.");
  }
}

/** Booking, step 2: the booking is saved only with the code from the email. */
export async function createBooking(input: unknown): Promise<ActionResult<{ checkout: Checkout | null }>> {
  const parsed = parseInput(bookingWithCodeSchema, input);
  if (!parsed.ok) return parsed;
  const { website, code, service: serviceId, ...data } = parsed.data;
  if (website) return done({ checkout: null });
  try {
    // Mistyped codes count too, so this is wider than for other forms. The codes themselves are limited as well.
    if (!(await allowForm("booking", 15))) return fail(SLOW_DOWN);
    const [services, settings, user] = await Promise.all([getServices(), getSettings(), getCurrentUser()]);
    const service = services.find((s) => s._id === serviceId);
    if (!service) return fail("That service is no longer available.", { service: "Choose another service" });
    if (!(await redeemCode("booking", data.email, code))) return fail(WRONG_CODE, { code: "Incorrect or expired" });

    // The price always comes from the database, never from the browser.
    const booking = await Booking.create({
      ...data, service: service._id, serviceTitle: service.title, user: user?.id ?? null, amount: service.price, currency: service.currency,
    });

    if (!service.price || !(await onlinePaymentReady(settings.payments.mode))) return done({ checkout: null });
    const order = await createRazorpayOrder(Math.round(service.price * 100), service.currency, `booking_${booking._id}`).catch((e) => {
      console.error("[booking payment]", e);
      return null; // the request is saved; payment can be arranged later
    });
    if (!order) return done({ checkout: null });
    await Payment.create({ purpose: "booking", user: user?.id ?? null, booking: booking._id, amount: order.amount, currency: order.currency, orderId: order.id });
    return done({
      checkout: {
        keyId: order.keyId, orderId: order.id, amount: order.amount, currency: order.currency, name: settings.general.siteName,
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
  if (!(await verifyCheckoutSignature(orderId, paymentId, signature)))
    return fail("We could not verify this payment. If money was deducted, contact us with your payment ID.");
  try {
    return (await fulfilOrder(orderId, paymentId)) ? done(undefined) : fail("We could not find this order. Please contact us with your payment ID.");
  } catch (error) {
    console.error("[confirm payment]", error);
    return fail("Your payment went through, but confirming it is taking longer than usual. It will update shortly.");
  }
}
