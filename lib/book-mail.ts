import "server-only";
import { orderNumber } from "@/lib/book-order";
import { getSettings } from "@/lib/data";
import { formatPrice, plural } from "@/lib/format";
import { letter, sendMail } from "@/lib/mailer";
import type { BookOrderDoc } from "@/models";

/** Tells the buyer how the order is doing, if they gave an email. A mail problem is only logged: the change itself is already saved. */
export async function mailBookOrder(order: Pick<BookOrderDoc, "_id" | "email" | "bookTitle" | "quantity" | "amount" | "currency">, step: "paid" | "sent" | "rejected", reason = "") {
  if (!order.email) return;
  try {
    const { general, contact } = await getSettings();
    const what = `${order.bookTitle} (${plural(order.quantity, "copy", "copies")})`;
    const lines = {
      paid: [`Your payment of ${formatPrice(order.amount, order.currency)} for ${what} is confirmed. We will send it to you soon.`],
      sent: [`${what} is on its way to you.`],
      rejected: [`We could not confirm your payment for ${what}.`, `Reason: ${reason}`, "If you have already paid, do not pay again. Reply to us with the correct details."],
    }[step];
    const subject = { paid: "Payment confirmed", sent: "Your book is on its way", rejected: "About your payment" }[step];
    await sendMail({
      to: order.email, fromName: general.siteName, subject: `${subject}: ${order.bookTitle}`,
      ...letter(general.siteName, [...lines, `Order number: ${orderNumber(String(order._id))}`], [general.siteName, contact.phone, contact.email].filter(Boolean)),
    });
  } catch (error) {
    console.error("[book order mail]", error);
  }
}
