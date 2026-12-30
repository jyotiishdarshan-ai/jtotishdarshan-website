import type { ContentKind } from "@/lib/content-registry";
import type {
  BlogPostInput, BookInput, CategoryInput, CourseInput, FaqInput, GalleryItemInput, Lesson, ServiceInput, TestimonialInput,
} from "@/lib/validations/content";

const seo = () => ({ title: "", description: "", ogImage: null });

export const blankLesson = (): Lesson => ({
  key: crypto.randomUUID(), title: "", durationMinutes: 0, videoSource: "none", video: null, videoUrl: "", pdf: null, content: "", isPreview: false,
});

type Blanks = {
  course: CourseInput; service: ServiceInput; post: BlogPostInput; category: CategoryInput; testimonial: TestimonialInput; faq: FaqInput; gallery: GalleryItemInput; book: BookInput;
};

/** Empty forms. New sortable items go to the end of the list. */
export const blanks: { [K in ContentKind]: () => Blanks[K] } = {
  course: () => ({
    title: "", slug: "", shortDescription: "", description: "", thumbnail: null, banner: null, price: 0, discountPrice: null, monthlyPlan: false, months: 6, monthlyPrice: 0, currency: "INR", level: "Beginner",
    language: "Hindi", mode: "Online", duration: "", category: null, tags: [], instructor: { name: "", title: "", bio: "", photo: null }, modules: [], outcomes: [],
    requirements: [], faqs: [], status: "draft", featured: false, seo: seo(),
  }),
  service: () => ({
    title: "", slug: "", shortDescription: "", description: "", icon: "star", image: null, price: null, currency: "INR", duration: "", benefits: [], faqs: [],
    order: 999, featured: true, status: "draft", seo: seo(),
  }),
  post: () => ({ title: "", slug: "", excerpt: "", content: "", cover: null, category: null, tags: [], author: "", status: "draft", publishedAt: "", seo: seo() }),
  category: () => ({ name: "", slug: "", type: "course", description: "", order: 999 }),
  testimonial: () => ({ name: "", role: "", kind: "text", quote: "", photo: null, videoUrl: "", video: null, rating: 5, course: null, visible: true, order: 999 }),
  faq: () => ({ question: "", answer: "", visible: true, order: 999 }),
  gallery: () => ({ title: "", album: "", image: null, visible: true, order: 999 }),
  book: () => ({ title: "", author: "", description: "", cover: null, language: "", price: null, currency: "INR", buyUrl: "", visible: true, order: 999 }),
};
