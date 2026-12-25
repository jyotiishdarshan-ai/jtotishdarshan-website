import type { SiteSettings } from "@/lib/validations/settings";

/** UPI only moves rupees. A course in another currency keeps the WhatsApp page. */
export const upiReady = (payments: SiteSettings["payments"], currency: string) =>
  payments.mode === "upi" && currency === "INR" && Boolean(payments.upiQr || payments.upiId);
