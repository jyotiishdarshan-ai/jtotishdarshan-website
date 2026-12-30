import type { Metadata } from "next";
import { Info, Settings } from "lucide-react";
import Link from "next/link";
import { BookOrderCard } from "@/components/admin/book-order-card";
import { whatsappTo } from "@/components/admin/lead-page";
import { LinkTabs } from "@/components/admin/link-tabs";
import { PageTitle } from "@/components/admin/page-title";
import { Pager } from "@/components/admin/pager";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { orderNumber } from "@/lib/book-order";
import { getBookSelling } from "@/lib/book-selling";
import { connectDB } from "@/lib/db";
import { formatDate, formatPrice, plural } from "@/lib/format";
import { PAGE_SIZE, pageNumber, searchRegex } from "@/lib/paging";
import { screenshotLinks } from "@/lib/payment-screenshot";
import { requireAdminPage } from "@/lib/session";
import { typedUtr } from "@/lib/upi";
import { BOOK_ORDER_STATUS, BookOrder } from "@/models";

export const metadata: Metadata = { title: "Book orders" };

const path = "/jyotish-admin/book-orders";
type Status = (typeof BOOK_ORDER_STATUS)[number];
const LABELS: Record<Status, string> = { pending: "To verify", paid: "To send", sent: "Sent", rejected: "Rejected", unpaid: "Not paid" };
const EMPTY: Record<Status, string> = {
  pending: "When a buyer pays by QR code or UPI, the order appears here first.", paid: "Orders with a confirmed payment wait here until you send the book.",
  sent: "Orders you mark as sent are listed here.", rejected: "Orders whose payment you could not find are listed here.", unpaid: "Buyers who opened Razorpay but did not pay are listed here.",
};

export default async function BookOrdersPage({ searchParams }: PageProps<"/jyotish-admin/book-orders">) {
  await requireAdminPage();
  const query = await searchParams;
  await connectDB();
  const counts = Object.fromEntries(await Promise.all(BOOK_ORDER_STATUS.map(async (s) => [s, await BookOrder.countDocuments({ status: s })]))) as Record<Status, number>;
  // Opens on the step that has work to do
  const status = BOOK_ORDER_STATUS.find((s) => s === query.status) ?? (!counts.pending && counts.paid ? "paid" : "pending");
  const page = pageNumber(query.page);
  const word = searchRegex(query.q);
  const q = word ? String(query.q).trim() : "";
  const byNumber = { $expr: { $regexMatch: { input: { $toString: "$_id" }, regex: `${word?.source}$`, options: "i" } } };
  const filter = { status, ...(word && { $or: [{ utr: { $regex: word, $not: /\// } }, ...["name", "phone", "email", "bookTitle", "pincode", "paymentId"].map((f) => ({ [f]: word })), byNumber] }) };
  const [{ mode }, rows, total] = await Promise.all([
    getBookSelling(),
    BookOrder.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    BookOrder.countDocuments(filter),
  ]);
  return (
    <>
      <PageTitle title="Book orders" intro="Check the payment, then send the book.">
        <Button asChild variant="outline"><Link href="/jyotish-admin/settings?tab=payments"><Settings /> Payment options</Link></Button>
      </PageTitle>
      {mode === "whatsapp" && <p className="mb-6 rounded-xl border border-gold bg-secondary p-4">Books are sold on WhatsApp now, so new orders arrive there and not here. <Link href="/jyotish-admin/settings?tab=payments" className="font-medium underline underline-offset-4">Choose QR code or Razorpay</Link></p>}
      <LinkTabs label="Filter by status" current={status} tabs={BOOK_ORDER_STATUS.map((s) => ({ key: s, label: `${LABELS[s]} (${counts[s]})`, href: `${path}?status=${s}` }))} />
      <form action={path} className="mb-5 flex max-w-md gap-2">
        <input type="hidden" name="status" value={status} />
        <Input type="search" name="q" key={q} defaultValue={q} aria-label="Search orders" placeholder="Order number, name, phone, book or UTR" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {status === "pending" && rows.length > 0 && <p className="mb-5 flex gap-2.5 rounded-lg bg-secondary px-4 py-3 text-sm"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>First find the payment in your bank or UPI app. A screenshot can be edited, so it is not proof on its own.</span></p>}
      {rows.length ? (
        <div className="grid gap-4">
          {rows.map((o) => {
            const id = String(o._id);
            return (
              <BookOrderCard key={id} order={{
                id, number: orderNumber(id), book: o.bookTitle, copies: plural(o.quantity, "copy", "copies"), name: o.name, phone: o.phone, email: o.email, whatsapp: whatsappTo(o.phone, o.name),
                address: `${o.address}\nPIN ${o.pincode}`, note: o.note, amount: formatPrice(o.amount, o.currency), method: o.method, utr: typedUtr(o.utr), paymentId: o.paymentId, screenshot: screenshotLinks(o.screenshot),
                status: o.status, reason: o.reason, when: formatDate(o.createdAt.toISOString(), true), sent: o.sentAt ? formatDate(o.sentAt.toISOString(), true) : "",
              }} />
            );
          })}
        </div>
      ) : <EmptyState title={q ? "Nothing matches" : "No orders here"} text={q ? "Try another name, phone number or order number." : EMPTY[status]} />}
      <Pager path={path} page={page} total={total} query={{ status, ...(q && { q }) }} />
    </>
  );
}
