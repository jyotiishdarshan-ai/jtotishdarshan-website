import type {
  BlogPostInput, BookInput, CategoryInput, CourseInput, FaqInput, GalleryItemInput, ServiceInput, TestimonialInput,
} from "@/lib/validations/content";

type Stored<T> = T & { _id: string; createdAt: string; updatedAt: string };

export type Category = Stored<CategoryInput>;
export type Course = Stored<CourseInput>;
export type Service = Stored<ServiceInput>;
export type BlogPost = Stored<BlogPostInput>;
export type Testimonial = Stored<TestimonialInput> & { user?: string | null };
export type Faq = Stored<FaqInput>;
export type Book = Stored<BookInput>;
export type GalleryItem = Stored<GalleryItemInput>;

export type CategoryRef = { _id: string; name: string; slug: string };

/** What public listings need: no curriculum content. */
export type CourseCard = Pick<
  Course,
  | "_id" | "title" | "slug" | "shortDescription" | "thumbnail" | "price" | "discountPrice" | "currency" | "level"
  | "language" | "mode" | "duration" | "tags" | "featured" | "monthlyPlan" | "months" | "monthlyPrice"
> & { category: CategoryRef | null; lessonCount: number };

export type PostCard = Pick<BlogPost, "_id" | "title" | "slug" | "excerpt" | "cover" | "tags" | "author" | "publishedAt"> & {
  category: CategoryRef | null;
};

export type Role = "admin" | "student";
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Everything Razorpay Checkout needs in the browser. Contains no secrets. */
export type Checkout = {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
};
