import type { MetadataRoute } from "next";
import { getCourses, getPosts, getServices } from "@/lib/data";
import { absolute } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, services, posts] = await Promise.all([getCourses(), getServices(), getPosts()]);
  const pages = ["/", "/about", "/services", "/courses", "/blog", "/gallery", "/testimonials", "/contact", "/book", "/privacy", "/terms", "/refund-policy"];
  return [
    ...pages.map((p) => ({ url: absolute(p) })),
    ...services.map((s) => ({ url: absolute(`/services/${s.slug}`), lastModified: s.updatedAt })),
    ...courses.map((c) => ({ url: absolute(`/courses/${c.slug}`) })),
    ...posts.map((p) => ({ url: absolute(`/blog/${p.slug}`), lastModified: p.publishedAt })),
  ];
}
