import type { Metadata } from "next";
import { ArrowRight, Award } from "lucide-react";
import Link from "next/link";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { MediaImage } from "@/components/shared/media-image";
import { PhotoGrid } from "@/components/sections/photo-grid";
import { Button } from "@/components/ui/button";
import { getGallery, getPageHeader, getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { isEmptyHtml } from "@/lib/html";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("about");
  return pageMetadata({ title, description: subtitle, path: "/about" });
}

export default async function AboutPage() {
  const [{ about, labels, contact }, header, photos] = await Promise.all([getSettings(), getPageHeader("about"), getGallery()]);
  const whatsapp = whatsappLink(contact.whatsappNumber, "Namaste, I have a question before I book a consultation.");
  const hasStory = !isEmptyHtml(about.bio);
  return (
    <>
      <div className="wrap grid items-center gap-9 pt-10 pb-14 md:grid-cols-[1.3fr_1fr] md:gap-16 md:pt-16 md:pb-20">
        {about.photo && (
          <div className="relative aspect-[4/5] max-h-[26rem] w-full overflow-hidden rounded-xl bg-deep md:order-last md:max-h-[34rem]">
            <MediaImage media={about.photo} alt={about.photo.alt || about.name} fill eager sizes="(min-width: 768px) 480px, 100vw" className="object-cover" />
          </div>
        )}
        <div className={cn(!about.photo && "md:col-span-2")}>
          {about.name && <p className="font-medium text-gold-text">{header.title}</p>}
          <h1 className="mt-1 text-4xl md:text-6xl">{about.name || header.title}</h1>
          {about.title && <p className="mt-3 text-lg text-muted-foreground">{about.title}</p>}
          {about.intro && <p className="mt-6 max-w-prose text-lg leading-relaxed md:text-xl md:leading-relaxed">{about.intro}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="cta" size="lg" className="max-sm:w-full"><Link href="/book">{labels.book}</Link></Button>
            <Button asChild size="lg" variant="outline" className="max-sm:w-full"><Link href="/services">See services and fees</Link></Button>
          </div>
        </div>
      </div>
      {about.facts.length > 0 && (
        <div className="wrap">
          <dl className={cn("reveal-items grid grid-cols-2 gap-x-6 gap-y-8 border-y py-8 md:py-10", about.facts.length % 4 === 0 ? "md:grid-cols-4" : "md:grid-cols-3")}>
            {about.facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-muted-foreground">{f.label}</dt>
                <dd className="font-heading text-4xl font-semibold text-gold-text md:text-5xl">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {hasStory && (
        <section className="section">
          <div className="wrap grid gap-6 md:grid-cols-[1fr_1.7fr] md:gap-16">
            <h2 className="h-fit text-3xl md:sticky md:top-24">{header.subtitle || "My story"}</h2>
            <div className="rich-text max-w-prose text-lg" dangerouslySetInnerHTML={{ __html: about.bio }} />
          </div>
        </section>
      )}
      {(about.experience.length > 0 || about.achievements.length > 0) && (
        <section className="section bg-secondary/60">
          <div className={cn("wrap grid gap-14 md:gap-16", about.experience.length > 0 && about.achievements.length > 0 && "md:grid-cols-2")}>
            {about.experience.length > 0 && (
              <div>
                <h2 className="text-3xl md:text-4xl">Experience</h2>
                <ol className="reveal-items mt-6 border-l border-gold">
                  {about.experience.map((e, i) => (
                    <li key={i} className="relative pb-8 pl-6 last:pb-0 before:absolute before:top-2 before:-left-[5px] before:size-2.5 before:rotate-45 before:bg-gold">
                      <p className="text-sm font-medium text-gold-text">{e.period}</p>
                      <h3 className="mt-0.5 text-xl">{e.title}</h3>
                      {e.text && <p className="mt-1 text-muted-foreground">{e.text}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {about.achievements.length > 0 && (
              <div>
                <h2 className="text-3xl md:text-4xl">Achievements</h2>
                <ul className="reveal-items mt-6 grid gap-6">
                  {about.achievements.map((a, i) => (
                    <li key={i} className="flex gap-4">
                      <Award className="mt-0.5 size-6 shrink-0 text-gold-text" strokeWidth={1.5} aria-hidden="true" />
                      <div className="min-w-0"><h3 className="text-xl">{a.title}</h3>{a.text && <p className="mt-1 text-muted-foreground">{a.text}</p>}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
      {photos.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="text-3xl md:text-4xl">{about.galleryTitle || "Photos"}</h2>
              <Link href="/gallery" className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline dark:text-gold-text">See all photos <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link>
            </div>
            <PhotoGrid photos={photos.slice(0, 4)} />
          </div>
        </section>
      )}
      <div className={cn("wrap pb-20", photos.length === 0 && "pt-16")}>
        <aside aria-labelledby="about-help" className="flex flex-col items-start justify-between gap-5 rounded-xl bg-secondary p-6 sm:p-8 md:flex-row md:items-center">
          <div>
            <h2 id="about-help" className="text-2xl">Have a question before you book?</h2>
            <p className="mt-1 text-muted-foreground">Ask about the consultation, the fee or what to keep ready.</p>
          </div>
          <Button asChild variant="outline" size="lg" className="max-md:w-full">
            {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {labels.whatsapp}</a> : <Link href="/contact">Ask a question</Link>}
          </Button>
        </aside>
      </div>
    </>
  );
}
