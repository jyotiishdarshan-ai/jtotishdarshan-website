import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/admin/page-title";
import { ActiveToggle, EnrollIn, OpenMonths, ResetPassword, Unenroll } from "@/components/admin/student-forms";
import { Progress } from "@/components/ui/progress";
import { connectDB, plain } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { monthPlan, type PaidMonths } from "@/lib/month-plan";
import { requireAdminPage } from "@/lib/session";
import { getMyCourses } from "@/lib/student";
import { objectIdSchema } from "@/lib/validations/common";
import { Course, Enrollment, User } from "@/models";

export const metadata: Metadata = { title: "Student" };

const SOURCE = { manual: "added by you", razorpay: "paid online", upi: "paid by UPI", free: "free course" };

export default async function StudentPage({ params }: PageProps<"/jyotish-admin/students/[id]">) {
  await requireAdminPage();
  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) notFound();
  await connectDB();
  const student = await User.findOne({ _id: id, role: "student" }).select("name email phone active createdAt").lean();
  if (!student) notFound();
  const [enrollments, progress, courses] = await Promise.all([
    Enrollment.find({ user: id, status: "active" }).select("course source paidMonths createdAt").lean(),
    getMyCourses(id),
    Course.find().select("title price discountPrice monthlyPlan months monthlyPrice").sort({ title: 1 }).lean(),
  ]);
  const active = plain<{ _id: string; course: string; source: keyof typeof SOURCE; paidMonths?: PaidMonths; createdAt: string }[]>(enrollments);
  const all = plain<({ _id: string; title: string } & Parameters<typeof monthPlan>[0])[]>(courses).map((c) => ({ ...c, planMonths: monthPlan(c)?.months ?? 0 }));
  return (
    <>
      <Link href="/jyotish-admin/students" className="inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Students</Link>
      <PageTitle title={student.name} intro={<><span className="break-all">{student.email}</span>{student.phone && `, ${student.phone}`}. Joined {formatDate(student.createdAt.toISOString())}.{!student.active && " This account is disabled."}</>}>
        <ActiveToggle student={id} active={student.active} />
      </PageTitle>
      <section>
        <h2 className="text-2xl">Courses</h2>
        {active.length ? (
          <ul className="mt-4 divide-y rounded-xl border bg-card">
            {active.map((e) => {
              const p = progress.find((c) => c._id === e.course);
              const title = p?.title ?? "Deleted course";
              const paid = e.paidMonths ?? null;
              const planMonths = all.find((c) => c._id === e.course)?.planMonths ?? 0;
              return (
                <li key={e._id} className="flex flex-wrap items-center gap-4 p-4">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-medium">{title}</p>
                    <p className="text-sm text-muted-foreground">Since {formatDate(e.createdAt)}, {SOURCE[e.source]}</p>
                  </div>
                  {p && <div className="w-40"><Progress value={p.percent} aria-label={`${title}: ${p.percent}% complete`} className="h-2" /><p className="mt-1 text-sm text-muted-foreground">{p.done} of {p.total} lessons</p></div>}
                  {(planMonths > 0 || paid !== null) && <OpenMonths enrollment={e._id} course={title} paid={paid} months={planMonths} />}
                  <Unenroll enrollment={e._id} course={title} />
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-2 text-muted-foreground">Not enrolled in any course.</p>}
        <div className="mt-5"><EnrollIn student={id} courses={all.filter((c) => !active.some((e) => e.course === c._id)).map((c) => ({ value: c._id, label: c.title, months: c.planMonths }))} /></div>
      </section>
      <section className="mt-10 border-t pt-8"><h2 className="mb-4 text-2xl">Reset password</h2><ResetPassword student={id} /></section>
    </>
  );
}
