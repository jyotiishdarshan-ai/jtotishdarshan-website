import type { Metadata } from "next";
import { Info, QrCode } from "lucide-react";
import Link from "next/link";
import { LinkTabs } from "@/components/admin/link-tabs";
import { whatsappTo } from "@/components/admin/lead-page";
import { PageTitle } from "@/components/admin/page-title";
import { Pager } from "@/components/admin/pager";
import { PaymentCard } from "@/components/admin/payment-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/format";
import { screenshotLinks } from "@/lib/payment-screenshot";
import { monthsLabel } from "@/lib/month-plan";
import { PAGE_SIZE, pageNumber, searchRegex } from "@/lib/paging";
import { requireAdminPage } from "@/lib/session";
import { typedUtr } from "@/lib/upi";
import { PaymentProof, PROOF_STATUS } from "@/models";

export const metadata: Metadata = { title: "Payments" };

const path = "/jyotish-admin/payments";
const LABELS = { pending: "To verify", approved: "Approved", rejected: "Rejected" };

export default async function PaymentsPage({ searchParams }: PageProps<"/jyotish-admin/payments">) {
  await requireAdminPage();
  const query = await searchParams;
  const status = PROOF_STATUS.find((s) => s === query.status) ?? "pending";
  const page = pageNumber(query.page);
  const word = searchRegex(query.q);
  const q = word ? String(query.q).trim() : "";
  const filter = { status, ...(word && { $or: [{ utr: { $regex: word, $not: /\// } }, ...["name", "phone", "email", "courseTitle"].map((f) => ({ [f]: word }))] }) };
  await connectDB();
  const [{ payments }, rows, total, ...counts] = await Promise.all([
    getSettings(),
    PaymentProof.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    PaymentProof.countDocuments(filter),
    ...PROOF_STATUS.map((s) => PaymentProof.countDocuments({ status: s })),
  ]);
  return (
    <>
      <PageTitle title="Payments" intro="Payments that students say they made by QR code or UPI.">
        <Button asChild variant="outline"><Link href="/jyotish-admin/settings?tab=payments"><QrCode /> QR code and UPI</Link></Button>
      </PageTitle>
      {payments.mode !== "upi" && <p className="mb-6 rounded-xl border border-gold bg-secondary p-4">QR and UPI payment is off, so students cannot send new payments here. <Link href="/jyotish-admin/settings?tab=payments" className="text-primary underline underline-offset-4">Turn it on in Settings</Link></p>}
      <LinkTabs label="Filter by status" current={status} tabs={PROOF_STATUS.map((s, i) => ({ key: s, label: `${LABELS[s]} (${counts[i]})`, href: `${path}?status=${s}` }))} />
      <form action={path} className="mb-5 flex max-w-md gap-2">
        <input type="hidden" name="status" value={status} />
        <Input type="search" name="q" key={q} defaultValue={q} aria-label="Search payments" placeholder="UTR, name, phone, email or course" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {status === "pending" && rows.length > 0 && <p className="mb-5 flex gap-2.5 rounded-lg bg-secondary px-4 py-3 text-sm"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>Before you approve, find the payment in your bank or UPI app. A screenshot can be edited, so it is not proof on its own.</span></p>}
      {rows.length ? (
        <div className="grid gap-4">
          {rows.map((p) => (
            <PaymentCard key={String(p._id)} payment={{
              id: String(p._id), student: String(p.user), name: p.name, email: p.email, phone: p.phone, whatsapp: whatsappTo(p.phone, p.name),
              course: p.courseTitle, months: monthsLabel(p.fromMonth, p.toMonth) || "Full course", amount: formatPrice(p.amount, p.currency), utr: typedUtr(p.utr), screenshot: screenshotLinks(p.screenshot), status: p.status, reason: p.reason,
              when: formatDate(p.createdAt.toISOString(), true), reviewed: p.reviewedAt ? formatDate(p.reviewedAt.toISOString(), true) : "",
            }} />
          ))}
        </div>
      ) : (
        <EmptyState title={q ? "Nothing matches" : status === "pending" ? "Nothing to verify" : "Nothing here yet"} text={q ? "Try another UTR, name or phone number." : status === "pending" ? "When a student pays and sends a screenshot, it appears here." : "Payments you review will be listed here."} />
      )}
      <Pager path={path} page={page} total={total} query={{ status, ...(q && { q }) }} />
    </>
  );
}
