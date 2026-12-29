"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { done, fail, parseInput } from "@/lib/action";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getSettings } from "@/lib/data";
import { connectDB } from "@/lib/db";
import { finalPrice, youtubeId } from "@/lib/format";
import { readScreenshot, signScreenshot } from "@/lib/payment-screenshot";
import { upiReady } from "@/lib/upi";
import { allowRequest } from "@/lib/rate-limit";
import { createRazorpayOrder, onlinePaymentReady, razorpayKeyId } from "@/lib/razorpay";
import { getCurrentStudent, getCurrentUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/common";
import { paymentProofSchema, reviewSchema } from "@/lib/validations/forms";
import { Course, Enrollment, Payment, PaymentProof, Testimonial } from "@/models";
import type { ActionResult, Checkout } from "@/types";

/** Free courses enroll straight away. Paid ones return a Razorpay order; payment then creates the enrollment. */
export async function startEnrollment(courseId: string): Promise<ActionResult<{ checkout: Checkout | null }>> {
  const user = await getCurrentStudent();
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

/** Prepares the upload of a payment screenshot, which goes from the browser to a private folder. */
export async function startScreenshotUpload(): Promise<ActionResult<{ url: string; fields: Record<string, string> }>> {
  const user = await getCurrentStudent();
  if (!user) return fail("Please log in again.");
  if (!isCloudinaryConfigured()) return fail("Screenshots cannot be uploaded right now. Please message us.");
  try {
    if (!(await allowRequest("payment-screenshot", user.id, 10, 3600))) return fail("Too many uploads. Please wait an hour, or message us.");
    return done(signScreenshot(user.id));
  } catch (error) {
    console.error("[payment screenshot]", error);
    return fail("We could not upload the screenshot just now. Please try again.");
  }
}

/** Saves the screenshot of a UPI payment, and its UTR if given, for the admin to verify. The course opens only when the admin approves it. */
export async function submitPaymentProof(courseId: string, input: unknown): Promise<ActionResult> {
  const user = await getCurrentStudent();
  if (!user) return fail("Please log in again.");
  if (!objectIdSchema.safeParse(courseId).success) return fail("This course was not found.");
  const parsed = parseInput(paymentProofSchema, input);
  if (!parsed.ok) return parsed;
  try {
    if (!(await allowRequest("payment-proof", user.id, 10, 3600))) return fail("Too many attempts. Please wait an hour, or message us.");
    const [course, { payments }] = await Promise.all([Course.findOne({ _id: courseId, status: "published" }).select("title price discountPrice currency").lean(), getSettings()]);
    if (!course) return fail("This course is not open for enrollment.");
    if (!upiReady(payments, course.currency)) return fail("UPI payment is not available right now. If you have already paid, please message us.");
    if (await Enrollment.exists({ user: user.id, course: courseId, status: "active" })) return fail("You are already enrolled. Open it from My Courses.");
    const { utr, screenshot } = parsed.data;
    const picture = screenshot ? await readScreenshot(user.id, screenshot).catch(() => null) : null;
    if (screenshot && !picture) return fail("We could not use this screenshot. Please choose it again.");
    // Without Cloudinary there is no way to send a picture, so the number is needed instead.
    if (!picture && isCloudinaryConfigured()) return fail("Add a screenshot of your payment.");
    const reference = utr || picture?.publicId;
    if (!reference) return fail("Enter the UTR of your payment.", { utr: "Enter the UTR or transaction ID" });
    // The price always comes from the database, never from the browser.
    await PaymentProof.create({
      user: user.id, course: courseId, courseTitle: course.title, name: user.name, email: user.email, phone: user.phone,
      amount: finalPrice(course), currency: course.currency, utr: reference, screenshot: picture,
    });
    return done(undefined);
  } catch (error) {
    const duplicate = error as { code?: number; keyPattern?: Record<string, unknown> };
    if (duplicate.code === 11000)
      return duplicate.keyPattern?.utr
        ? parsed.data.utr
          ? fail("This payment was already used.", { utr: "This number was already sent. Check it, or message us." })
          : fail("This screenshot was already sent. Choose the one for this payment.")
        : fail("We already have your payment details for this course and are checking them.");
    console.error("[payment proof]", error);
    return fail("We could not save this just now. Please try again.");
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

/**
 * Hands the YouTube id of one lesson to the protected player; it is never part of the page itself.
 * Only enrolled students, admins, or anyone for a free preview lesson get it. The id is
 * XOR-scrambled with a one-time key so it does not show up as plain text in network logs.
 */
export async function getLessonVideo(courseSlug: string, lessonKey: string): Promise<ActionResult<{ v: string; k: string }>> {
  const slug = String(courseSlug);
  const key = String(lessonKey);
  try {
    await connectDB();
    const course = await Course.findOne({ slug }).select("status modules.lessons.key modules.lessons.isPreview modules.lessons.videoSource modules.lessons.videoUrl").lean();
    const lesson = course?.modules.flatMap((m) => m.lessons).find((l) => l.key === key);
    if (!course || !lesson || lesson.videoSource !== "link") return fail("This video was not found.");
    const user = await getCurrentUser();
    const allowed =
      (lesson.isPreview && course.status === "published") ||
      user?.role === "admin" ||
      (user ? Boolean(await Enrollment.exists({ user: user.id, course: course._id, status: "active" })) : false);
    if (!allowed) return fail(user ? "Please enroll to watch this lesson." : "Please log in to watch this lesson.");
    const id = youtubeId(lesson.videoUrl);
    if (!id) return fail("This video cannot be played.");
    const pad = randomBytes(16);
    const bytes = Buffer.from(id, "utf8").map((b, i) => b ^ pad[i % pad.length]);
    return done({ v: Buffer.from(bytes).toString("base64"), k: pad.toString("base64") });
  } catch (error) {
    console.error("[lesson video]", error);
    return fail("The video could not be loaded. Please refresh the page.");
  }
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
