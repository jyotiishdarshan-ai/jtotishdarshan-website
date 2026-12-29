import "server-only";
import type { Types } from "mongoose";
import type { PaidMonths } from "@/lib/month-plan";
import { Enrollment, type EnrollmentDoc } from "@/models";

type Grant = { user: Types.ObjectId | string | null; course: Types.ObjectId | string | null; source: EnrollmentDoc["source"]; payment?: Types.ObjectId; /** Last month this payment opens. Null opens the whole course. */ toMonth: PaidMonths };

/**
 * Opens a course, or more months of it, after a payment. Running it twice for one payment changes nothing,
 * and it never takes months away from a student who already has them.
 */
export async function openCourse({ user, course, source, payment, toMonth }: Grant) {
  const key = { user, course };
  const set = { source, ...(payment && { payment }) };
  if (toMonth === null) {
    await Enrollment.updateOne(key, { $set: { ...set, status: "active", paidMonths: null } }, { upsert: true });
    return;
  }
  const extend = () => Enrollment.updateOne({ ...key, status: "active", paidMonths: { $gte: 0 } }, { $set: set, $max: { paidMonths: toMonth } });
  if ((await extend()).matchedCount) return;
  if (await Enrollment.exists({ ...key, status: "active" })) return; // has the whole course already
  try {
    // New, or back after access was removed: months from before do not count.
    await Enrollment.updateOne({ ...key, status: { $ne: "active" } }, { $set: { ...set, status: "active", paidMonths: toMonth } }, { upsert: true });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    await extend(); // the browser and the webhook arrived together
  }
}
