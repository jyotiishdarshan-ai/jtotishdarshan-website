import { z } from "zod";
import { MAX_COPIES } from "@/lib/book-order";
import { objectIdSchema, optionalEmail, phoneSchema } from "./common";

const name = z.string().trim().min(2, "Add your name").max(120);
const email = z.email("Enter a valid email address").trim().toLowerCase().max(200);
const password = z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer");

/** Honeypot: hidden from people, so anything in it means a bot. */
const trap = z.string().max(200);

export const enquirySchema = z.object({
  name,
  phone: phoneSchema,
  email: optionalEmail,
  subject: z.string().trim().max(200),
  message: z.string().trim().min(5, "Write a short message").max(3000),
  source: z.enum(["contact", "course", "service"]),
  reference: z.string().max(200),
  website: trap,
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const CONSULT_MODES = ["Google Meet or Zoom", "WhatsApp audio or video call", "Regular audio or video call"] as const;
export const bookingSchema = z.object({
  service: objectIdSchema.or(z.literal("")).refine((v) => v !== "", "Choose a service"),
  name,
  phone: phoneSchema,
  email,
  mode: z.enum(CONSULT_MODES),
  // "Today" starts and ends at different times around the world, so the last place on Earth to finish it counts.
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date")
    .refine((v) => v >= new Date(Date.now() - 12 * 3_600_000).toISOString().slice(0, 10), "Choose today or a later date"),
  preferredTime: z.string().max(40),
  birthDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Enter a valid date"),
  birthTime: z.string().max(20),
  birthPlace: z.string().trim().max(160),
  message: z.string().trim().max(3000),
  website: trap,
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(72) });
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({ name, email, phone: phoneSchema, password, website: trap });
export type RegisterInput = z.infer<typeof registerSchema>;

export const codeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") });
export const bookingWithCodeSchema = bookingSchema.extend(codeSchema.shape);
export const registerWithCodeSchema = registerSchema.extend(codeSchema.shape);
export const forgotPasswordSchema = z.object({ email });
export const newPasswordSchema = codeSchema.extend({ password });
export const resetWithCodeSchema = newPasswordSchema.extend({ email });

export const profileSchema = z.object({ name, phone: phoneSchema });
export const changePasswordSchema = z.object({ current: z.string().min(1, "Enter your current password").max(72), password });
/** Confirms it is really the admin before a restore. */
export const restoreSchema = z.object({ password: z.string().min(1, "Enter your password").max(72) });

export const studentSchema = z.object({ name, email, phone: phoneSchema, password });
export const resetPasswordSchema = z.object({ password });

/** 12 digits for UPI. Some apps and banks show a longer ID with letters. */
const utrLike = (pattern: RegExp) => z.string().max(60).transform((v) => v.replace(/[\s-]/g, "").toUpperCase()).pipe(z.string().regex(pattern, "Enter the UTR or transaction ID exactly as your payment app shows it"));
export const utrSchema = z.object({ utr: utrLike(/^(?=.*\d{6})[A-Z0-9]{10,35}$/) });
/** The same, but it may be left empty because a screenshot is sent. */
export const optionalUtrSchema = z.object({ utr: utrLike(/^$|^(?=.*\d{6})[A-Z0-9]{10,35}$/) });
/** What the UPI form sends. `screenshot` is the id of a finished upload, or empty. */
export const paymentProofSchema = optionalUtrSchema.extend({ screenshot: z.string().max(300) });
/** An order for a book. `expected` is the total the buyer saw. */
export const bookOrderSchema = z.object({
  name,
  phone: phoneSchema,
  email: optionalEmail,
  address: z.string().trim().min(10, "Add your full address").max(500),
  pincode: z.string().trim().min(3, "Add your PIN code").max(12).regex(/^[A-Za-z0-9 -]+$/, "Enter a valid PIN code"),
  quantity: z.number().int().min(1).max(MAX_COPIES),
  note: z.string().trim().max(500),
  expected: z.number(),
  screenshot: z.string().max(300),
  utr: optionalUtrSchema.shape.utr,
  website: trap,
});
export const rejectSchema = z.object({ reason: z.string().trim().min(5, "Say what was wrong").max(300) });

export const reviewSchema = z.object({
  course: objectIdSchema,
  rating: z.number().int().min(1, "Choose a rating").max(5),
  quote: z.string().trim().min(10, "Write at least a sentence").max(1500),
});
