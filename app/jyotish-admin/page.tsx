import {
  ArrowRight, BookOpen, CalendarCheck, CircleAlert, CircleCheck, DatabaseBackup, GraduationCap, House, IndianRupee, MessageSquare, Package, PenLine, Plus, Quote, Settings, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { connectDB, plain } from "@/lib/db";
import { formatDate, plural } from "@/lib/format";
import { requireAdminPage } from "@/lib/session";
import { Backup, BookOrder, Booking, Course, Enquiry, Enrollment, PaymentProof, Testimonial, User } from "@/models";

type Activity = { id: string; when: string; who: string; what: string; href: string; Icon: LucideIcon };

async function recentActivity(): Promise<Activity[]> {
  const latest = { sort: { createdAt: -1 } as const, limit: 8 };
  const [bookings, enquiries, payments, orders, enrollments] = await Promise.all([
    Booking.find({}, "name serviceTitle createdAt", latest).lean(),
    Enquiry.find({}, "name subject createdAt", latest).lean(),
    PaymentProof.find({}, "name courseTitle status createdAt", latest).lean(),
    BookOrder.find({ status: { $ne: "unpaid" } }, "name bookTitle status createdAt", latest).lean(),
    Enrollment.find({}, "user course createdAt", latest).populate({ path: "user", select: "name", model: User }).populate({ path: "course", select: "title", model: Course }).lean(),
  ]);
  type Joined = { _id: string; createdAt: string; user: { _id: string; name: string } | null; course: { title: string } | null };
  return [
    ...bookings.map((b) => ({ id: String(b._id), when: b.createdAt.toISOString(), who: b.name, what: `Requested ${b.serviceTitle || "a consultation"}`, href: "/jyotish-admin/bookings", Icon: CalendarCheck })),
    ...enquiries.map((e) => ({ id: String(e._id), when: e.createdAt.toISOString(), who: e.name, what: `Sent a message${e.subject && `: ${e.subject}`}`, href: "/jyotish-admin/enquiries", Icon: MessageSquare })),
    ...payments.map((p) => ({ id: String(p._id), when: p.createdAt.toISOString(), who: p.name, what: `Sent a payment for ${p.courseTitle || "a course"}`, href: `/jyotish-admin/payments?status=${p.status}`, Icon: IndianRupee })),
    ...orders.map((o) => ({ id: String(o._id), when: o.createdAt.toISOString(), who: o.name, what: `Ordered ${o.bookTitle}`, href: `/jyotish-admin/book-orders?status=${o.status}`, Icon: Package })),
    ...plain<Joined[]>(enrollments).map((e) => ({
      id: e._id, when: e.createdAt, who: e.user?.name ?? "A student", what: `Joined ${e.course?.title ?? "a course"}`,
      href: e.user ? `/jyotish-admin/students/${e.user._id}` : "/jyotish-admin/students", Icon: GraduationCap,
    })),
  ].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 8);
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <h2 id={id} className="border-b px-5 py-4 text-xl">{title}</h2>
      {children}
    </section>
  );
}

