import type { Metadata } from "next";
import Link from "next/link";
import { MediaImage } from "@/components/shared/media-image";
import { PageHeader } from "@/components/shared/page-header";
import { PhotoGrid } from "@/components/sections/photo-grid";
import { Button } from "@/components/ui/button";
import { getGallery, getPageHeader, getSettings } from "@/lib/data";
import { isEmptyHtml } from "@/lib/html";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("about");
  return pageMetadata({ title, description: subtitle, path: "/about" });
}

export default async function AboutPage() {
  const [{ about, labels }, photos] = await Promise.all([getSettings(), getGallery()]);
  return (
    <>
      <PageHeader page="about" />
      <div className="wrap grid gap-10 pb-16 md:grid-cols-[1fr_1.5fr] md:gap-16">
        <div>
          {about.photo && (
            <div className="relative aspect-[4/5] max-h-[32rem] overflow-hidden rounded-xl bg-deep">
              <MediaImage media={about.photo} alt={about.photo.alt || about.name} fill eager sizes="(min-width: 768px) 420px, 100vw" className="object-cover" />
            </div>
          )}
          {about.facts.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-5">
              {about.facts.map((f) => (
                <div key={f.label} className="flex flex-col-reverse justify-end border-t pt-4">
                  <dt className="text-sm text-muted-foreground">{f.label}</dt>
                  <dd className="font-heading text-4xl font-semibold text-gold-text">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div>
          <h2 className="text-3xl text-primary md:text-4xl">{about.name}</h2>
          <p className="mt-1 text-muted-foreground">{about.title}</p>
          <p className="mt-6 text-xl leading-relaxed">{about.intro}</p>
          {!isEmptyHtml(about.bio) && <div className="rich-text mt-6" dangerouslySetInnerHTML={{ __html: about.bio }} />}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/book">{labels.book}</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/contact">Ask a question</Link></Button>
          </div>
        </div>
      </div>
      {(about.experience.length > 0 || about.achievements.length > 0) && (
        <section className="section bg-secondary/60">
          <div className="wrap grid gap-14 md:grid-cols-2">
            {about.experience.length > 0 && (
              <div>
                <h2 className="text-3xl">Experience</h2>
                <ol className="mt-6 border-l border-gold">
                  {about.experience.map((e, i) => (
                    <li key={i} className="relative pb-8 pl-6 last:pb-0 before:absolute before:top-2 before:-left-[5px] before:size-2.5 before:rotate-45 before:bg-gold">
                      <p className="text-sm text-gold-text">{e.period}</p>
                      <h3 className="mt-0.5 text-xl">{e.title}</h3>
                      {e.text && <p className="mt-1 text-muted-foreground">{e.text}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {about.achievements.length > 0 && (
              <div>
                <h2 className="text-3xl">Achievements</h2>
                <ul className="mt-6 divide-y divide-foreground/15 border-y border-foreground/15">
                  {about.achievements.map((a, i) => <li key={i} className="py-5"><h3 className="text-xl">{a.title}</h3>{a.text && <p className="mt-1 text-muted-foreground">{a.text}</p>}</li>)}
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
              <h2 className="text-3xl">{about.galleryTitle}</h2>
              <Link href="/gallery" className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline">See all photos</Link>
            </div>
            <PhotoGrid photos={photos.slice(0, 4)} />
          </div>
        </section>
      )}
    </>
  );
}
