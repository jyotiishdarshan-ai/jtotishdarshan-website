import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { TestimonialCard } from "@/components/shared/testimonial-card";
import { Button } from "@/components/ui/button";
import { getPageHeader, getSettings, getTestimonials } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("testimonials");
  return pageMetadata({ title, description: subtitle, path: "/testimonials" });
}

export default async function TestimonialsPage() {
  const [items, { labels }] = await Promise.all([getTestimonials(), getSettings()]);
  const videos = items.filter((t) => t.kind === "video");
  const texts = items.filter((t) => t.kind === "text");
  return (
    <>
      <PageHeader page="testimonials" />
      <div className="wrap grid gap-14 pb-20">
        {!items.length && <EmptyState title="No testimonials yet" text="Words from clients and students will appear here." />}
        {videos.length > 0 && <section aria-label="Video testimonials"><ul className="reveal-items grid gap-6 md:grid-cols-2">{videos.map((t) => <li key={t._id}><TestimonialCard item={t} /></li>)}</ul></section>}
        {texts.length > 0 && <section aria-label="Written testimonials"><ul className="reveal-items grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{texts.map((t) => <li key={t._id}><TestimonialCard item={t} /></li>)}</ul></section>}
        <div><Button asChild size="lg"><Link href="/book">{labels.book}</Link></Button></div>
      </div>
    </>
  );
}
