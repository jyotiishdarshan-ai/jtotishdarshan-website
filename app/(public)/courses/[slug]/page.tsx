import type { Metadata } from "next";
import { Check, CirclePlay, FileText, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FaqList, faqJsonLd } from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { MediaImage } from "@/components/shared/media-image";
import { Price } from "@/components/shared/price";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { TestimonialCard } from "@/components/shared/testimonial-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { getCourse, getCourses, getSettings, getTestimonials } from "@/lib/data";
import { finalPrice, formatMinutes, plural } from "@/lib/format";
import { isEmptyHtml } from "@/lib/html";
import { absolute, ogImageUrl, pageMetadata } from "@/lib/seo";

type Props = PageProps<"/courses/[slug]">;

export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.length ? courses.map(({ slug }) => ({ slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return { title: "Course not found", robots: { index: false } };
  return pageMetadata({ title: course.title, description: course.shortDescription, path: `/courses/${slug}`, image: course.banner ?? course.thumbnail, seo: course.seo });
}

export default function CoursePage({ params }: Props) {
  return <Suspense fallback={<DetailSkeleton />}>{params.then(({ slug }) => <CourseDetail slug={slug} />)}</Suspense>;
}

async function CourseDetail({ slug }: { slug: string }) {
  const [course, { labels, general }, testimonials] = await Promise.all([getCourse(slug), getSettings(), getTestimonials()]);
  if (!course) notFound();
  const lessons = course.modules.flatMap((m) => m.lessons);
  const minutes = lessons.reduce((n, l) => n + l.durationMinutes, 0);
  const reviews = testimonials.filter((t) => t.course === course._id);
  const image = course.banner ?? course.thumbnail;
  const enrollHref = `/courses/${slug}/enroll`;
  const facts = [["Level", course.level], ["Language", course.language], ["Mode", course.mode], ["Duration", course.duration], ["Lessons", String(lessons.length)], ["Lesson time", formatMinutes(minutes)]].filter(([, v]) => v && v !== "0");

  return (
    <div className="pb-20 lg:pb-0">
      <div className="bg-deep text-deep-foreground">
        <div className="wrap grid gap-8 py-12 md:py-16 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
          <div>
            {course.category && <p className="text-deep-gold">{course.category.name}</p>}
            <h1 className="mt-2 text-4xl leading-[1.08] md:text-5xl">{course.title}</h1>
            <p className="mt-4 max-w-2xl text-lg text-deep-foreground/85">{course.shortDescription}</p>
            {course.instructor.name && <p className="mt-5">Taught by <span className="font-semibold">{course.instructor.name}</span></p>}
          </div>
          {image && <div className="relative aspect-[16/10] overflow-hidden rounded-xl lg:hidden"><MediaImage media={image} alt={image.alt || ""} fill eager sizes="100vw" className="object-cover" /></div>}
        </div>
      </div>

      <div className="wrap grid gap-12 py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-14 lg:py-16">
        <div className="grid min-w-0 content-start gap-14">
          {course.outcomes.length > 0 && (
            <section>
              <h2 className="text-3xl">What you will learn</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {course.outcomes.map((o) => <li key={o} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-gold-text" aria-hidden="true" />{o}</li>)}
              </ul>
            </section>
          )}
          {!isEmptyHtml(course.description) && <section aria-label="About this course"><div className="rich-text" dangerouslySetInnerHTML={{ __html: course.description }} /></section>}
          {course.modules.length > 0 && (
            <section>
              <h2 className="text-3xl">Curriculum</h2>
              <p className="mt-1 text-muted-foreground">{[plural(course.modules.length, "chapter"), plural(lessons.length, "lesson"), formatMinutes(minutes)].filter(Boolean).join(", ")}</p>
              <Accordion type="multiple" defaultValue={[course.modules[0].key]} className="mt-5 rounded-xl border bg-card px-5">
                {course.modules.map((m) => (
                  <AccordionItem key={m.key} value={m.key}>
                    <AccordionTrigger><span className="pr-4"><span className="block font-heading text-xl font-semibold">{m.title}</span><span className="font-sans text-sm font-normal text-muted-foreground">{plural(m.lessons.length, "lesson")}</span></span></AccordionTrigger>
                    <AccordionContent>
                      <ul className="divide-y">
                        {m.lessons.map((l) => {
                          const Icon = l.hasVideo ? CirclePlay : FileText;
                          return (
                            <li key={l.key} className="flex min-h-12 items-center gap-3 py-2 text-base">
                              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                              <span className="min-w-0 flex-1">{l.title}</span>
                              {l.isPreview ? <Link href={`/courses/${slug}/preview/${l.key}`} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary" aria-label={`Free preview: ${l.title}`}>Free preview</Link> : <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Included after enrolling" />}
                              <span className="w-14 shrink-0 text-right text-sm text-muted-foreground">{formatMinutes(l.durationMinutes)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>
          )}
          {course.requirements.length > 0 && <section><h2 className="text-3xl">What you need</h2><ul className="mt-5 list-disc space-y-2 pl-5">{course.requirements.map((r) => <li key={r}>{r}</li>)}</ul></section>}
          {course.instructor.name && (
            <section>
              <h2 className="text-3xl">Your teacher</h2>
              <div className="mt-5 flex gap-5">
                {course.instructor.photo && <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-deep"><MediaImage media={course.instructor.photo} alt={course.instructor.photo.alt || course.instructor.name} fill sizes="80px" className="object-cover" /></span>}
                <div>
                  <h3 className="text-2xl">{course.instructor.name}</h3>
                  {course.instructor.title && <p className="text-muted-foreground">{course.instructor.title}</p>}
                  {course.instructor.bio && <p className="mt-3 whitespace-pre-line">{course.instructor.bio}</p>}
                </div>
              </div>
            </section>
          )}
          {reviews.length > 0 && <section><h2 className="mb-5 text-3xl">Reviews</h2><ul className="grid gap-5 sm:grid-cols-2">{reviews.map((r) => <li key={r._id}><TestimonialCard item={r} /></li>)}</ul></section>}
          {course.faqs.length > 0 && <section><h2 className="mb-5 text-3xl">Questions</h2><FaqList items={course.faqs} /><JsonLd data={faqJsonLd(course.faqs)} /></section>}
        </div>

        <aside className="h-fit overflow-hidden rounded-xl border bg-card max-lg:order-first lg:sticky lg:top-24 lg:-mt-56">
          {image && <div className="relative hidden aspect-[16/10] lg:block"><MediaImage media={image} alt={image.alt || ""} fill eager sizes="400px" className="object-cover" /></div>}
          <div className="p-6">
            <Price course={course} className="font-heading text-4xl" />
            <Button asChild size="lg" className="mt-5 hidden w-full lg:inline-flex"><Link href={enrollHref}>{labels.enroll}</Link></Button>
            <dl className="mt-5 divide-y border-t">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>
            <Link href="/contact" className="mt-2 inline-flex min-h-11 items-center text-primary underline underline-offset-4">Ask a question first</Link>
          </div>
        </aside>
      </div>

      {/* Thumb-reach enroll bar on phones. The right padding leaves room for the WhatsApp button. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background py-3 pr-22 pl-4 lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <Price course={course} className="text-xl" />
          <Button asChild size="lg"><Link href={enrollHref}>{labels.enroll}</Link></Button>
        </div>
      </div>
      <JsonLd
        data={{
          "@type": "Course", name: course.title, description: course.shortDescription, url: absolute(`/courses/${slug}`), image: ogImageUrl(image), inLanguage: course.language === "Hindi" ? "hi" : "en",
          provider: { "@type": "Organization", name: general.siteName, url: absolute("/") },
          offers: { "@type": "Offer", price: finalPrice(course), priceCurrency: course.currency, category: finalPrice(course) ? "Paid" : "Free", url: absolute(enrollHref) },
          hasCourseInstance: { "@type": "CourseInstance", courseMode: course.mode === "Offline" ? "Onsite" : "Online", ...(minutes ? { courseWorkload: `PT${minutes}M` } : {}) },
        }}
      />
    </div>
  );
}
