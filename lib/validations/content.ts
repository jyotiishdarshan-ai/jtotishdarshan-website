import { z } from "zod";
import { CURRENCIES, LANGUAGES, LEVELS, MODES, SERVICE_ICONS } from "@/lib/course-options";
import { finalPrice } from "@/lib/format";
import { MAX_MONTHS } from "@/lib/month-plan";
import {
  faqItemSchema, hrefSchema, htmlSchema, httpUrlSchema, mediaSchema, optionalRef, seoSchema, slugSchema, stringList,
} from "./common";

export { CURRENCIES, LANGUAGES, LEVELS, MODES, SERVICE_ICONS };

export const PUBLISH_STATUS = ["draft", "published"] as const;

const title = z.string().trim().min(2, "Add a title").max(160);
const price = z.number({ error: "Enter a number" }).min(0, "Price cannot be negative").max(10_000_000);

export const lessonSchema = z.object({
  key: z.string().min(1).max(60),
  title: z.string().trim().min(1, "Name this lesson").max(200),
  durationMinutes: z.number().min(0).max(10_000),
  videoSource: z.enum(["none", "upload", "link"]),
  video: mediaSchema.nullable(),
  videoUrl: httpUrlSchema,
  pdf: mediaSchema.nullable(),
  content: htmlSchema,
  isPreview: z.boolean(),
});
export type Lesson = z.infer<typeof lessonSchema>;

export const moduleSchema = z.object({
  key: z.string().min(1).max(60),
  title: z.string().trim().min(1, "Name this module").max(200),
  /** Which month of a monthly plan opens this chapter. */
  month: z.number().int().min(1).max(MAX_MONTHS).default(1),
  lessons: z.array(lessonSchema).max(200),
});
export type CourseModule = z.infer<typeof moduleSchema>;

export const courseSchema = z
  .object({
    title,
    slug: slugSchema,
    shortDescription: z.string().trim().max(300),
    description: htmlSchema,
    thumbnail: mediaSchema.nullable(),
    banner: mediaSchema.nullable(),
    price,
    discountPrice: price.nullable(),
    monthlyPlan: z.boolean().default(false),
    months: z.number({ error: "Enter a number" }).int("Use a whole number").min(2, "Use at least 2 months").max(MAX_MONTHS, `Use at most ${MAX_MONTHS} months`).default(6),
    monthlyPrice: price.default(0),
    currency: z.enum(CURRENCIES),
    level: z.enum(LEVELS),
    language: z.enum(LANGUAGES),
    mode: z.enum(MODES),
    duration: z.string().trim().max(80),
    category: optionalRef,
    tags: stringList,
    instructor: z.object({
      name: z.string().trim().max(120),
      title: z.string().trim().max(160),
      bio: z.string().trim().max(2000),
      photo: mediaSchema.nullable(),
    }),
    modules: z.array(moduleSchema).max(60),
    outcomes: stringList,
    requirements: stringList,
    faqs: z.array(faqItemSchema).max(40),
    status: z.enum(PUBLISH_STATUS),
    featured: z.boolean(),
    seo: seoSchema,
  })
  .superRefine((c, ctx) => {
    if (c.discountPrice !== null && c.discountPrice >= c.price)
      ctx.addIssue({ code: "custom", path: ["discountPrice"], message: "Must be lower than the full price" });
    if (c.status === "published" && !c.shortDescription)
      ctx.addIssue({ code: "custom", path: ["shortDescription"], message: "Needed before publishing" });
    if (c.monthlyPlan) {
      if (!finalPrice(c)) ctx.addIssue({ code: "custom", path: ["price"], message: "Set the price of the whole course, or turn off monthly payment" });
      if (!c.monthlyPrice) ctx.addIssue({ code: "custom", path: ["monthlyPrice"], message: "Set the price of one month" });
      c.modules.forEach((m, i) => {
        if (m.month > c.months) ctx.addIssue({ code: "custom", path: ["modules", i, "month"], message: `The course has ${c.months} months. Choose another month` });
      });
    }
  });
