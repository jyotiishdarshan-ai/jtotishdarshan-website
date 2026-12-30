import mongoose, { Schema, type Model } from "mongoose";
import type { CourseInput, ServiceInput, BlogPostInput, CategoryInput, TestimonialInput, FaqInput, GalleryItemInput, BookInput } from "@/lib/validations/content";
import type { Media } from "@/lib/validations/common";
import { CURRENCIES, LANGUAGES, LEVELS, MODES } from "@/lib/validations/content";
import { build, faqList, media, seo, slug, status, str } from "./shared";

type Id = mongoose.Types.ObjectId;
const ref = (model: string) => ({ type: Schema.Types.ObjectId, ref: model, default: null });

/**
 * Reuses a compiled model. In development the model is compiled again after an edit:
 * an old one would silently drop fields that were added since the server started.
 */
function model<T>(name: string, schema: Schema): Model<T> {
  if (process.env.NODE_ENV === "development") return mongoose.model<T>(name, schema as unknown as Schema<T>, undefined, { overwriteModels: true });
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema as unknown as Schema<T>);
}

/* ---------- People ---------- */
export interface UserDoc {
  _id: Id;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: "admin" | "student";
  active: boolean;
  createdAt: Date;
}
const userSchema = build({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: str,
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "student"], default: "student", index: true },
  active: { type: Boolean, default: true },
});
export const User = model<UserDoc>("User", userSchema);

/* ---------- Content ---------- */
const categorySchema = build({
  name: { type: String, required: true, trim: true },
  slug,
  type: { type: String, enum: ["course", "blog"], required: true },
  description: str,
  order: { type: Number, default: 0 },
});
categorySchema.index({ type: 1, slug: 1 }, { unique: true });
export const Category = model<CategoryInput>("Category", categorySchema);

const lessonSchema = new Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, default: 0 },
    videoSource: { type: String, enum: ["none", "upload", "link"], default: "none" },
    video: media,
    videoUrl: str,
    pdf: media,
    content: { type: String, default: "" },
    isPreview: { type: Boolean, default: false },
  },
  { _id: false },
);
const moduleSchema = new Schema(
  { key: { type: String, required: true }, title: { type: String, required: true, trim: true }, month: { type: Number, default: 1, min: 1 }, lessons: { type: [lessonSchema], default: [] } },
  { _id: false },
);
const courseSchema = build({
  title: { type: String, required: true, trim: true },
  slug: { ...slug, unique: true },
  shortDescription: str,
  description: { type: String, default: "" },
  thumbnail: media,
  banner: media,
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, default: null, min: 0 },
  monthlyPlan: { type: Boolean, default: false },
  months: { type: Number, default: 6, min: 2 },
  monthlyPrice: { type: Number, default: 0, min: 0 },
  currency: { type: String, enum: CURRENCIES, default: "INR" },
  level: { type: String, enum: LEVELS, default: "Beginner" },
  language: { type: String, enum: LANGUAGES, default: "Hindi" },
  mode: { type: String, enum: MODES, default: "Online" },
  duration: str,
  category: ref("Category"),
  tags: { type: [String], default: [] },
  instructor: {
    type: new Schema({ name: str, title: str, bio: str, photo: media }, { _id: false }),
    default: () => ({ name: "", title: "", bio: "", photo: null }),
  },
  modules: { type: [moduleSchema], default: [] },
  outcomes: { type: [String], default: [] },
  requirements: { type: [String], default: [] },
  faqs: faqList,
  status,
  featured: { type: Boolean, default: false },
  seo,
});
courseSchema.index({ status: 1, featured: -1, createdAt: -1 });
export const Course = model<CourseInput>("Course", courseSchema);

const serviceSchema = build({
  title: { type: String, required: true, trim: true },
  slug: { ...slug, unique: true },
  shortDescription: str,
  description: { type: String, default: "" },
  icon: { type: String, default: "star" },
  image: media,
  price: { type: Number, default: null, min: 0 },
  currency: { type: String, enum: CURRENCIES, default: "INR" },
  duration: str,
  benefits: { type: [String], default: [] },
  faqs: faqList,
  order: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  status,
  seo,
});
export const Service = model<ServiceInput>("Service", serviceSchema);

