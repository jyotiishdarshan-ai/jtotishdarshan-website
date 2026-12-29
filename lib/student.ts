import "server-only";
import { connectDB, plain } from "@/lib/db";
import { typedUtr } from "@/lib/upi";
import { Course, Enrollment, PaymentProof } from "@/models";
import type { Course as CourseT } from "@/types";

export type MyCourse = {
  _id: string; title: string; slug: string; thumbnail: CourseT["thumbnail"]; total: number; done: number; percent: number;
  /** Where to carry on: the first unfinished lesson after the last one marked. Null when nothing is left. */
  next: { key: string; title: string } | null;
};

/** Progress counts only lessons that still exist, in case the admin removed some. */
function progress(course: Pick<CourseT, "modules">, completed: string[]) {
  const keys = course.modules.flatMap((m) => m.lessons.map((l) => l.key));
  const done = keys.filter((k) => completed.includes(k)).length;
  return { total: keys.length, done, percent: keys.length ? Math.round((done / keys.length) * 100) : 0 };
}

function nextLesson(course: Pick<CourseT, "modules">, completed: string[], last: string) {
  const lessons = course.modules.flatMap((m) => m.lessons);
  const from = lessons.findIndex((l) => l.key === last) + 1;
  const lesson = [...lessons.slice(from), ...lessons.slice(0, from)].find((l) => !completed.includes(l.key));
  return lesson ? { key: lesson.key, title: lesson.title } : null;
}

export async function getMyCourses(userId: string): Promise<MyCourse[]> {
  await connectDB();
  const rows = await Enrollment.find({ user: userId, status: "active" }).sort({ updatedAt: -1 })
    .populate({ path: "course", select: "title slug thumbnail modules.lessons.key modules.lessons.title", model: Course }).lean();
  return plain<{ completedLessons: string[]; lastLesson: string; course: CourseT | null }[]>(rows)
    .filter((r): r is { completedLessons: string[]; lastLesson: string; course: CourseT } => r.course !== null)
    .map(({ course, completedLessons, lastLesson }) => ({
      _id: course._id, title: course.title, slug: course.slug, thumbnail: course.thumbnail,
      ...progress(course, completedLessons), next: nextLesson(course, completedLessons, lastLesson),
    }));
}

/** Payments the admin has not verified yet. */
export async function getPendingPayments(userId: string) {
  await connectDB();
  const rows = await PaymentProof.find({ user: userId, status: "pending" }).select("courseTitle utr").sort({ createdAt: -1 }).lean();
  return rows.map((p) => ({ id: String(p._id), title: p.courseTitle, utr: typedUtr(p.utr) }));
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