export type CourseInput = z.infer<typeof courseSchema>;

export const serviceSchema = z
  .object({
    title,
    slug: slugSchema,
    shortDescription: z.string().trim().max(300),
    description: htmlSchema,
    icon: z.enum(SERVICE_ICONS),
    image: mediaSchema.nullable(),
    price: price.nullable(),
    currency: z.enum(CURRENCIES),
    duration: z.string().trim().max(80),
    benefits: stringList,
    faqs: z.array(faqItemSchema).max(40),
    order: z.number().int(),
    featured: z.boolean(),
    status: z.enum(PUBLISH_STATUS),
    seo: seoSchema,
  })
  .superRefine((s, ctx) => {
    if (s.status === "published" && !s.shortDescription)
      ctx.addIssue({ code: "custom", path: ["shortDescription"], message: "Needed before publishing" });
  });
export type ServiceInput = z.infer<typeof serviceSchema>;

export const blogPostSchema = z
  .object({
    title,
    slug: slugSchema,
    excerpt: z.string().trim().max(400),
    content: htmlSchema,
    cover: mediaSchema.nullable(),
    category: optionalRef,
    tags: stringList,
    author: z.string().trim().max(120),
    status: z.enum(PUBLISH_STATUS),
    /** ISO date. In the future = scheduled. Empty = publish now. */
    publishedAt: z.string().refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Enter a valid date"),
    seo: seoSchema,
  })
  .superRefine((p, ctx) => {
    if (p.status === "published" && !p.excerpt)
      ctx.addIssue({ code: "custom", path: ["excerpt"], message: "Needed before publishing" });
  });
export type BlogPostInput = z.infer<typeof blogPostSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Add a name").max(80),
  slug: slugSchema,
  type: z.enum(["course", "blog"]),
  description: z.string().trim().max(300),
  order: z.number().int(),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const testimonialSchema = z
  .object({
    name: z.string().trim().min(2, "Add a name").max(120),
    role: z.string().trim().max(160),
    kind: z.enum(["text", "video"]),
    quote: z.string().trim().max(1500),
    photo: mediaSchema.nullable(),
    videoUrl: httpUrlSchema,
    video: mediaSchema.nullable(),
    rating: z.number().int().min(1).max(5),
    course: optionalRef,
    visible: z.boolean(),
    order: z.number().int(),
  })
  .superRefine((t, ctx) => {
    if (t.kind === "text" && !t.quote) ctx.addIssue({ code: "custom", path: ["quote"], message: "Add what they said" });
    if (t.kind === "video" && !t.videoUrl && !t.video)
      ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "Add a video link or upload a video" });
  });
export type TestimonialInput = z.infer<typeof testimonialSchema>;

export const faqSchema = faqItemSchema.extend({ visible: z.boolean(), order: z.number().int() });
export type FaqInput = z.infer<typeof faqSchema>;

export const galleryItemSchema = z.object({
  title: z.string().trim().min(1, "Describe the photo").max(160),
  album: z.string().trim().max(80),
  image: mediaSchema.nullable().refine((m): boolean => m !== null, "Add a photo"),
  visible: z.boolean(),
  order: z.number().int(),
});
export type GalleryItemInput = z.infer<typeof galleryItemSchema>;

export const bookSchema = z.object({
  title,
  author: z.string().trim().max(120),
  description: z.string().trim().max(400),
  cover: mediaSchema.nullable(),
  language: z.string().trim().max(60),
  price: price.nullable(),
  currency: z.enum(CURRENCIES),
  /** A shop page such as Amazon. Empty = the visitor orders on WhatsApp. */
  buyUrl: httpUrlSchema,
  visible: z.boolean(),
  order: z.number().int(),
});
export type BookInput = z.infer<typeof bookSchema>;

export { hrefSchema };
