import type { SiteSettings } from "@/lib/validations/settings";

/** UPI only moves rupees. A course in another currency keeps the WhatsApp page. */
export const upiReady = (payments: SiteSettings["payments"], currency: string) =>
  payments.mode === "upi" && currency === "INR" && Boolean(payments.upiQr || payments.upiId);

/**
 * The number the student typed, or "" when they sent only a screenshot.
 * Such a payment keeps the screenshot's id in `utr`, because that field must be unique. Only those ids contain a slash.
 */
export const typedUtr = (utr: string) => (utr.includes("/") ? "" : utr);
