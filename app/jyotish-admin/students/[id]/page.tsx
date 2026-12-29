import type { Metadata } from "next";
import { ArrowLeft, BookOpen, CircleAlert, ImageOff, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { whatsappTo } from "@/components/admin/lead-page";
import { ActiveToggle, EnrollIn, OpenMonths, ResetPassword, Unenroll } from "@/components/admin/student-forms";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { MediaImage } from "@/components/shared/media-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { connectDB, plain } from "@/lib/db";
import { formatDate, formatPrice, plural } from "@/lib/format";
import { monthPlan, monthsLabel, type PaidMonths } from "@/lib/month-plan";
import { requireAdminPage } from "@/lib/session";
import { getMyCourses } from "@/lib/student";
import { typedUtr } from "@/lib/upi";
import { cn } from "@/lib/utils";
import { objectIdSchema } from "@/lib/validations/common";
import { Course, Enrollment, Payment, PaymentProof, User } from "@/models";

export const metadata: Metadata = { title: "Student" };

const SOURCE = { manual: "Added by admin", razorpay: "Paid online", upi: "Paid by UPI", free: "Free course" };
const PAYMENT_STATUS = { pending: { label: "To verify", variant: "outline" }, approved: { label: "Approved", variant: "secondary" }, rejected: { label: "Rejected", variant: "destructive" } } as const;
const RECENT = 5;

/** The latest payments of both kinds: UPI ones the admin reviews, and online ones that went through. */
async function getRecentPayments(user: string, titles: Map<string, string>) {
  const [proofs, online] = await Promise.all([
    PaymentProof.find({ user }).select("courseTitle amount currency fromMonth toMonth utr status createdAt").sort({ createdAt: -1 }).limit(RECENT).lean(),
    Payment.find({ user, purpose: "course", status: "paid" }).select("course amount currency fromMonth toMonth createdAt").sort({ createdAt: -1 }).limit(RECENT).lean<{ _id: unknown; course: unknown; amount: number; currency: string; fromMonth?: number | null; toMonth?: number | null; createdAt: Date }[]>(),
  ]);
  return [
    ...proofs.map((p) => {
      const utr = typedUtr(p.utr);
      return {
        id: String(p._id), course: p.courseTitle, months: monthsLabel(p.fromMonth, p.toMonth), amount: formatPrice(p.amount, p.currency), at: p.createdAt, via: "UPI", ...PAYMENT_STATUS[p.status],
        href: `/jyotish-admin/payments?status=${p.status}${utr ? `&q=${encodeURIComponent(utr)}` : ""}`,
      };
    }),
    ...online.map((p) => ({
      id: String(p._id), course: titles.get(String(p.course)) ?? "Deleted course", months: monthsLabel(p.fromMonth, p.toMonth), amount: formatPrice(p.amount / 100, p.currency), at: p.createdAt, via: "Online",
      label: "Paid", variant: "secondary" as const, href: "",
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, RECENT);
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-baseline justify-between gap-4 border-b px-4 py-3.5 sm:px-5">
        <h2 className="font-sans text-base font-semibold tracking-normal">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words">{children}</dd></div>
);

export default async function StudentPage({ params }: PageProps<"/jyotish-admin/students/[id]">) {
  await requireAdminPage();
  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) notFound();
  await connectDB();
  const student = await User.findOne({ _id: id, role: "student" }).select("name email phone active createdAt").lean();
  if (!student) notFound();
  const [enrollments, progress, courses] = await Promise.all([
    Enrollment.find({ user: id, status: "active" }).select("course source paidMonths createdAt").sort({ createdAt: -1 }).lean(),
    getMyCourses(id),
    Course.find().select("title price discountPrice monthlyPlan months monthlyPrice").sort({ title: 1 }).lean(),
  ]);
  const active = plain<{ _id: string; course: string; source: keyof typeof SOURCE; paidMonths?: PaidMonths; createdAt: string }[]>(enrollments);
  const all = plain<({ _id: string; title: string } & Parameters<typeof monthPlan>[0])[]>(courses).map((c) => ({ ...c, planMonths: monthPlan(c)?.months ?? 0 }));
  const payments = await getRecentPayments(id, new Map(all.map((c) => [c._id, c.title])));
  const available = all.filter((c) => !active.some((e) => e.course === c._id)).map((c) => ({ value: c._id, label: c.title, months: c.planMonths }));
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
  const whatsapp = student.phone ? whatsappTo(student.phone, student.name) : "";
  return (
    <>
      <Link href="/jyotish-admin/students" className="inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Students</Link>
      <header className="mt-1 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full border bg-card text-lg font-semibold text-primary" aria-hidden="true">{initials}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-3xl break-words">{student.name}</h1>
              <Badge variant={student.active ? "outline" : "destructive"}>
                <span className={cn("size-1.5 rounded-full", student.active ? "bg-emerald-600 dark:bg-emerald-400" : "bg-destructive")} aria-hidden="true" />
                {student.active ? "Active" : "Disabled"}
              </Badge>
            </div>
            <p className="mt-0.5 text-muted-foreground">Joined {formatDate(student.createdAt.toISOString())}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {student.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${student.phone.replace(/[^\d+]/g, "")}`}><Phone /> Call</a></Button>}
          {whatsapp && <Button asChild size="sm" variant="outline"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a></Button>}
          <Button asChild size="sm" variant="outline"><a href={`mailto:${student.email}`}><Mail /> Email</a></Button>
        </div>
      </header>

      {!student.active && <p className="mb-6 flex gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />This account is disabled, so the student cannot log in or open their courses.</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid min-w-0 gap-6">
          <Panel title="Courses" note={active.length ? `${active.length} enrolled` : undefined}>
            {active.length ? (
              <ul className="divide-y">
                {active.map((e) => {
                  const p = progress.find((c) => c._id === e.course);
                  const title = p?.title ?? "Deleted course";
                  const paid = e.paidMonths ?? null;
                  const planMonths = all.find((c) => c._id === e.course)?.planMonths ?? 0;
                  return (
                    <li key={e._id} className="flex gap-4 p-4 sm:p-5">
                      <span className="relative grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted text-muted-foreground max-sm:hidden">
                        {p?.thumbnail ? <MediaImage media={p.thumbnail} alt="" fill sizes="80px" className="object-cover" /> : <ImageOff className="size-4" aria-hidden="true" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            {p ? <Link href={`/jyotish-admin/courses/${e.course}`} className="font-medium underline-offset-4 hover:underline">{title}</Link> : <p className="font-medium">{title}</p>}
                            <p className="text-sm text-muted-foreground">{SOURCE[e.source]} on {formatDate(e.createdAt)}</p>
                          </div>
                          <Unenroll enrollment={e._id} course={title} />
                        </div>
                        {p && (
                          <div className="mt-3">
                            <div className="mb-1.5 flex justify-between gap-4 text-sm"><span className="text-muted-foreground">{p.done} of {plural(p.total, "lesson")} done</span><span className="font-medium tabular-nums">{p.percent}%</span></div>
                            <Progress value={p.percent} aria-label={`${title}: ${p.percent}% complete`} className="h-2" />
                          </div>
                        )}
                        {(planMonths > 0 || paid !== null) && (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="text-sm">Months the student can open</p>
                            <OpenMonths enrollment={e._id} course={title} paid={paid} months={planMonths} />
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-6 py-10 text-center">
                <BookOpen className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
                <p className="mt-3 font-medium">Not enrolled in any course</p>
                <p className="mt-1 text-sm text-muted-foreground">Choose a course below to give this student access.</p>
              </div>
            )}
            <div className="border-t bg-muted/40 p-4 sm:px-5">
              <h3 className="mb-2 font-sans text-sm font-medium tracking-normal">Enroll in a course</h3>
              <EnrollIn student={id} courses={available} />
            </div>
          </Panel>

          <Panel title="Recent payments">
            {payments.length ? (
              <ul className="divide-y">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5">
                    <div className="min-w-0 flex-1 basis-52">
                      <p className="font-medium">{p.course}{p.months && <span className="font-normal text-muted-foreground">, {p.months}</span>}</p>
                      <p className="text-sm text-muted-foreground">{p.via}, {formatDate(p.at.toISOString(), true)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums">{p.amount}</span>
                      <Badge variant={p.variant}>{p.label}</Badge>
                      {p.href && <Link href={p.href} aria-label={`View the ${p.amount} payment for ${p.course}`} className="inline-flex min-h-9 items-center text-sm text-primary underline-offset-4 hover:underline">View</Link>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="px-4 py-6 text-sm text-muted-foreground sm:px-5">No payments from this student yet.</p>}
          </Panel>
        </div>

        <div className="grid min-w-0 gap-6 md:max-xl:grid-cols-2">
          <Panel title="Contact details">
            <dl className="grid gap-4 p-4 sm:p-5">
              <Detail label="Email"><span className="break-all select-all">{student.email}</span></Detail>
              <Detail label="Phone">{student.phone ? <span className="select-all">{student.phone}</span> : <span className="text-muted-foreground">Not given</span>}</Detail>
            </dl>
          </Panel>
          <Panel title="Login and access">
            <div className="divide-y">
              <div className="p-4 sm:p-5">
                <p className="mb-3 text-sm text-muted-foreground">Set a new password if the student cannot log in.</p>
                <ResetPassword student={id} name={student.name} />
              </div>
              <div className="p-4 sm:p-5">
                <p className="mb-3 text-sm text-muted-foreground">{student.active ? "Disabling logs the student out and blocks login. Nothing is deleted." : "Enabling lets the student log in again."}</p>
                <ActiveToggle student={id} active={student.active} />
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
