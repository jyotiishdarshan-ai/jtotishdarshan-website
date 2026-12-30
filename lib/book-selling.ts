import "server-only";
import type { BookSelling } from "@/lib/book-order";
import { getSettings } from "@/lib/data";
import { onlinePaymentReady } from "@/lib/razorpay";

export async function getBookSelling(): Promise<BookSelling> {
  const { payments, contact } = await getSettings();
  const ready = payments.bookMode === "upi" ? Boolean(payments.upiQr || payments.upiId) : await onlinePaymentReady(payments.bookMode);
  return { whatsappNumber: contact.whatsappNumber, mode: ready ? payments.bookMode : "whatsapp" };
}
