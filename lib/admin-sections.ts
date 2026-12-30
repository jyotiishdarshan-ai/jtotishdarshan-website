import "server-only";
import { notFound } from "next/navigation";
import { orderWay, type BookSelling, type OrderWay } from "@/lib/book-order";
import type { ContentKind } from "@/lib/content-registry";
import { connectDB, plain } from "@/lib/db";
import { finalPrice, formatDate, formatPrice } from "@/lib/format";
import { requireAdminPage } from "@/lib/session";
import type { Media } from "@/lib/validations/common";
import { BlogPost, Book, Category, Course, Enrollment, FAQ, GalleryItem, Service, Testimonial } from "@/models";
import type { BlogPost as Post, Book as BookT, Category as Cat, Course as CourseT, Faq, GalleryItem as Photo, Service as ServiceT, Testimonial as Quote } from "@/types";

export type Row = {
  id: string;
  title: string;
  detail: string;
  image?: Media | null;
  /** Only for states the switches do not already show. */
  badge?: string;
  toggles: { field: string; label: string; value: boolean }[];
  viewHref?: string;
};
export type Choice = { value: string; label: string };

/** The courses page shows more than the shared list, so it gets its own rows. */
export type CourseRow = {
  id: string;
  title: string;
  slug: string;
  image: Media | null;
  category: string | null;
  price: string;
  /** The full price, shown struck through when a discount applies. */
  was: string | null;
  free: boolean;
  amount: number;
  level: string;
  language: string;
  modules: number;
  lessons: number;
  students: number;
  published: boolean;
  featured: boolean;
  /** Publishing needs a short description. */
  ready: boolean;
  updatedAt: string;
  viewHref?: string;
};

