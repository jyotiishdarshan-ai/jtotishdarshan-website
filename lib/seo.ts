import "server-only";
import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import type { Media, Seo } from "@/lib/validations/common";

export const siteUrl = () => (process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const absolute = (path: string) => (path.startsWith("/") ? siteUrl() + path : path);

/** Social networks want a 1200x630 JPG. Cloudinary makes it from any upload. */
export function ogImageUrl(image: Media | null | undefined) {
  if (!image) return absolute("/images/og.jpg");
  if (!image.publicId) return absolute(image.url);
  return image.url.replace("/upload/", "/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/");
}

type PageSeo = { title: string; description?: string; path: string; image?: Media | null; seo?: Seo; type?: "website" | "article"; publishedTime?: string };

export async function pageMetadata({ title, description, path, image, seo, type = "website", publishedTime }: PageSeo): Promise<Metadata> {
  const settings = await getSettings();
  const finalTitle = seo?.title || title;
  const finalDescription = seo?.description || description || settings.seo.description;
  const images = [ogImageUrl(seo?.ogImage ?? image ?? settings.seo.ogImage)];
  return {
    title: finalTitle,
    description: finalDescription,
    alternates: { canonical: path },
    openGraph: { title: finalTitle, description: finalDescription, url: path, siteName: settings.general.siteName, images, type, ...(publishedTime ? { publishedTime } : {}) },
    twitter: { card: "summary_large_image", title: finalTitle, description: finalDescription, images },
  };
}
