import "server-only";
import { connectDB, plain } from "@/lib/db";
import { isMonthOpen, monthOf, monthPlan, monthsLabel, monthsLeft, type PaidMonths } from "@/lib/month-plan";
import { typedUtr } from "@/lib/upi";
import { Course, Enrollment, PaymentProof } from "@/models";
import type { Course as CourseT } from "@/types";

export type MyCourse = {
  _id: string; title: string; slug: string; thumbnail: CourseT["thumbnail"]; total: number; done: number; percent: number;
  /** Where to carry on: the first unfinished lesson after the last one marked. Null when nothing is left. */
  next: { key: string; title: string } | null;
  /** On a monthly plan with months still to pay for. */
  months: { paid: number; total: number; /** The enroll page only exists for a published course. */ canPay: boolean } | null;
};

const openModules = (course: Pick<CourseT, "modules">, paid: PaidMonths) => course.modules.filter((m) => isMonthOpen(monthOf(m), paid));
const monthState = (course: CourseT, paid: PaidMonths) => (paid !== null && monthsLeft(course, paid) ? { paid, total: monthPlan(course)!.months, canPay: course.status === "published" } : null);

/** Progress counts only lessons that still exist, in case the admin removed some. */
function progress(course: Pick<CourseT, "modules">, completed: string[]) {
  const keys = course.modules.flatMap((m) => m.lessons.map((l) => l.key));
  const done = keys.filter((k) => completed.includes(k)).length;
  return { total: keys.length, done, percent: keys.length ? Math.round((done / keys.length) * 100) : 0 };
}

function nextLesson(modules: CourseT["modules"], completed: string[], last: string) {
  const lessons = modules.flatMap((m) => m.lessons);
  const from = lessons.findIndex((l) => l.key === last) + 1;
  const lesson = [...lessons.slice(from), ...lessons.slice(0, from)].find((l) => !completed.includes(l.key));
  return lesson ? { key: lesson.key, title: lesson.title } : null;
}

export async function getMyCourses(userId: string): Promise<MyCourse[]> {
  await connectDB();
  const rows = await Enrollment.find({ user: userId, status: "active" }).sort({ updatedAt: -1 })
    .populate({ path: "course", select: "title slug status thumbnail price discountPrice monthlyPlan months monthlyPrice modules.month modules.lessons.key modules.lessons.title", model: Course }).lean();
  type Row = { completedLessons: string[]; lastLesson: string; paidMonths?: PaidMonths; course: CourseT | null };
  return plain<Row[]>(rows)
    .filter((r): r is Row & { course: CourseT } => r.course !== null)
    .map(({ course, completedLessons, lastLesson, paidMonths = null }) => ({
      _id: course._id, title: course.title, slug: course.slug, thumbnail: course.thumbnail,
      ...progress(course, completedLessons), next: nextLesson(openModules(course, paidMonths), completedLessons, lastLesson), months: monthState(course, paidMonths),
    }));
}

/** Payments the admin has not verified yet. */
export async function getPendingPayments(userId: string) {
  await connectDB();
  const rows = await PaymentProof.find({ user: userId, status: "pending" }).select("courseTitle utr fromMonth toMonth").sort({ createdAt: -1 }).lean();
  return rows.map((p) => ({ id: String(p._id), title: [p.courseTitle, monthsLabel(p.fromMonth, p.toMonth)].filter(Boolean).join(", "), utr: typedUtr(p.utr) }));
}

/** How far a student has a course open: undefined when not enrolled, null for all of it, or the number of months. */
export async function getPaidMonths(userId: string, courseId: string): Promise<PaidMonths | undefined> {
  await connectDB();
  const enrollment = await Enrollment.findOne({ user: userId, course: courseId, status: "active" }).select("paidMonths").lean();
  return enrollment ? (enrollment.paidMonths ?? null) : undefined;
}

export type LockedMonth = { month: number; modules: { key: string; title: string; lessons: { key: string; title: string; durationMinutes: number }[] }[] };

/** The course as far as the student has it open. Months they have not paid for come back as titles only. Enrolled students keep access when a course goes back to draft. */
export async function getEnrolledCourse(userId: string, slug: string) {
  await connectDB();
  const course = plain<CourseT | null>(await Course.findOne({ slug }).lean());
  if (!course) return null;
  const enrollment = await Enrollment.findOne({ user: userId, course: course._id, status: "active" }).lean();
  if (!enrollment) return null;
  const paid = enrollment.paidMonths ?? null;
  const locked: LockedMonth[] = [];
  for (const m of course.modules) {
    const month = monthOf(m);
    if (isMonthOpen(month, paid)) continue;
    const titles = { key: m.key, title: m.title, lessons: m.lessons.map((l) => ({ key: l.key, title: l.title, durationMinutes: l.durationMinutes })) };
    const group = locked.find((g) => g.month === month);
    if (group) group.modules.push(titles);
    else locked.push({ month, modules: [titles] });
  }
  const plan = monthPlan(course);
  return {
    course: { ...course, modules: openModules(course, paid) },
    locked: locked.sort((a, b) => a.month - b.month),
    // Paying needs the enroll page, which only exists for a published course.
    nextMonth: plan && paid !== null && paid < plan.months ? { month: paid + 1, price: plan.price, currency: course.currency, canPay: course.status === "published" } : null,
    completed: enrollment.completedLessons, lastLesson: enrollment.lastLesson, ...progress(course, enrollment.completedLessons),
  };
}
