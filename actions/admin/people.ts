"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { adminAction, done, fail, parseInput } from "@/lib/action";
import { connectDB } from "@/lib/db";
import { openCourse } from "@/lib/enrollment";
import { monthPlan, monthsLabel, type PaidMonths } from "@/lib/month-plan";
import { mailPaymentDecision } from "@/lib/payment-mail";
import { objectIdSchema } from "@/lib/validations/common";
import { rejectSchema, resetPasswordSchema, studentSchema } from "@/lib/validations/forms";
import { Booking, BOOKING_STATUS, Course, Enquiry, ENQUIRY_STATUS, Enrollment, PaymentProof, User } from "@/models";

const refresh = () => revalidatePath("/jyotish-admin", "layout");
const id = (v: string) => objectIdSchema.parse(v);

export async function setLeadStatus(kind: "enquiry" | "booking", lead: string, status: string) {
  return adminAction(async () => {
    await connectDB();
    if (kind === "enquiry") {
      if (!(ENQUIRY_STATUS as readonly string[]).includes(status)) return fail("Unknown status.");
      await Enquiry.updateOne({ _id: id(lead) }, { $set: { status: status as (typeof ENQUIRY_STATUS)[number] } });
    } else {
      if (!(BOOKING_STATUS as readonly string[]).includes(status)) return fail("Unknown status.");
      await Booking.updateOne({ _id: id(lead) }, { $set: { status: status as (typeof BOOKING_STATUS)[number] } });
    }
    refresh();
    return done(undefined, `Marked as ${status}`);
  });
}

export async function setBookingPaid(booking: string, paid: boolean) {
  return adminAction(async () => {
    await connectDB();
    await Booking.updateOne({ _id: id(booking) }, { $set: { paymentStatus: paid ? "paid" : "unpaid" } });
    refresh();
    return done(undefined, paid ? "Marked as paid" : "Marked as unpaid");
  });
}

export async function deleteLead(kind: "enquiry" | "booking", lead: string) {
  return adminAction(async () => {
    await connectDB();
    if (kind === "enquiry") await Enquiry.deleteOne({ _id: id(lead) });
    else if (kind === "booking") await Booking.deleteOne({ _id: id(lead) });
    else return fail("Unknown record.");
    refresh();
    return done(undefined, "Deleted");
  });
}

export async function createStudent(input: unknown) {
  return adminAction<{ id: string }>(async () => {
    const parsed = parseInput(studentSchema, input);
    if (!parsed.ok) return parsed;
    const { password, ...profile } = parsed.data;
    await connectDB();
    const user = await User.create({ ...profile, passwordHash: await hash(password, 12), role: "student" });
    refresh();
    return done({ id: String(user._id) }, "Student added");
  });
}

export async function resetStudentPassword(student: string, input: unknown) {
  return adminAction(async () => {
    const parsed = parseInput(resetPasswordSchema, input);
    if (!parsed.ok) return parsed;
    await connectDB();
    const result = await User.updateOne({ _id: id(student), role: "student" }, { $set: { passwordHash: await hash(parsed.data.password, 12) } });
    return result.matchedCount ? done(undefined, "Password updated. Share it with the student.") : fail("Student not found.");
  });
}

export async function setStudentActive(student: string, active: boolean) {
  return adminAction(async () => {
    await connectDB();
    await User.updateOne({ _id: id(student), role: "student" }, { $set: { active: Boolean(active) } });
    refresh();
    return done(undefined, active ? "Account enabled" : "Account disabled. They can no longer log in.");
  });
}

/** Null opens the whole course. A number has to fit the course's monthly plan. */
async function validMonths(course: unknown, months: unknown): Promise<boolean> {
  if (months === null) return true;
  const plan = monthPlan((await Course.findById(course).select("price discountPrice monthlyPlan months monthlyPrice").lean()) ?? { price: 0, discountPrice: null });
  return plan !== null && Number.isInteger(months) && Number(months) >= 1 && Number(months) <= plan.months;
}

