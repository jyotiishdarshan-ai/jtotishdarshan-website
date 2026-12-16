/**
 * Creates the admin user, default settings and sample content.
 * Safe to run again: it only fills what is empty and never overwrites your edits.
 * Usage: npm run seed
 */
import { existsSync } from "node:fs";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

const { connectDB } = await import("@/lib/db");
const { defaultSettings } = await import("@/lib/default-settings");
const { settingsSchemas } = await import("@/lib/validations/settings");
const v = await import("@/lib/validations/content");
const M = await import("@/models");
const sample = await import("./seed-content");

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Admin" } = process.env;

await connectDB();
console.log(`Seeding database "${mongoose.connection.name}"`);

// Admin
if (await M.User.exists({ role: "admin" })) console.log("- Admin: already exists, left as is");
else if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local, then run the seed again.");
else if (ADMIN_PASSWORD.length < 8) throw new Error("ADMIN_PASSWORD needs at least 8 characters.");
else {
  await M.User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL.toLowerCase(), passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: "admin" });
  console.log(`- Admin: created ${ADMIN_EMAIL}`);
}

// Settings
for (const [group, schema] of Object.entries(settingsSchemas)) schema.parse(defaultSettings[group as keyof typeof settingsSchemas]);
const result = await M.SiteSettingsModel.updateOne({ key: "site" }, { $setOnInsert: { key: "site", ...defaultSettings } }, { upsert: true });
console.log(`- Site settings: ${result.upsertedCount ? "created" : "already exist, left as is"}`);

/** Inserts sample rows only into an empty collection. */
async function fill(label: string, model: mongoose.Model<never>, rows: () => Promise<unknown[]> | unknown[]) {
  if (await model.estimatedDocumentCount()) return console.log(`- ${label}: already has content, left as is`);
  const docs = await rows();
  await model.insertMany(docs as never[]);
  console.log(`- ${label}: added ${docs.length}`);
}
const as = (m: unknown) => m as mongoose.Model<never>;

await fill("Categories", as(M.Category), () => sample.categories.map((c) => v.categorySchema.parse(c)));
const categoryId = async (type: "course" | "blog", slug: string) => String((await M.Category.findOne({ type, slug }).lean())?._id ?? "") || null;

await fill("Courses", as(M.Course), () =>
  Promise.all(sample.courses.map(async ({ categorySlug, ...c }) => v.courseSchema.parse({ ...c, category: await categoryId("course", categorySlug) }))));
await fill("Services", as(M.Service), () => sample.services.map((s) => v.serviceSchema.parse(s)));
await fill("Testimonials", as(M.Testimonial), () => sample.testimonials.map((t) => v.testimonialSchema.parse({ ...t, course: null })));
await fill("FAQ", as(M.FAQ), () => sample.faqs.map((f) => v.faqSchema.parse(f)));
await fill("Gallery", as(M.GalleryItem), () => sample.gallery.map((g) => v.galleryItemSchema.parse(g)));
await fill("Blog posts", as(M.BlogPost), () =>
  Promise.all(sample.posts.map(async ({ categorySlug, daysAgo, ...post }) =>
    v.blogPostSchema.parse({ ...post, category: await categoryId("blog", categorySlug), publishedAt: new Date(Date.now() - daysAgo * 864e5).toISOString() }))));

// Make sure unique indexes exist before the site goes live
await Promise.all(Object.values(mongoose.models).map((m) => m.createIndexes()));
await mongoose.disconnect();
console.log("Done.");
