import type { Metadata } from "next";
import {
  BookOpen,
  CalendarClock,
  Check,
  ChevronRight,
  CirclePlay,
  FileText,
  Languages,
  Lock,
  MessageCircleQuestion,
  MonitorPlay,
  Signal,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FaqList, faqJsonLd } from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { KundliChart } from "@/components/shared/kundli-chart";
import { MediaImage } from "@/components/shared/media-image";
import { MonthlyPrice, Price } from "@/components/shared/price";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { TestimonialCard } from "@/components/shared/testimonial-card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  getCourse,
  getCourses,
  getSettings,
  getTestimonials,
  type PublicCourse,
} from "@/lib/data";
import { finalPrice, formatMinutes, percentOff, plural } from "@/lib/format";
import { isEmptyHtml } from "@/lib/html";
import { byMonth, monthPlan, monthSummary } from "@/lib/month-plan";
import { absolute, ogImageUrl, pageMetadata } from "@/lib/seo";

type Props = PageProps<"/courses/[slug]">;

export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.length
    ? courses.map(({ slug }) => ({ slug }))
    : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return { title: "Course not found", robots: { index: false } };
  return pageMetadata({
    title: course.title,
    description: course.shortDescription,
    path: `/courses/${slug}`,
    image: course.banner ?? course.thumbnail,
    seo: course.seo,
  });
}

export default function CoursePage({ params }: Props) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      {params.then(({ slug }) => (
        <CourseDetail slug={slug} />
      ))}
    </Suspense>
  );
}

function Chapters({
  modules,
  slug,
  first = 0,
}: {
  modules: PublicCourse["modules"];
  slug: string;
  /** Chapters before these, so numbering carries on across months. */ first?: number;
}) {
  return modules.map((m, i) => (
    <AccordionItem key={m.key} value={m.key}>
      <AccordionTrigger className="items-center gap-4 hover:no-underline">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-heading text-lg font-semibold text-secondary-foreground"
        >
          {first + i + 1}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-xl font-semibold">
            {m.title}
          </span>
          <span className="font-sans text-sm font-normal text-muted-foreground">
            {[
              plural(m.lessons.length, "lesson"),
              formatMinutes(
                m.lessons.reduce((n, l) => n + l.durationMinutes, 0),
              ),
            ]
              .filter(Boolean)
              .join(", ")}
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <ul className="divide-y">
          {m.lessons.map((l) => {
            const Icon = l.hasVideo ? CirclePlay : FileText;
            return (
              <li
                key={l.key}
                className="flex min-h-12 items-center gap-3 py-2 text-base"
              >
                <Icon
                  className="size-4.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">{l.title}</span>
                {l.isPreview ? (
                  <Link
                    href={`/courses/${slug}/preview/${l.key}`}
                    className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-primary dark:text-gold-text"
                    aria-label={`Free preview: ${l.title}`}
                  >
                    Free preview
                  </Link>
                ) : (
                  <Lock
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-label="Included after enrolling"
                  />
                )}
                <span className="w-14 shrink-0 text-right text-sm text-muted-foreground">
                  {formatMinutes(l.durationMinutes)}
                </span>
              </li>
            );
          })}
        </ul>
      </AccordionContent>
    </AccordionItem>
  ));
}