const blogPostSchema = build({
  title: { type: String, required: true, trim: true },
  slug: { ...slug, unique: true },
  excerpt: str,
  content: { type: String, default: "" },
  cover: media,
  category: ref("Category"),
  tags: { type: [String], default: [] },
  author: str,
  status,
  publishedAt: { type: Date, default: null },
  seo,
});
blogPostSchema.index({ status: 1, publishedAt: -1 });
export const BlogPost = model<Omit<BlogPostInput, "publishedAt"> & { publishedAt: Date | null }>("BlogPost", blogPostSchema);

const testimonialSchema = build({
  name: { type: String, required: true, trim: true },
  role: str,
  kind: { type: String, enum: ["text", "video"], default: "text" },
  quote: str,
  photo: media,
  videoUrl: str,
  video: media,
  rating: { type: Number, default: 5, min: 1, max: 5 },
  course: ref("Course"),
  /** Set when a logged-in student wrote it as a course review. */
  user: ref("User"),
  visible: { type: Boolean, default: false, index: true },
  order: { type: Number, default: 0 },
});
export const Testimonial = model<TestimonialInput & { user: Id | null }>("Testimonial", testimonialSchema);

const faqSchema = build({
  question: { type: String, required: true, trim: true },
  answer: { type: String, required: true, trim: true },
  visible: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});
export const FAQ = model<FaqInput>("FAQ", faqSchema);

const galleryItemSchema = build({
  title: { type: String, required: true, trim: true },
  album: str,
  image: media,
  visible: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});
export const GalleryItem = model<GalleryItemInput>("GalleryItem", galleryItemSchema);

const bookSchema = build({
  title: { type: String, required: true, trim: true },
  author: str,
  description: str,
  cover: media,
  language: str,
  price: { type: Number, default: null, min: 0 },
  currency: { type: String, enum: CURRENCIES, default: "INR" },
  buyUrl: str,
  visible: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});
export const Book = model<BookInput>("Book", bookSchema);

/* ---------- Leads, enrollments, payments ---------- */
export const ENQUIRY_STATUS = ["new", "read", "resolved"] as const;
export interface EnquiryDoc {
  _id: Id;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  source: "contact" | "course" | "service";
  reference: string;
  status: (typeof ENQUIRY_STATUS)[number];
  createdAt: Date;
}
const enquirySchema = build({
  name: { type: String, required: true },
  phone: str,
  email: str,
  subject: str,
  message: str,
  source: { type: String, enum: ["contact", "course", "service"], default: "contact" },
  reference: str,
  status: { type: String, enum: ENQUIRY_STATUS, default: "new" },
});
enquirySchema.index({ status: 1, createdAt: -1 });
export const Enquiry = model<EnquiryDoc>("Enquiry", enquirySchema);

export const BOOKING_STATUS = ["new", "confirmed", "completed", "cancelled"] as const;
export interface BookingDoc {
  _id: Id;
  service: Id | null;
  serviceTitle: string;
  user: Id | null;
  name: string;
  phone: string;
  email: string;
  mode: string;
  preferredDate: string;
  preferredTime: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  message: string;
  amount: number | null;
  currency: string;
  paymentStatus: "unpaid" | "paid";
  status: (typeof BOOKING_STATUS)[number];
  createdAt: Date;
}
const bookingSchema = build({
  service: ref("Service"),
  serviceTitle: str,
  user: ref("User"),
  name: { type: String, required: true },
  phone: str,
  email: str,
  mode: str,
  preferredDate: str,
  preferredTime: str,
  birthDate: str,
  birthTime: str,
  birthPlace: str,
  message: str,
  amount: { type: Number, default: null },
  currency: { type: String, default: "INR" },
  paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
  status: { type: String, enum: BOOKING_STATUS, default: "new" },
});
bookingSchema.index({ status: 1, createdAt: -1 });
export const Booking = model<BookingDoc>("Booking", bookingSchema);