export async function courseRows(): Promise<CourseRow[]> {
  const [courses, counts, cats] = await Promise.all([
    Course.find().select("title slug shortDescription thumbnail price discountPrice currency level language status featured category modules.lessons.key updatedAt").sort({ updatedAt: -1 }).lean(),
    Enrollment.aggregate<{ _id: string; n: number }>([{ $match: { status: "active" } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
    Category.find({ type: "course" }).select("name").lean(),
  ]);
  const students = new Map(counts.map((c) => [String(c._id), c.n]));
  const names = new Map(cats.map((c) => [String(c._id), c.name as string]));
  return plain<(CourseT & { updatedAt: string; category: string | null })[]>(courses).map((c) => {
    const amount = finalPrice(c);
    const discounted = c.discountPrice !== null && c.discountPrice < c.price;
    return {
      id: c._id, title: c.title, slug: c.slug, image: c.thumbnail ?? null,
      category: c.category ? names.get(String(c.category)) ?? null : null,
      price: amount === 0 ? "Free" : formatPrice(amount, c.currency), was: discounted ? formatPrice(c.price, c.currency) : null, free: amount === 0, amount,
      level: c.level, language: c.language,
      modules: c.modules.length, lessons: c.modules.reduce((n, m) => n + m.lessons.length, 0),
      students: students.get(c._id) ?? 0,
      published: c.status === "published", featured: c.featured, ready: Boolean(c.shortDescription),
      updatedAt: c.updatedAt, viewHref: c.status === "published" ? `/courses/${c.slug}` : undefined,
    };
  });
}

export type BookRow = {
  id: string;
  title: string;
  author: string;
  language: string;
  image: Media | null;
  /** Null when no price is shown. */
  price: string | null;
  /** Where the button on the website leads. */
  order: OrderWay;
  described: boolean;
  visible: boolean;
};

export async function bookRows(selling: BookSelling): Promise<BookRow[]> {
  return plain<BookT[]>(await Book.find().sort(byOrder).lean()).map((b) => ({
    id: b._id, title: b.title, author: b.author, language: b.language, image: b.cover ?? null,
    price: b.price === null ? null : b.price === 0 ? "Free" : formatPrice(b.price, b.currency),
    order: orderWay(b, selling),
    described: Boolean(b.description), visible: b.visible,
  }));
}

type Section = {
  kind: ContentKind;
  title: string;
  intro: string;
  addLabel: string;
  empty: string;
  sortable: boolean;
  rows: () => Promise<Row[]>;
};

const byOrder = { order: 1, createdAt: 1 } as const;

export const sections: Record<string, Section> = {
  courses: {
    kind: "course", title: "Courses", intro: "Add courses, build the curriculum and choose what is published.", addLabel: "Add course", empty: "Add your first course to start enrolling students.", sortable: false,
    // The courses page has its own table: see courseRows()
    rows: async () => [],
  },
  services: {
    kind: "service", title: "Services", intro: "Drag to change the order on the website.", addLabel: "Add service", empty: "Add the consultations you offer.", sortable: true,
    rows: async () =>
      plain<ServiceT[]>(await Service.find().sort(byOrder).lean()).map((s) => ({
        id: s._id, title: s.title, image: s.image, viewHref: s.status === "published" ? `/services/${s.slug}` : undefined,
        detail: [s.price === null ? "No price shown" : formatPrice(s.price, s.currency), s.duration].filter(Boolean).join(", "),
        toggles: [{ field: "status", label: "Published", value: s.status === "published" }, { field: "featured", label: "Featured", value: s.featured }],
      })),
  },
  blog: {
    kind: "post", title: "Blog", intro: "Write articles, save drafts or schedule them for later.", addLabel: "Write article", empty: "Write your first article.", sortable: false,
    rows: async () =>
      plain<Post[]>(await BlogPost.find().select("-content").sort({ publishedAt: -1, createdAt: -1 }).lean()).map((p) => {
        const scheduled = p.status === "published" && Date.parse(p.publishedAt) > Date.now();
        return {
          id: p._id, title: p.title, image: p.cover, badge: scheduled ? "Scheduled" : undefined,
          viewHref: p.status === "published" && !scheduled ? `/blog/${p.slug}` : undefined,
          detail: p.status === "draft" ? "Not published" : `${scheduled ? "Goes live" : "Published"} ${formatDate(p.publishedAt, true)}`,
          toggles: [{ field: "status", label: "Published", value: p.status === "published" }],
        };
      }),
  },
  categories: {
    kind: "category", title: "Categories", intro: "Group courses and articles by topic.", addLabel: "Add category", empty: "Add a category to group courses or articles.", sortable: true,
    rows: async () =>
      plain<Cat[]>(await Category.find().sort({ type: -1, order: 1 }).lean()).map((c) => ({ id: c._id, title: c.name, detail: c.type === "course" ? "For courses" : "For the blog", toggles: [] })),
  },
  testimonials: {
    kind: "testimonial", title: "Testimonials", intro: "Student reviews arrive hidden. Switch them on to approve them.", addLabel: "Add testimonial", empty: "Add the first words from a client.", sortable: true,
    rows: async () =>
      plain<Quote[]>(await Testimonial.find().sort(byOrder).lean()).map((t) => ({
        id: t._id, title: t.name, image: t.photo, detail: t.quote || "Video testimonial",
        badge: !t.visible && t.user ? "Waiting for approval" : undefined,
        toggles: [{ field: "visible", label: "Visible", value: t.visible }],
      })),
  },
  faq: {
    kind: "faq", title: "FAQ", intro: "Questions shown on the homepage, in this order.", addLabel: "Add question", empty: "Add a question people often ask.", sortable: true,
    rows: async () =>
      plain<Faq[]>(await FAQ.find().sort(byOrder).lean()).map((f) => ({ id: f._id, title: f.question, detail: f.answer, toggles: [{ field: "visible", label: "Visible", value: f.visible }] })),
  },
  books: {
    kind: "book", title: "Books", intro: "Books people can order from your homepage.", addLabel: "Add book", empty: "Add your first book to show it on the homepage.", sortable: true,
    // The books page has its own list: see bookRows()
    rows: async () => [],
  },
  gallery: {
    kind: "gallery", title: "Gallery", intro: "Photos from classes, workshops and ceremonies.", addLabel: "Add photo", empty: "Add your first photo.", sortable: true,
    rows: async () =>
      plain<Photo[]>(await GalleryItem.find().sort(byOrder).lean()).map((g) => ({ id: g._id, title: g.title, image: g.image, detail: g.album || "No album", toggles: [{ field: "visible", label: "Visible", value: g.visible }] })),
  },
};

export async function loadSection(slug: string) {
  await requireAdminPage();
  const section = Object.hasOwn(sections, slug) ? sections[slug] : undefined;
  if (!section) notFound();
  await connectDB();
  return section;
}

const choices = (docs: unknown[], label: "name" | "title"): Choice[] => plain<Record<string, string>[]>(docs).map((d) => ({ value: d._id, label: d[label] }));

/** Dropdown options a form needs. */
export async function loadChoices(kind: ContentKind): Promise<Choice[]> {
  if (kind === "course" || kind === "post")
    return choices(await Category.find({ type: kind === "course" ? "course" : "blog" }).select("name").sort({ order: 1, name: 1 }).lean(), "name");
  if (kind === "testimonial") return choices(await Course.find().select("title").sort({ title: 1 }).lean(), "title");
  return [];
}
