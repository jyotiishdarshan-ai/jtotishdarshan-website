import "server-only";
import { connectDB, plain } from "@/lib/db";
import { Course, Enrollment, PaymentProof } from "@/models";
import type { Course as CourseT } from "@/types";

export type MyCourse = {
  _id: string; title: string; slug: string; thumbnail: CourseT["thumbnail"]; total: number; done: number; percent: number;
};

/** Progress counts only lessons that still exist, in case the admin removed some. */
function progress(course: Pick<CourseT, "modules">, completed: string[]) {
  const keys = course.modules.flatMap((m) => m.lessons.map((l) => l.key));
  const done = keys.filter((k) => completed.includes(k)).length;
  return { total: keys.length, done, percent: keys.length ? Math.round((done / keys.length) * 100) : 0 };
}

export async function getMyCourses(userId: string): Promise<MyCourse[]> {
  await connectDB();
  const rows = await Enrollment.find({ user: userId, status: "active" }).sort({ updatedAt: -1 })
    .populate({ path: "course", select: "title slug thumbnail modules.lessons.key", model: Course }).lean();
  return plain<{ completedLessons: string[]; course: CourseT | null }[]>(rows)
    .filter((r): r is { completedLessons: string[]; course: CourseT } => r.course !== null)
    .map(({ course, completedLessons }) => ({ _id: course._id, title: course.title, slug: course.slug, thumbnail: course.thumbnail, ...progress(course, completedLessons) }));
}

/** Payments the admin has not verified yet. */
export async function getPendingPayments(userId: string) {
  await connectDB();
  const rows = await PaymentProof.find({ user: userId, status: "pending" }).select("courseTitle utr").sort({ createdAt: -1 }).lean();
  return rows.map((p) => ({ id: String(p._id), title: p.courseTitle, utr: p.utr }));
}

/** The full course, only for someone enrolled in it. Enrolled students keep access when a course goes back to draft. */
export async function getEnrolledCourse(userId: string, slug: string) {
  await connectDB();
  const course = plain<CourseT | null>(await Course.findOne({ slug }).lean());
  if (!course) return null;
  const enrollment = await Enrollment.findOne({ user: userId, course: course._id, status: "active" }).lean();
  if (!enrollment) return null;
  return { course, completed: enrollment.completedLessons, lastLesson: enrollment.lastLesson, ...progress(course, enrollment.completedLessons) };
}
