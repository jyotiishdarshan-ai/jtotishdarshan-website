import "server-only";
import type { Model } from "mongoose";
import type { ZodType } from "zod";
import type { ContentTag } from "@/lib/data";
import { cleanHtml } from "@/lib/html";
import {
  blogPostSchema, bookSchema, categorySchema, courseSchema, faqSchema, galleryItemSchema, serviceSchema, testimonialSchema,
  type BlogPostInput, type CourseInput, type ServiceInput,
} from "@/lib/validations/content";
import { BlogPost, Book, Category, Course, FAQ, GalleryItem, Service, Testimonial } from "@/models";

export type ContentKind = "course" | "service" | "post" | "category" | "testimonial" | "faq" | "gallery" | "book";

type Entry = { model: Model<Record<string, unknown>>; schema: ZodType<object>; tag: ContentTag; label: string; prepare?: (data: never) => object };
const m = (model: unknown) => model as Entry["model"];

/** One description per content type, so create, update, delete and reorder share the same code. */
export const registry: Record<ContentKind, Entry> = {
  course: {
    model: m(Course), schema: courseSchema, tag: "courses", label: "Course",
    prepare: (c: CourseInput) => ({
      ...c,
      description: cleanHtml(c.description),
      // Lessons run month by month, whatever order the chapters were dragged into.
      modules: (c.monthlyPlan ? c.modules.toSorted((a, b) => a.month - b.month) : c.modules).map((mod) => ({
        ...mod,
        lessons: mod.lessons.map((l) => ({
          ...l,
          content: cleanHtml(l.content),
          video: l.videoSource === "upload" ? l.video : null,
          videoUrl: l.videoSource === "link" ? l.videoUrl : "",
        })),
      })),
    }),
  },
  service: { model: m(Service), schema: serviceSchema, tag: "services", label: "Service", prepare: (s: ServiceInput) => ({ ...s, description: cleanHtml(s.description) }) },
  post: {
    model: m(BlogPost), schema: blogPostSchema, tag: "posts", label: "Article",
    prepare: (p: BlogPostInput) => ({
      ...p,
      content: cleanHtml(p.content),
      publishedAt: p.publishedAt ? new Date(p.publishedAt) : p.status === "published" ? new Date() : null,
    }),
  },
  category: { model: m(Category), schema: categorySchema, tag: "categories", label: "Category" },
  testimonial: { model: m(Testimonial), schema: testimonialSchema, tag: "testimonials", label: "Testimonial" },
  faq: { model: m(FAQ), schema: faqSchema, tag: "faqs", label: "Question" },
  gallery: { model: m(GalleryItem), schema: galleryItemSchema, tag: "gallery", label: "Photo" },
  book: { model: m(Book), schema: bookSchema, tag: "books", label: "Book" },
};