function Row({ href, Icon, title, note }: { href: string; Icon: LucideIcon; title: string; note: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-3.5 px-5 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-4" strokeWidth={1.75} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          <span className="block text-sm wrap-anywhere text-muted-foreground">{note}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  );
}

export default async function DashboardPage() {
  const user = await requireAdminPage();
  await connectDB();
  const [courses, published, enrollments, newEnquiries, enquiries, newBookings, bookings, pendingReviews, pendingPayments, ordersToCheck, ordersToSend, lastBackup, activity] = await Promise.all([
    Course.countDocuments(), Course.countDocuments({ status: "published" }), Enrollment.countDocuments({ status: "active" }),
    Enquiry.countDocuments({ status: "new" }), Enquiry.countDocuments(), Booking.countDocuments({ status: "new" }), Booking.countDocuments(),
    Testimonial.countDocuments({ visible: false, user: { $ne: null } }), PaymentProof.countDocuments({ status: "pending" }),
    BookOrder.countDocuments({ status: "pending" }), BookOrder.countDocuments({ status: "paid" }),
    Backup.findOne({ kind: "manual" }, "createdAt").sort({ createdAt: -1 }).lean(), recentActivity(),
  ]);
  const stats = [
    { label: "Bookings", value: bookings, note: `${newBookings} new`, href: "/jyotish-admin/bookings", Icon: CalendarCheck },
    { label: "Enquiries", value: enquiries, note: `${newEnquiries} new`, href: "/jyotish-admin/enquiries", Icon: MessageSquare },
    { label: "Enrollments", value: enrollments, note: "Active", href: "/jyotish-admin/students", Icon: GraduationCap },
    { label: "Courses", value: courses, note: `${published} published`, href: "/jyotish-admin/courses", Icon: BookOpen },
  ];
  const todo = [
    { count: pendingPayments, title: plural(pendingPayments, "payment to verify", "payments to verify"), note: "Match it with your bank account", href: "/jyotish-admin/payments", Icon: IndianRupee },
    { count: ordersToCheck, title: plural(ordersToCheck, "book payment to verify", "book payments to verify"), note: "Match it with your bank account", href: "/jyotish-admin/book-orders?status=pending", Icon: IndianRupee },
    { count: ordersToSend, title: plural(ordersToSend, "book order to send", "book orders to send"), note: "Paid, waiting for delivery", href: "/jyotish-admin/book-orders?status=paid", Icon: Package },
    { count: newBookings, title: plural(newBookings, "new booking"), note: "Confirm a time with the client", href: "/jyotish-admin/bookings?status=new", Icon: CalendarCheck },
    { count: newEnquiries, title: plural(newEnquiries, "new enquiry", "new enquiries"), note: "Read and reply", href: "/jyotish-admin/enquiries?status=new", Icon: MessageSquare },
    { count: pendingReviews, title: plural(pendingReviews, "review to approve", "reviews to approve"), note: "Shown on the website once you approve", href: "/jyotish-admin/testimonials", Icon: Quote },
  ].filter((t) => t.count > 0);
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  return (
    <>
      <PageTitle title={`Namaste, ${user.name}`} intro={today}>
        <Button asChild variant="cta"><Link href="/jyotish-admin/courses/new"><Plus aria-hidden="true" /> Add course</Link></Button>
        <Button asChild variant="outline"><Link href="/jyotish-admin/blog/new"><PenLine aria-hidden="true" /> Write article</Link></Button>
      </PageTitle>
      {!isCloudinaryConfigured() && (
        <p className="mb-6 flex gap-3 rounded-xl border border-gold bg-secondary p-4">
          <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          Image, video and PDF uploads are off until Cloudinary is connected. Add the three CLOUDINARY_ keys to your environment variables.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map(({ label, value, note, href, Icon }) => (
          <li key={label}>
            <Link href={href} className="block h-full rounded-xl border bg-card p-4 transition-colors outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5">
              <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">{label}<Icon className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden="true" /></span>
              <span className="mt-2 block text-3xl font-semibold tabular-nums">{value}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <div className="grid min-w-0 gap-6">
          <Panel id="dashboard-todo" title="Needs your attention">
            {todo.length ? (
              <ul className="divide-y">{todo.map((t) => <Row key={t.href} href={t.href} Icon={t.Icon} title={t.title} note={t.note} />)}</ul>
            ) : (
              <div className="flex items-center gap-3.5 px-5 py-5">
                <CircleCheck className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                <div><p className="font-medium">You are all caught up</p><p className="text-sm text-muted-foreground">New bookings, payments, enquiries and reviews show up here.</p></div>
              </div>
            )}
          </Panel>
          <Panel id="dashboard-manage" title="Manage the website">
            <ul className="divide-y">
              <Row href="/jyotish-admin/homepage" Icon={House} title="Homepage" note="Sections, text and images" />
              <Row href="/jyotish-admin/settings" Icon={Settings} title="Settings" note="Logo, colours, contact and payments" />
              <Row href="/jyotish-admin/account#account-backup" Icon={DatabaseBackup} title="Backup" note={lastBackup ? `Last backup: ${formatDate(lastBackup.createdAt.toISOString(), true)}` : "No backup made yet"} />
            </ul>
          </Panel>
        </div>
        <Panel id="dashboard-activity" title="Recent activity">
          {activity.length ? (
            <ul className="divide-y">
              {activity.map((a) => (
                <Row key={a.id} href={a.href} Icon={a.Icon} title={a.who} note={<>{a.what}<span className="block"><time dateTime={a.when}>{formatDate(a.when, true)}</time></span></>} />
              ))}
            </ul>
          ) : <p className="px-5 py-5 text-muted-foreground">Bookings, messages, payments and enrollments will show up here.</p>}
        </Panel>
      </div>
    </>
  );
}
