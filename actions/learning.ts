"use server";

import { revalidatePath } from "next/cache";
import { done, fail, parseInput } from "@/lib/action";
import { getSettings } from "@/lib/data";
import { finalPrice } from "@/lib/format";
import { allowRequest } from "@/lib/rate-limit";
import { createRazorpayOrder, onlinePaymentReady, razorpayKeyId } from "@/lib/razorpay";
import { getCurrentUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/common";
import { reviewSchema } from "@/lib/validations/forms";
import { Course, Enrollment, Payment, Testimonial } from "@/models";
import type { ActionResult, Checkout } from "@/types";

/** Free courses enroll straight away. Paid ones return a Razorpay order; payment then creates the enrollment. */
export async function startEnrollment(courseId: string): Promise<ActionResult<{ checkout: Checkout | null }>> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in to enroll.");
  if (!objectIdSchema.safeParse(courseId).success) return fail("This course was not found.");
  try {
    if (!(await allowRequest("enroll", user.id, 15, 600))) return fail("Too many attempts. Please wait ten minutes.");
    const course = await Course.findOne({ _id: courseId, status: "published" }).select("title price discountPrice currency").lean();
    if (!course) return fail("This course is not open for enrollment.");
    if (await Enrollment.exists({ user: user.id, course: courseId, status: "active" })) return fail("You are already enrolled. Open it from My Courses.");

    const price = finalPrice(course);
    if (price === 0) {
      await Enrollment.updateOne({ user: user.id, course: courseId }, { $set: { status: "active", source: "free" } }, { upsert: true });
      return done({ checkout: null });
    }
    const settings = await getSettings();
    if (!onlinePaymentReady(settings.payments.mode)) return fail("Online payment is not available. Please message us to enroll.");
    const order = await createRazorpayOrder(Math.round(price * 100), course.currency, `course_${Date.now()}`);
    await Payment.create({ purpose: "course", user: user.id, course: courseId, amount: order.amount, currency: order.currency, orderId: order.id });
    return done({
      checkout: {
        keyId: razorpayKeyId(), orderId: order.id, amount: order.amount, currency: order.currency, name: settings.general.siteName,
        description: course.title, prefill: { name: user.name, email: user.email, contact: user.phone },
      },
    });
  } catch (error) {
    console.error("[enroll]", error);
    return fail("We could not start the enrollment just now. Please try again.");
  }
}

export async function markLesson(courseId: string, lessonKey: string, complete: boolean): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");
  if (!objectIdSchema.safeParse(courseId).success) return fail("This course was not found.");
  const key = String(lessonKey);
  const course = await Course.findById(courseId).select("modules.lessons.key").lean();
  if (!course?.modules.some((m) => m.lessons.some((l) => l.key === key))) return fail("This lesson is no longer part of the course.");
  const result = await Enrollment.updateOne(
    { user: user.id, course: courseId, status: "active" },
    complete ? { $addToSet: { completedLessons: key }, $set: { lastLesson: key } } : { $pull: { completedLessons: key }, $set: { lastLesson: key } },
  );
  if (!result.matchedCount) return fail("You are not enrolled in this course.");
  revalidatePath("/learn", "layout");
  return done(undefined);
}

/** Reviews wait for approval in Admin > Testimonials before they appear. */
export async function submitReview(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");
  const parsed = parseInput(reviewSchema, input);
  if (!parsed.ok) return parsed;
  const { course, rating, quote } = parsed.data;
  if (!(await Enrollment.exists({ user: user.id, course, status: "active" }))) return fail("Only enrolled students can review this course.");
  if (!(await allowRequest("review", user.id, 5, 3600))) return fail("Please wait a while before sending another review.");
  await Testimonial.updateOne(
    { user: user.id, course },
    { $set: { name: user.name, role: "Student", kind: "text", rating, quote, visible: false } },
    { upsert: true, runValidators: true },
  );
  return done(undefined, "Thank you. Your review will appear once it is approved.");
}