export async function enrollStudent(student: string, course: string, months: PaidMonths = null) {
  return adminAction(async () => {
    if (!objectIdSchema.safeParse(student).success || !objectIdSchema.safeParse(course).success) return fail("Choose a student and a course.");
    await connectDB();
    const [userExists, courseExists] = await Promise.all([User.exists({ _id: student, role: "student" }), Course.exists({ _id: course })]);
    if (!userExists || !courseExists) return fail("Choose a student and a course.");
    if (!(await validMonths(course, months))) return fail("Choose which months to open.");
    await Enrollment.updateOne({ user: student, course }, { $set: { status: "active", paidMonths: months }, $setOnInsert: { source: "manual" } }, { upsert: true });
    refresh();
    return done(undefined, "Student enrolled");
  });
}

/** For months paid in cash or on WhatsApp, or to correct a mistake. */
export async function setOpenMonths(enrollment: string, months: PaidMonths) {
  return adminAction(async () => {
    await connectDB();
    const found = await Enrollment.findOne({ _id: id(enrollment), status: "active" }).select("course").lean();
    if (!found) return fail("This student is no longer enrolled. Refresh the page.");
    if (!(await validMonths(found.course, months))) return fail("Choose which months to open.");
    await Enrollment.updateOne({ _id: found._id }, { $set: { paidMonths: months } });
    refresh();
    return done(undefined, months === null ? "The whole course is open" : `${monthsLabel(1, months)} open`);
  });
}

/** Keeps the record and progress, so enrolling again picks up where the student left off. */
export async function unenrollStudent(enrollment: string) {
  return adminAction(async () => {
    await connectDB();
    await Enrollment.updateOne({ _id: id(enrollment) }, { $set: { status: "cancelled" } });
    refresh();
    return done(undefined, "Access removed. Progress is kept.");
  });
}

/** Gives the student the course. Changing the status first means two clicks can never both go through. */
export async function approvePayment(proof: string) {
  return adminAction(async () => {
    await connectDB();
    const found = await PaymentProof.findOne({ _id: id(proof), status: "pending" }).lean();
    if (!found) return fail("This payment was already reviewed. Refresh the page.");
    const [student, course] = await Promise.all([User.exists({ _id: found.user, role: "student" }), Course.findById(found.course).select("slug").lean()]);
    if (!student || !course) return fail(student ? "This course was deleted, so there is nothing to open for the student." : "This student account no longer exists.");
    const claimed = await PaymentProof.updateOne({ _id: found._id, status: "pending" }, { $set: { status: "approved", reviewedAt: new Date() } });
    if (!claimed.modifiedCount) return fail("This payment was already reviewed. Refresh the page.");
    try {
      await openCourse({ user: found.user, course: found.course, source: "upi", toMonth: found.toMonth ?? null });
    } catch (error) {
      await PaymentProof.updateOne({ _id: found._id }, { $set: { status: "pending", reviewedAt: null } });
      throw error;
    }
    after(() => mailPaymentDecision(found, `/learn/${course.slug}`));
    refresh();
    return done(undefined, `Approved. ${found.name} can open ${monthsLabel(found.fromMonth, found.toMonth).toLowerCase() || "the course"} now.`);
  });
}

export async function rejectPayment(proof: string, input: unknown) {
  return adminAction(async () => {
    const parsed = parseInput(rejectSchema, input);
    if (!parsed.ok) return parsed;
    await connectDB();
    const { reason } = parsed.data;
    const found = await PaymentProof.findOneAndUpdate({ _id: id(proof), status: "pending" }, { $set: { status: "rejected", reason, reviewedAt: new Date() } }).lean();
    if (!found) return fail("This payment was already reviewed. Refresh the page.");
    const course = await Course.findById(found.course).select("slug").lean();
    after(() => mailPaymentDecision(found, course ? `/courses/${course.slug}/enroll` : "/courses", reason));
    refresh();
    return done(undefined, "Rejected. The student can see your reason and send it again.");
  });
}
