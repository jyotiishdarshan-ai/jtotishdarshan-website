import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connectDB, isDbConfigured, plain } from "@/lib/db";
import { currentHomepage, defaultSettings } from "@/lib/default-settings";
import type { PageKey, SettingsKey, SiteSettings } from "@/lib/validations/settings";
import { BlogPost, Book, Category, Course, FAQ, GalleryItem, Service, SiteSettingsModel, Testimonial } from "@/models";
import type {
  BlogPost as Post, Book as BookT, Category as Cat, CategoryRef, Course as CourseT, CourseCard, Faq, GalleryItem as Photo, PostCard, Service as ServiceT,
  Testimonial as Quote,
} from "@/types";

/**
 * Cached reads for the public site. Admin actions call updateTag() with the same tag,
 * so an edit shows up on the next page load.
 */
export type ContentTag = "settings" | "courses" | "services" | "posts" | "categories" | "testimonials" | "faqs" | "gallery" | "books";

/** Without a database URL (first run) the site renders its default text and empty lists. */
async function read<T>(fallback: T, query: () => Promise<unknown>): Promise<T> {
  if (!isDbConfigured()) return fallback;
  await connectDB();
  return plain<T>(await query());
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  const saved = await read<Partial<Record<SettingsKey, object>> | null>(null, () => SiteSettingsModel.findOne({ key: "site" }).lean());
  const merged = Object.fromEntries(
    Object.entries(defaultSettings).map(([group, value]) => [group, { ...value, ...(saved?.[group as SettingsKey] ?? {}) }]),
  );
  const settings = merged as SiteSettings;
  return { ...settings, homepage: currentHomepage(settings.homepage) };
}

export async function getPageHeader(page: PageKey) {
  return (await getSettings()).pages[page];
}

const CARD_FIELDS =
  "title slug shortDescription thumbnail price discountPrice monthlyPlan months monthlyPrice currency level language mode duration tags featured category modules.lessons.key createdAt";

type RawCard = Omit<CourseCard, "lessonCount"> & { modules: { lessons: unknown[] }[] };

export async function getCourses(): Promise<CourseCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("courses", "categories");
  const courses = await read<RawCard[]>([], () =>
    Course.find({ status: "published" }).select(CARD_FIELDS).sort({ featured: -1, createdAt: -1 })
      .populate({ path: "category", select: "name slug", model: Category }).lean());
  return courses.map(({ modules, ...c }) => ({ ...c, lessonCount: modules.reduce((n, m) => n + m.lessons.length, 0) }));
}

export type PublicLesson = { key: string; title: string; durationMinutes: number; isPreview: boolean; hasVideo: boolean; hasPdf: boolean };
export type PublicCourse = Omit<CourseT, "modules" | "category"> & {
  category: CategoryRef | null;
  modules: { key: string; title: string; month: number; lessons: PublicLesson[] }[];
};

/** Lesson files and text are stripped here, so paid content never reaches a public page. */
export async function getCourse(slug: string): Promise<PublicCourse | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("courses", "categories");
  const course = await read<(Omit<CourseT, "category"> & { category: CategoryRef | null }) | null>(null, () =>
    Course.findOne({ slug, status: "published" }).populate({ path: "category", select: "name slug", model: Category }).lean());
  if (!course) return null;
  return {
    ...course,
    modules: course.modules.map((m) => ({
      key: m.key,
      title: m.title,
      month: m.month ?? 1,
      lessons: m.lessons.map((l) => ({
        key: l.key, title: l.title, durationMinutes: l.durationMinutes, isPreview: l.isPreview,
        hasVideo: l.videoSource !== "none", hasPdf: Boolean(l.pdf),
      })),
    })),
  };
}

export async function getServices(): Promise<ServiceT[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("services");
  return read<ServiceT[]>([], () => Service.find({ status: "published" }).sort({ order: 1, createdAt: 1 }).lean());
}

export async function getService(slug: string) {
  return (await getServices()).find((s) => s.slug === slug) ?? null;
}

/** Short lifetime, so a scheduled post appears within a few minutes of its time. */
export async function getPosts(): Promise<PostCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts", "categories");
  return read<PostCard[]>([], () =>
    BlogPost.find({ status: "published", publishedAt: { $lte: new Date() } })
      .select("title slug excerpt cover tags author publishedAt category").sort({ publishedAt: -1 })
      .populate({ path: "category", select: "name slug", model: Category }).lean());
}

export type PublicPost = Omit<Post, "category"> & { category: CategoryRef | null };
export async function getPost(slug: string): Promise<PublicPost | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts", "categories");
  return read<PublicPost | null>(null, () =>
    BlogPost.findOne({ slug, status: "published", publishedAt: { $lte: new Date() } })
      .populate({ path: "category", select: "name slug", model: Category }).lean());
}

export async function getCategories(type: Cat["type"]): Promise<Cat[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return read<Cat[]>([], () => Category.find({ type }).sort({ order: 1, name: 1 }).lean());
}

export async function getTestimonials(): Promise<Quote[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("testimonials");
  return read<Quote[]>([], () => Testimonial.find({ visible: true }).sort({ order: 1, createdAt: -1 }).lean());
}

export async function getFaqs(): Promise<Faq[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("faqs");
  return read<Faq[]>([], () => FAQ.find({ visible: true }).sort({ order: 1, createdAt: 1 }).lean());
}

export async function getGallery(): Promise<Photo[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("gallery");
  return read<Photo[]>([], () => GalleryItem.find({ visible: true }).sort({ order: 1, createdAt: -1 }).lean());
}

export async function getBooks(): Promise<BookT[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("books");
  return read<BookT[]>([], () => Book.find({ visible: true }).sort({ order: 1, createdAt: 1 }).lean());
}

/** A single lesson, only when the admin marked it as a free preview. */
export async function getPreviewLesson(courseSlug: string, key: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("courses");
  const course = await read<CourseT | null>(null, () => Course.findOne({ slug: courseSlug, status: "published" }).select("title slug modules").lean());
  const lesson = course?.modules.flatMap((m) => m.lessons).find((l) => l.key === key && l.isPreview);
  return course && lesson ? { courseTitle: course.title, lesson } : null;
}