export interface EnrollmentDoc {
  _id: Id;
  user: Id;
  course: Id;
  status: "active" | "cancelled";
  source: "manual" | "razorpay" | "upi" | "free";
  payment: Id | null;
  /** Months opened so far on a monthly plan. Null, or missing on older records, means the whole course. */
  paidMonths?: number | null;
  completedLessons: string[];
  lastLesson: string;
  createdAt: Date;
}
const enrollmentSchema = build({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
  status: { type: String, enum: ["active", "cancelled"], default: "active" },
  source: { type: String, enum: ["manual", "razorpay", "upi", "free"], default: "manual" },
  payment: ref("Payment"),
  paidMonths: { type: Number, default: null, min: 0 },
  completedLessons: { type: [String], default: [] },
  lastLesson: str,
});
enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });
export const Enrollment = model<EnrollmentDoc>("Enrollment", enrollmentSchema);

/** One record per Razorpay order. What was bought is given only once this is paid. */
export interface PaymentDoc {
  _id: Id;
  purpose: "course" | "booking" | "book";
  user: Id | null;
  course: Id | null;
  booking: Id | null;
  bookOrder?: Id | null;
  /** Smallest currency unit (paise for INR). */
  amount: number;
  currency: string;
  orderId: string;
  paymentId: string;
  /** The months this pays for. Null for the whole course. */
  fromMonth?: number | null;
  toMonth?: number | null;
  status: "created" | "paid";
}
const paymentSchema = build({
  purpose: { type: String, enum: ["course", "booking", "book"], required: true },
  user: ref("User"),
  course: ref("Course"),
  booking: ref("Booking"),
  bookOrder: ref("BookOrder"),
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  orderId: { type: String, required: true, unique: true },
  paymentId: str,
  fromMonth: { type: Number, default: null },
  toMonth: { type: Number, default: null },
  status: { type: String, enum: ["created", "paid"], default: "created" },
});
export const Payment = model<PaymentDoc>("Payment", paymentSchema);

