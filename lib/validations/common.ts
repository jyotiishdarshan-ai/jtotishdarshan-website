import { z } from "zod";

// Zod's fast path uses eval, which the Content Security Policy blocks
z.config({ jitless: true });

const CLOUDINARY_HOST = "https://res.cloudinary.com/";

/** Only our own Cloudinary delivery host, or files shipped in /public. */
export const isAllowedMediaUrl = (url: string) =>
  url.startsWith(CLOUDINARY_HOST) || (url.startsWith("/") && !url.startsWith("//"));

export const mediaSchema = z.object({
  publicId: z.string().max(300),
  url: z.string().max(1000).refine(isAllowedMediaUrl, "This file is not from the media library"),
  resourceType: z.enum(["image", "video", "raw"]),
  /** "authenticated" files (paid lessons) can only be opened through a signed URL. */
  deliveryType: z.enum(["upload", "authenticated"]),
  format: z.string().max(20).optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  bytes: z.number().optional(),
  alt: z.string().max(200).optional(),
});
export type Media = z.infer<typeof mediaSchema>;

export const isSafeHref = (v: string) =>
  v === "" || /^(https?:\/\/|mailto:|tel:|#)/i.test(v) || (v.startsWith("/") && !v.startsWith("//"));

export const hrefSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHref, "Use a path like /courses or a full https:// link");

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^https:\/\//i.test(v), "Use a full https:// link");

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Add a URL slug")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase English letters, numbers and single hyphens");

export const seoSchema = z.object({
  title: z.string().trim().max(120),
  description: z.string().trim().max(320),
  ogImage: mediaSchema.nullable(),
});
export type Seo = z.infer<typeof seoSchema>;

export const faqItemSchema = z.object({
  question: z.string().trim().min(1, "Add the question").max(300),
  answer: z.string().trim().min(1, "Add the answer").max(3000),
});

export const stringList = z.array(z.string().trim().min(1, "Fill in or remove the empty row").max(300)).max(50);
export const htmlSchema = z.string().max(200_000);
export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
export const optionalRef = objectIdSchema.nullable();

/** Digits, spaces, +, -, brackets. 8 to 15 digits overall. */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Add your phone number")
  .max(25)
  .refine((v) => /^[+\d\s()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, "")), "Enter a valid phone number");

export const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address");