async function CourseDetail({ slug }: { slug: string }) {
  const [course, { labels, general }, testimonials] = await Promise.all([
    getCourse(slug),
    getSettings(),
    getTestimonials(),
  ]);
  if (!course) notFound();
  const lessons = course.modules.flatMap((m) => m.lessons);
  const minutes = lessons.reduce((n, l) => n + l.durationMinutes, 0);
  const reviews = testimonials.filter((t) => t.course === course._id);
  const image = course.banner ?? course.thumbnail;
  const enrollHref = `/courses/${slug}/enroll`;
  const saving = percentOff(course);
  const plan = monthPlan(course);
  const facts = [
    { icon: Signal, label: "Level", value: course.level },
    { icon: Languages, label: "Language", value: course.language },
    { icon: MonitorPlay, label: "Mode", value: course.mode },
    { icon: CalendarClock, label: "Duration", value: course.duration },
    {
      icon: BookOpen,
      label: "Lessons",
      value: lessons.length ? String(lessons.length) : "",
    },
    { icon: Timer, label: "Lesson time", value: formatMinutes(minutes) },
  ].filter((f) => f.value);
  const askLink = (
    <Link
      href="/contact"
      className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline dark:text-gold-text"
    >
      <MessageCircleQuestion className="size-4.5" aria-hidden="true" /> Ask a
      question first
    </Link>
  );

  return (
    <div className="pb-20 lg:pb-0">
      <div className="bg-deep text-deep-foreground">
        <div className="wrap grid gap-8 py-8 md:py-12 lg:min-h-72 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
          <div>
            <nav aria-label="Breadcrumb" className="mb-5 text-sm">
              <ol className="flex flex-wrap items-center gap-1.5 text-deep-foreground/75">
                <li>
                  <Link
                    href="/courses"
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:text-deep-foreground hover:underline"
                  >
                    Courses
                  </Link>
                </li>
                <li className="flex min-w-0 items-center gap-1.5">
                  <ChevronRight
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span aria-current="page" className="line-clamp-1">
                    {course.title}
                  </span>
                </li>
              </ol>
            </nav>
            {course.category && (
              <p className="font-medium text-deep-gold">
                {course.category.name}
              </p>
            )}
            <h1 className="mt-2 text-4xl leading-[1.08] md:text-5xl">
              {course.title}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-deep-foreground/85">
              {course.shortDescription}
            </p>
            {course.instructor.name && (
              <p className="mt-5">
                Taught by{" "}
                <span className="font-semibold">{course.instructor.name}</span>
              </p>
            )}
            {/* On wide screens the price card shows these. */}
            <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 lg:hidden">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-deep-gold"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <dt className="text-sm text-deep-foreground/75">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
          {image && (
            <div className="relative aspect-16/10 overflow-hidden rounded-xl lg:hidden">
              <MediaImage
                media={image}
                alt={image.alt || ""}
                fill
                eager
                sizes="100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </div>

      <div className="wrap grid gap-12 py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-14 lg:py-16">
        <div className="grid min-w-0 content-start gap-14">
          {course.outcomes.length > 0 && (
            <section>
              <h2 className="text-3xl">What you will learn</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-3 rounded-xl border bg-card p-5 sm:grid-cols-2 sm:p-6">
                {course.outcomes.map((o) => (
                  <li key={o} className="flex gap-3">
                    <Check
                      className="mt-1 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    {o}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!isEmptyHtml(course.description) && (
            <section>
              <h2 className="mb-5 text-3xl">About this course</h2>
              <div
                className="rich-text"
                dangerouslySetInnerHTML={{ __html: course.description }}
              />
            </section>
          )}
          {course.modules.length > 0 && (
            <section>
              <h2 className="text-3xl">Curriculum</h2>
              <p className="mt-1 text-muted-foreground">
                {[
                  plural(course.modules.length, "chapter"),
                  plural(lessons.length, "lesson"),
                  formatMinutes(minutes),
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <Accordion
                type="multiple"
                defaultValue={[course.modules[0].key]}
                className="mt-5 rounded-xl border bg-card px-4 sm:px-5"
              >
                {plan ? (
                  byMonth(course.modules, plan.months).map(
                    ({ month, modules }) => (
                      <div key={month} className="border-b last:border-b-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 pt-5 pb-1">
                          <h3 className="font-sans text-sm font-semibold text-gold-text">
                            Month {month}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {modules.length
                              ? monthSummary(modules, (l) => l.hasVideo)
                              : "Lessons coming soon"}
                          </p>
                        </div>
                        <Chapters
                          modules={modules}
                          slug={slug}
                          first={course.modules.findIndex(
                            (m) => m.month === month,
                          )}
                        />
                      </div>
                    ),
                  )
                ) : (
                  <Chapters modules={course.modules} slug={slug} />
                )}
              </Accordion>
            </section>
          )}
          {course.requirements.length > 0 && (
            <section>
              <h2 className="text-3xl">What you need</h2>
              <ul className="mt-5 list-disc space-y-2 pl-5 marker:text-gold">
                {course.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
          )}
          {course.instructor.name && (
            <section>
              <h2 className="text-3xl">Your teacher</h2>
              <div className="mt-5 flex gap-5">
                {course.instructor.photo && (
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-deep">
                    <MediaImage
                      media={course.instructor.photo}
                      alt={
                        course.instructor.photo.alt || course.instructor.name
                      }
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </span>
                )}
                <div>
                  <h3 className="text-2xl">{course.instructor.name}</h3>
                  {course.instructor.title && (
                    <p className="text-muted-foreground">
                      {course.instructor.title}
                    </p>
                  )}
                  {course.instructor.bio && (
                    <p className="mt-3 whitespace-pre-line">
                      {course.instructor.bio}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}
          {reviews.length > 0 && (
            <section>
              <h2 className="mb-5 text-3xl">Reviews</h2>
              <ul className="grid gap-5 sm:grid-cols-2">
                {reviews.map((r) => (
                  <li key={r._id}>
                    <TestimonialCard item={r} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {course.faqs.length > 0 && (
            <section>
              <h2 className="mb-5 text-3xl">Questions</h2>
              <FaqList items={course.faqs} />
              <JsonLd data={faqJsonLd(course.faqs)} />
            </section>
          )}
          <div className="border-t pt-4 lg:hidden">{askLink}</div>
        </div>

        <aside
          aria-label="Price and enrollment"
          className="hidden h-fit overflow-hidden rounded-xl border bg-card shadow-lg lg:sticky lg:top-24 lg:-mt-56 lg:block"
        >
          <div className="relative aspect-video bg-deep">
            {image ? (
              <MediaImage
                media={image}
                alt={image.alt || ""}
                fill
                eager
                sizes="400px"
                className="object-cover"
              />
            ) : (
              <KundliChart
                animate={false}
                className="absolute inset-0 m-auto h-3/4 text-deep-gold opacity-50"
              />
            )}
          </div>
          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Price course={course} className="font-heading text-4xl" />
                <MonthlyPrice course={course} className="mt-1" />
              </div>
              {saving > 0 && (
                <span className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-gold-foreground">
                  {saving}% off
                </span>
              )}
            </div>
            <Button asChild variant="cta" size="lg" className="mt-5 w-full">
              <Link href={enrollHref}>{labels.enroll}</Link>
            </Button>
            <div className="mt-1 text-center text-sm">{askLink}</div>
            <dl className="mt-3 divide-y border-t">
              {facts.map(({ icon: Icon, label, value }) => (
                <div
                  key={label}
                  className="flex items-start gap-3 py-2.5 text-sm last:pb-0"
                >
                  <Icon
                    className="mt-0.5 size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <dt className="shrink-0 text-muted-foreground">{label}</dt>
                  <dd className="ml-auto text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {/* Thumb-reach enroll bar on phones. The right padding leaves room for the WhatsApp button. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background py-3 pr-22 pl-4 lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <Price course={course} className="text-xl" />
            <MonthlyPrice course={course} className="text-xs" />
          </div>
          <Button asChild variant="cta" size="lg">
            <Link href={enrollHref}>{labels.enroll}</Link>
          </Button>
        </div>
      </div>
      <JsonLd
        data={{
          "@type": "Course",
          name: course.title,
          description: course.shortDescription,
          url: absolute(`/courses/${slug}`),
          image: ogImageUrl(image),
          inLanguage: course.language === "Hindi" ? "hi" : "en",
          provider: {
            "@type": "Organization",
            name: general.siteName,
            url: absolute("/"),
          },
          offers: {
            "@type": "Offer",
            price: finalPrice(course),
            priceCurrency: course.currency,
            category: finalPrice(course) ? "Paid" : "Free",
            url: absolute(enrollHref),
          },
          hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: course.mode === "Offline" ? "Onsite" : "Online",
            ...(minutes ? { courseWorkload: `PT${minutes}M` } : {}),
          },
        }}
      />
    </div>
  );
}