export const PROOF_STATUS = ["pending", "approved", "rejected"] as const;
/** A UPI payment a student says they made. The admin checks it against the bank account, and approving it enrolls them. */
export interface PaymentProofDoc {
  _id: Id;
  user: Id;
  course: Id;
  courseTitle: string;
  name: string;
  email: string;
  phone: string;
  /** Whole currency units, as shown to the student. */
  amount: number;
  currency: string;
  /** The months this pays for. Null for the whole course. */
  fromMonth?: number | null;
  toMonth?: number | null;
  /** The screenshot's id when the student typed no number. Show it through typedUtr() only. */
  utr: string;
  /** Private picture of the payment. Missing on payments sent before screenshots were asked for. */
  screenshot?: Media | null;
  status: (typeof PROOF_STATUS)[number];
  /** Why it was rejected. The student sees this. */
  reason: string;
  reviewedAt: Date | null;
  createdAt: Date;
}
const paymentProofSchema = build({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  courseTitle: str,
  name: str,
  email: str,
  phone: str,
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  fromMonth: { type: Number, default: null },
  toMonth: { type: Number, default: null },
  utr: { type: String, required: true },
  screenshot: media,
  status: { type: String, enum: PROOF_STATUS, default: "pending" },
  reason: str,
  reviewedAt: { type: Date, default: null },
});
paymentProofSchema.index({ status: 1, createdAt: -1 });
// One payment can only be used once. A rejected number is free again, so a student can resend it.
paymentProofSchema.index({ utr: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["pending", "approved"] } } });
paymentProofSchema.index({ user: 1, course: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
export const PaymentProof = model<PaymentProofDoc>("PaymentProof", paymentProofSchema);

/**
 * unpaid: Razorpay was opened but not paid. pending: paid by QR or UPI, the admin still has to check it.
 * paid: the book has to be sent. sent: done.
 */
export const BOOK_ORDER_STATUS = ["pending", "paid", "sent", "rejected", "unpaid"] as const;
export interface BookOrderDoc {
  _id: Id;
  book: Id;
  bookTitle: string;
  quantity: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  pincode: string;
  note: string;
  /** For all copies, in whole currency units. */
  amount: number;
  currency: string;
  method: "upi" | "razorpay";
  /** As in PaymentProof: the screenshot's id when no number was typed. Empty for Razorpay. */
  utr: string;
  screenshot?: Media | null;
  /** Razorpay's id of the payment. */
  paymentId: string;
  status: (typeof BOOK_ORDER_STATUS)[number];
  reason: string;
  reviewedAt: Date | null;
  sentAt: Date | null;
  createdAt: Date;
}
const bookOrderSchema = build({
  book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
  bookTitle: str,
  quantity: { type: Number, required: true, min: 1 },
  name: { type: String, required: true },
  phone: str,
  email: str,
  address: str,
  pincode: str,
  note: str,
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  method: { type: String, enum: ["upi", "razorpay"], required: true },
  utr: str,
  screenshot: media,
  paymentId: str,
  status: { type: String, enum: BOOK_ORDER_STATUS, required: true },
  reason: str,
  reviewedAt: { type: Date, default: null },
  sentAt: { type: Date, default: null },
});
bookOrderSchema.index({ status: 1, createdAt: -1 });
// One payment can only be used once. Razorpay orders have no number here.
bookOrderSchema.index({ utr: 1 }, { unique: true, partialFilterExpression: { utr: { $gt: "" }, status: { $in: ["pending", "paid", "sent"] } } });
export const BookOrder = model<BookOrderDoc>("BookOrder", bookOrderSchema);

/* ---------- Settings & rate limits ---------- */
/** Keys typed in the admin panel, encrypted by lib/razorpay-keys.ts. Kept apart from the settings, which are cached and backed up. */
const secretSchema = build({ key: { type: String, required: true, unique: true }, keyId: str, keySecret: str, webhookSecret: str });
export const Secret = model<{ key: string; keyId: string; keySecret: string; webhookSecret: string }>("Secret", secretSchema);

const mixed = { type: Schema.Types.Mixed, default: undefined };
/** One document. Each group is validated with Zod (lib/validations/settings.ts) before it is stored. */
const siteSettingsSchema = new Schema(
  {
    key: { type: String, default: "site", unique: true },
    general: mixed, theme: mixed, homepage: mixed, navigation: mixed, contact: mixed, announcement: mixed,
    seo: mixed, payments: mixed, about: mixed, pages: mixed, labels: mixed, legal: mixed,
  },
  { timestamps: true, minimize: false },
);
export const SiteSettingsModel = model<Record<string, unknown>>("SiteSettings", siteSettingsSchema);

/** One pending email code per address and purpose. Only a keyed hash of the code is stored. */
const emailCodeSchema = new Schema({
  purpose: { type: String, enum: ["signup", "reset", "booking"], required: true },
  email: { type: String, required: true },
  codeHash: { type: String, required: true },
  tries: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});
emailCodeSchema.index({ email: 1, purpose: 1 }, { unique: true });
export const EmailCode = model<{ purpose: "signup" | "reset" | "booking"; email: string; codeHash: string; tries: number; expiresAt: Date }>("EmailCode", emailCodeSchema);

const rateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});
export const RateLimit = model<{ key: string; count: number; expiresAt: Date }>("RateLimit", rateLimitSchema);

/* ---------- Backups ---------- */
export const BACKUP_KINDS = ["manual", "safety", "upload", "restore"] as const;
/** The history on the admin's Account page: every backup, and every time one was restored. */
export interface BackupDoc {
  _id: Id;
  kind: (typeof BACKUP_KINDS)[number];
  ok: boolean;
  /** Name of the admin who did it. */
  by: string;
  /** When the data inside was copied. For a restore, the moment the website went back to. */
  takenAt: Date;
  counts: Record<string, number>;
  bytes: number;
  /** False once the file was cleared to save space, and for restores, which have none. */
  hasFile: boolean;
  /** Gzipped JSON, see lib/backup.ts. Not selected unless asked for. */
  data?: Buffer | null;
  createdAt: Date;
}
const backupSchema = build({
  kind: { type: String, enum: BACKUP_KINDS, required: true },
  ok: { type: Boolean, default: true },
  by: str,
  takenAt: { type: Date, required: true },
  counts: { type: Schema.Types.Mixed, default: {} },
  bytes: { type: Number, default: 0 },
  hasFile: { type: Boolean, default: false },
  data: { type: Buffer, default: null, select: false },
});
backupSchema.index({ createdAt: -1 });
export const Backup = model<BackupDoc>("Backup", backupSchema);
