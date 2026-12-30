import { z } from "zod";
import { hrefSchema, htmlSchema, httpUrlSchema, mediaSchema, optionalEmail, stringList } from "./common";

export const HEADING_FONTS = ["cormorant", "playfair", "marcellus", "tiro"] as const;
export const BODY_FONTS = ["inter", "poppins", "mukta"] as const;
export const SECTION_TYPES = [
  "hero", "services", "books", "mentorship", "courses", "about", "why", "testimonials", "blog", "faq", "cta",
] as const;

const hex = z.string().trim().regex(/^#[0-9a-f]{6}$/i, "Use a colour like #6d1a2d");
const text = (max: number) => z.string().trim().max(max);
const linkSchema = z.object({ label: text(60).min(1, "Add a label"), href: hrefSchema });
export type NavLink = z.infer<typeof linkSchema>;

export const generalSchema = z.object({
  siteName: text(80).min(2, "Add the site name"),
  siteNameHindi: text(80),
  tagline: text(160),
  logo: mediaSchema.nullable(),
  favicon: mediaSchema.nullable(),
});

export const themeSchema = z.object({
  primary: hex,
  deep: hex,
  accent: hex,
  background: hex,
  headingFont: z.enum(HEADING_FONTS),
  bodyFont: z.enum(BODY_FONTS),
  darkMode: z.boolean(),
});
export type Theme = z.infer<typeof themeSchema>;

export const homeSectionSchema = z.object({
  type: z.enum(SECTION_TYPES),
  visible: z.boolean(),
  title: text(200),
  subtitle: text(600),
  image: mediaSchema.nullable(),
  ctaLabel: text(60),
  ctaHref: hrefSchema,
  cta2Label: text(60),
  cta2Href: hrefSchema,
  limit: z.number().int().min(1).max(24),
  items: z.array(z.object({ title: text(120), text: text(400) })).max(12),
});
export type HomeSection = z.infer<typeof homeSectionSchema>;
export const homepageSchema = z.object({ sections: z.array(homeSectionSchema).max(20) });

export const navigationSchema = z.object({
  headerMenu: z.array(linkSchema).max(10),
  footerColumns: z.array(z.object({ title: text(60).min(1, "Add a heading"), links: z.array(linkSchema).max(12) })).max(4),
  footerText: text(400),
  copyright: text(200),
});

/** The link alone, also when Google's whole embed code, or the link with the rest of that code behind it, was pasted. */
export const mapLink = (v: string) => (/\ssrc="([^"]+)/i.exec(v)?.[1] ?? v.trim().split(/["<>\s]/)[0]).replaceAll("&amp;", "&");

export const contactSchema = z.object({
  phone: text(40),
  email: optionalEmail,
  address: text(400),
  hours: text(200),
  mapUrl: z.string().transform(mapLink).pipe(httpUrlSchema.refine(
    (v) => v === "" || /^https:\/\/(www\.google\.[a-z.]+\/maps\/embed|maps\.google\.[a-z.]+\/maps)/i.test(v),
    "In Google Maps choose Share > Embed a map, and paste the link inside src",
  )),
  whatsappNumber: text(20).refine((v) => v === "" || /^\d{8,15}$/.test(v), "Digits only with country code, like 919876543210"),
  whatsappMessage: text(300),
  social: z.object({
    facebook: httpUrlSchema, instagram: httpUrlSchema, youtube: httpUrlSchema,
    x: httpUrlSchema, telegram: httpUrlSchema, linkedin: httpUrlSchema,
  }),
});

export const announcementSchema = z.object({ enabled: z.boolean(), text: text(200), linkLabel: text(60), href: hrefSchema });

export const defaultSeoSchema = z.object({
  title: text(120),
  description: text(320),
  keywords: stringList,
  ogImage: mediaSchema.nullable(),
});

export const PAYMENT_MODES = ["whatsapp", "upi", "razorpay"] as const;
export const paymentSettingsSchema = z
  .object({
    /** For courses. Consultations use only its Razorpay choice. */
    mode: z.enum(PAYMENT_MODES),
    bookMode: z.enum(PAYMENT_MODES),
    note: text(400),
    upiQr: mediaSchema.nullable(),
    upiId: z.string().trim().max(100).regex(/^([\w.-]{2,}@[a-z][\w.-]+)?$/i, "Enter a UPI ID like name@okhdfcbank"),
    upiName: text(120),
  })
  .superRefine((v, ctx) => {
    if ((v.mode === "upi" || v.bookMode === "upi") && !v.upiQr && !v.upiId) ctx.addIssue({ code: "custom", path: ["upiQr"], message: "Upload your QR code, or add a UPI ID" });
  });

export const razorpayKeysSchema = z.object({
  keyId: z.string().trim().max(100).regex(/^rzp_(test|live)_[A-Za-z0-9]+$/, "It starts with rzp_test_ or rzp_live_"),
  keySecret: z.string().trim().min(10, "Paste the key secret").max(200),
  webhookSecret: z.string().trim().max(200),
});

export const aboutSchema = z.object({
  name: text(120),
  title: text(160),
  photo: mediaSchema.nullable(),
  intro: text(600),
  bio: htmlSchema,
  facts: z.array(z.object({ value: text(40), label: text(80) })).max(8),
  experience: z.array(z.object({ period: text(60), title: text(160), text: text(600) })).max(30),
  achievements: z.array(z.object({ title: text(160), text: text(600) })).max(30),
  galleryTitle: text(120),
});

const pageHeader = z.object({ title: text(120), subtitle: text(400) });
export const PAGE_KEYS = ["about", "services", "courses", "blog", "gallery", "testimonials", "contact", "booking"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
export const pagesSchema = z.object({
  about: pageHeader, services: pageHeader, courses: pageHeader, blog: pageHeader,
  gallery: pageHeader, testimonials: pageHeader, contact: pageHeader, booking: pageHeader,
});

export const labelsSchema = z.object({
  book: text(40).min(1, "Add button text"),
  enroll: text(40).min(1, "Add button text"),
  whatsapp: text(40).min(1, "Add button text"),
});

export const legalSchema = z.object({ privacy: htmlSchema, terms: htmlSchema, refund: htmlSchema });

export const settingsSchemas = {
  general: generalSchema,
  theme: themeSchema,
  homepage: homepageSchema,
  navigation: navigationSchema,
  contact: contactSchema,
  announcement: announcementSchema,
  seo: defaultSeoSchema,
  payments: paymentSettingsSchema,
  about: aboutSchema,
  pages: pagesSchema,
  labels: labelsSchema,
  legal: legalSchema,
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type SiteSettings = { [K in SettingsKey]: z.infer<(typeof settingsSchemas)[K]> };
