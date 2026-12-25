import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { connectDB, plain } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireAdminPage } from "@/lib/session";
import { Booking, Course, Enquiry, Enrollment, PaymentProof, Testimonial, User } from "@/models";

type Activity = { id: string; when: string; text: string; href: string };

async function recentActivity(): Promise<Activity[]> {
  const latest = { sort: { createdAt: -1 } as const, limit: 6 };
  const [bookings, enquiries, enrollments] = await Promise.all([
    Booking.find({}, "name serviceTitle createdAt", latest).lean(),
    Enquiry.find({}, "name subject createdAt", latest).lean(),
    Enrollment.find({}, "user course createdAt", latest).populate({ path: "user", select: "name", model: User }).populate({ path: "course", select: "title", model: Course }).lean(),
  ]);
  type Joined = { _id: string; createdAt: string; user: { name: string } | null; course: { title: string } | null };
  return [
    ...bookings.map((b) => ({ id: String(b._id), when: b.createdAt.toISOString(), text: `${b.name} requested ${b.serviceTitle}`, href: "/jyotish-admin/bookings" })),
    ...enquiries.map((e) => ({ id: String(e._id), when: e.createdAt.toISOString(), text: `${e.name} sent a message${e.subject && `: ${e.subject}`}`, href: "/jyotish-admin/enquiries" })),
    ...plain<Joined[]>(enrollments).map((e) => ({ id: e._id, when: e.createdAt, text: `${e.user?.name ?? "A student"} joined ${e.course?.title ?? "a course"}`, href: "/jyotish-admin/students" })),
  ].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 8);
}

export default async function DashboardPage() {
  const user = await requireAdminPage();
  await connectDB();
  const [courses, published, enrollments, newEnquiries, enquiries, newBookings, bookings, pendingReviews, pendingPayments, activity] = await Promise.all([
    Course.countDocuments(), Course.countDocuments({ status: "published" }), Enrollment.countDocuments({ status: "active" }),
    Enquiry.countDocuments({ status: "new" }), Enquiry.countDocuments(), Booking.countDocuments({ status: "new" }), Booking.countDocuments(),
    Testimonial.countDocuments({ visible: false, user: { $ne: null } }), PaymentProof.countDocuments({ status: "pending" }), recentActivity(),
  ]);
  const stats = [
    { label: "Bookings", value: bookings, note: `${newBookings} new`, href: "/jyotish-admin/bookings" },
    { label: "Enquiries", value: enquiries, note: `${newEnquiries} new`, href: "/jyotish-admin/enquiries" },
    { label: "Enrollments", value: enrollments, note: "active", href: "/jyotish-admin/students" },
    { label: "Courses", value: courses, note: `${published} published`, href: "/jyotish-admin/courses" },
  ];
  return (
    <>
      <PageTitle title={`Namaste, ${user.name}`} intro="Here is what needs your attention.">
        <Button asChild><Link href="/jyotish-admin/courses/new">Add course</Link></Button>
        <Button asChild variant="outline"><Link href="/jyotish-admin/blog/new">Write article</Link></Button>
      </PageTitle>
      {!isCloudinaryConfigured() && (
        <p className="mb-6 rounded-xl border border-gold bg-secondary p-4">Image, video and PDF uploads are off until Cloudinary is connected. Add the three CLOUDINARY_ keys to your environment variables.</p>
      )}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="block rounded-xl border bg-card p-4 outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring">
              <span className="text-sm text-muted-foreground">{s.label}</span>
              <span className="mt-1 block font-heading text-4xl font-semibold">{s.value}</span>
              <span className="text-sm">{s.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      {pendingPayments > 0 && <p className="mt-6 rounded-xl border border-gold bg-secondary p-4">{pendingPayments} {pendingPayments === 1 ? "payment is" : "payments are"} waiting for you to verify. <Link href="/jyotish-admin/payments" className="text-primary underline underline-offset-4">Check now</Link></p>}
      {pendingReviews > 0 && <p className="mt-6 rounded-xl bg-secondary p-4">{pendingReviews} student {pendingReviews === 1 ? "review is" : "reviews are"} waiting for approval. <Link href="/jyotish-admin/testimonials" className="text-primary underline underline-offset-4">Review now</Link></p>}
      <section className="mt-10">
        <h2 className="text-2xl">Recent activity</h2>
        {activity.length ? (
          <ul className="mt-4 divide-y rounded-xl border bg-card">
            {activity.map((a) => (
              <li key={a.id}>
                <Link href={a.href} className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 hover:bg-muted">
                  <span className="min-w-0"><span className="block truncate">{a.text}</span><time dateTime={a.when} className="text-sm text-muted-foreground">{formatDate(a.when, true)}</time></span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-muted-foreground">Bookings, messages and enrollments will show up here.</p>}
      </section>
    </>
  );
}
