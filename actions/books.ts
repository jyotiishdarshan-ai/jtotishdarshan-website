"use server";

import { randomUUID } from "node:crypto";
import { done, fail, parseInput } from "@/lib/action";
import { orderNumber, orderWay } from "@/lib/book-order";
import { getBookSelling } from "@/lib/book-selling";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { readScreenshot, signScreenshot } from "@/lib/payment-screenshot";
import { allowForm } from "@/lib/rate-limit";
import { createRazorpayOrder } from "@/lib/razorpay";
import { objectIdSchema } from "@/lib/validations/common";
import { bookOrderSchema } from "@/lib/validations/forms";
import { Book, BookOrder, Payment, PaymentProof } from "@/models";
import type { ActionResult, Checkout } from "@/types";

/** Buyers have no account, so every upload gets a private folder of its own. The id that comes back names it. */
const FOLDER = /^jyotish-darshan-payments\/(book-[0-9a-f-]{36})\//;

export async function startBookScreenshot(): Promise<ActionResult<{ url: string; fields: Record<string, string> }>> {
  if (!isCloudinaryConfigured()) return fail("Screenshots cannot be uploaded right now. Please message us.");
  try {
    if (!(await allowForm("book-screenshot", 10, 3600))) return fail("Too many uploads. Please wait an hour, or message us.");
    return done(signScreenshot(`book-${randomUUID()}`));
  } catch (error) {
    console.error("[book screenshot]", error);
    return fail("We could not upload the screenshot just now. Please try again.");
  }
}

/** Saves an order. With QR or UPI the admin then checks the payment; with Razorpay the buyer gets a checkout to pay in. */
export async function orderBook(bookId: string, input: unknown): Promise<ActionResult<{ number: string; checkout: Checkout | null }>> {
  if (!objectIdSchema.safeParse(bookId).success) return fail("This book was not found.");
  const parsed = parseInput(bookOrderSchema, input);
  if (!parsed.ok) return parsed;
  const { website, utr, screenshot, expected, ...buyer } = parsed.data;
  if (website) return done({ number: "", checkout: null }); // a bot filled the hidden field: pretend it worked
  try {
    if (!(await allowForm("book-order", 10))) return fail("Too many attempts. Please wait ten minutes, or message us.");
    await connectDB();
    const [book, selling, settings] = await Promise.all([Book.findOne({ _id: bookId, visible: true }).lean(), getBookSelling(), getSettings()]);
    if (!book) return fail("This book is no longer available.");
    const way = orderWay(book, selling);
    if ((way !== "upi" && way !== "razorpay") || !book.price) return fail("This book cannot be ordered here right now. If you have already paid, please message us.");
    // The price always comes from the database. `expected` only tells whether the buyer saw the same one.
    const amount = Math.round(book.price * buyer.quantity * 100) / 100;
    if (Math.abs(amount - expected) > 0.001) return fail("The price has changed. Refresh the page to see it. If you have already paid, please message us.");
    const order = { ...buyer, book: book._id, bookTitle: book.title, amount, currency: book.currency };

    if (way === "razorpay") {
      const online = await createRazorpayOrder(Math.round(amount * 100), book.currency, `book_${Date.now()}`);
      const saved = await BookOrder.create({ ...order, method: "razorpay", status: "unpaid" });
      await Payment.create({ purpose: "book", bookOrder: saved._id, amount: online.amount, currency: online.currency, orderId: online.id });
      return done({
        number: orderNumber(String(saved._id)),
        checkout: {
          keyId: online.keyId, orderId: online.id, amount: online.amount, currency: online.currency, name: settings.general.siteName,
          description: book.title, prefill: { name: buyer.name, email: buyer.email, contact: buyer.phone },
        },
      });
    }

    const folder = screenshot.match(FOLDER)?.[1];
    const picture = folder ? await readScreenshot(folder, screenshot).catch(() => null) : null;
    if (screenshot && !picture) return fail("We could not use this screenshot. Please choose it again.");
    // Without Cloudinary there is no way to send a picture, so the number is needed instead.
    if (!picture && isCloudinaryConfigured()) return fail("Add a screenshot of your payment.");
    const reference = utr || picture?.publicId;
    if (!reference) return fail("Enter the UTR of your payment.", { utr: "Enter the UTR or transaction ID" });
    if (utr && (await PaymentProof.exists({ utr, status: { $in: ["pending", "approved"] } }))) return fail("This payment was already used.", { utr: "This number was already sent. Check it, or message us." });
    const saved = await BookOrder.create({ ...order, method: "upi", status: "pending", utr: reference, screenshot: picture });
    return done({ number: orderNumber(String(saved._id)), checkout: null });
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      return utr ? fail("This payment was already used.", { utr: "This number was already sent. Check it, or message us." }) : fail("This screenshot was already sent. We are checking your order.");
    console.error("[book order]", error);
    return fail("We could not save your order just now. Please try again, or message us.");
  }
}
