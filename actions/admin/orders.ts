"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { adminAction, done, fail, parseInput } from "@/lib/action";
import { mailBookOrder } from "@/lib/book-mail";
import { connectDB } from "@/lib/db";
import { objectIdSchema } from "@/lib/validations/common";
import { rejectSchema } from "@/lib/validations/forms";
import { BookOrder, type BookOrderDoc } from "@/models";

const refresh = () => revalidatePath("/jyotish-admin", "layout");
const STALE = "This order was already changed. Refresh the page.";

/** Moves an order only from the expected step, so two clicks can never both go through. */
async function moveOrder(id: string, from: BookOrderDoc["status"], set: Partial<BookOrderDoc>) {
  await connectDB();
  const order = await BookOrder.findOneAndUpdate({ _id: objectIdSchema.parse(id), status: from }, { $set: set }, { returnDocument: "after" }).lean();
  if (order) refresh();
  return order;
}

export async function approveBookOrder(id: string) {
  return adminAction(async () => {
    const order = await moveOrder(id, "pending", { status: "paid", reviewedAt: new Date() });
    if (!order) return fail(STALE);
    after(() => mailBookOrder(order, "paid"));
    return done(undefined, "Payment approved. The order is under To send.");
  });
}

export async function rejectBookOrder(id: string, input: unknown) {
  return adminAction(async () => {
    const parsed = parseInput(rejectSchema, input);
    if (!parsed.ok) return parsed;
    const { reason } = parsed.data;
    const order = await moveOrder(id, "pending", { status: "rejected", reason, reviewedAt: new Date() });
    if (!order) return fail(STALE);
    after(() => mailBookOrder(order, "rejected", reason));
    return done(undefined, order.email ? "Rejected. The buyer gets your reason by email." : "Rejected. This buyer gave no email, so tell them by phone or WhatsApp.");
  });
}

export async function markBookSent(id: string) {
  return adminAction(async () => {
    const order = await moveOrder(id, "paid", { status: "sent", sentAt: new Date() });
    if (!order) return fail(STALE);
    after(() => mailBookOrder(order, "sent"));
    return done(undefined, "Marked as sent");
  });
}

/** For a click by mistake. */
export async function undoBookSent(id: string) {
  return adminAction(async () => ((await moveOrder(id, "sent", { status: "paid", sentAt: null })) ? done(undefined, "Moved back to To send") : fail(STALE)));
}
