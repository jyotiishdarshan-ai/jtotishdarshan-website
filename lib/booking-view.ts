import { BOOKING_STATUS } from "@/models";

/** Today in India as YYYY-MM-DD, the way booking dates are stored. */
export const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());

/** What ?status= may ask for: a booking status, or one of the two lists that cut across them. */
export const BOOKING_VIEWS = ["all", ...BOOKING_STATUS, "upcoming", "due"] as const;
export type BookingView = (typeof BOOKING_VIEWS)[number];

export const bookingView = (value: unknown): BookingView => BOOKING_VIEWS.find((v) => v === value) ?? "all";

/** The page and the CSV export share this, so a download holds the list on screen. */
export function bookingFilter(view: BookingView): Record<string, unknown> {
  if (view === "all") return {};
  if (view === "upcoming") return { status: "confirmed", preferredDate: { $gte: todayInIndia() } };
  if (view === "due") return { status: { $in: ["confirmed", "completed"] }, paymentStatus: "unpaid", amount: { $gt: 0 } };
  return { status: view };
}
