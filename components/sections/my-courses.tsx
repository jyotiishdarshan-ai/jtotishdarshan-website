import { ArrowRight, CircleCheck, Clock, Play, UserRound } from "lucide-react";
import Link from "next/link";
import { StudentHeader } from "@/components/sections/student-header";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { KundliChart } from "@/components/shared/kundli-chart";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { plural } from "@/lib/format";
import type { MyCourse } from "@/lib/student";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  courses: MyCourse[];
  pending: { id: string; title: string; utr: string }[];
  /** Empty when no WhatsApp number is set. */
  whatsapp: string;
  whatsappLabel: string;
};

/** What the student sees and does next in a course. */
function courseState({ slug, total, done, next, months }: MyCourse) {
  const href = next ? `/learn/${slug}?lesson=${encodeURIComponent(next.key)}` : `/learn/${slug}`;
  if (!total) return { status: "Lessons coming soon", action: "Open course", href };
  if (!next && months) {
    const status = `Month ${months.paid} of ${months.total} done`;
    return months.canPay ? { status, action: `Open month ${months.paid + 1}`, href: `/courses/${slug}/enroll` } : { status, action: "Revise lessons", href };
  }
  if (!next) return { status: "Completed", action: "Revise lessons", href };
  return done ? { status: "In progress", action: "Continue", href } : { status: "Not started", action: "Start course", href };
}

function Thumbnail({ course, sizes, eager }: { course: MyCourse; sizes: string; eager?: boolean }) {
  return course.thumbnail
    ? <MediaImage media={course.thumbnail} alt="" fill eager={eager} sizes={sizes} className="object-cover" />
    : <KundliChart animate={false} className="absolute inset-0 m-auto h-3/4 text-deep-gold opacity-50" />;
}

function CourseProgress({ course, className }: { course: MyCourse; className?: string }) {
  if (!course.total) return <p className={cn("text-sm text-muted-foreground", className)}>We are adding the lessons. Please check back soon.</p>;
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{course.done} of {plural(course.total, "lesson")} done</span>
        <span className="font-semibold">{course.percent}%</span>
      </div>
      <Progress value={course.percent} aria-label={`${course.title}: ${course.percent}% complete`} className="h-2 dark:*:data-[slot=progress-indicator]:bg-gold" />
    </div>
  );
}

/** Links above the card's own link, so it can be pressed separately. */
function OpenMonths({ course: { slug, title, months, next }, className }: { course: MyCourse; className?: string }) {
  if (!months) return null;
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      {months.paid} of {months.total} months open
      {months.canPay && next && <Link href={`/courses/${slug}/enroll`} className="relative z-10 ml-2 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 dark:text-gold-text">Open more<span className="sr-only"> months of {title}</span></Link>}
    </p>
  );
}

/** The one course to carry on with, so the next lesson is a single tap away. */
function FeaturedCourse({ course }: { course: MyCourse }) {
  const { status, action, href } = courseState(course);
  return (
    <article className="overflow-hidden rounded-xl border bg-card shadow-lg md:grid md:grid-cols-[2fr_3fr]">
      <div className="relative aspect-[16/9] overflow-hidden bg-deep md:aspect-auto md:min-h-80"><Thumbnail course={course} eager sizes="(min-width: 768px) 460px, 100vw" /></div>
      <div className="flex min-w-0 flex-col justify-center p-5 sm:p-8">
        <p className="text-sm font-medium text-gold-text">{status}</p>
        <h2 className="mt-1 text-2xl leading-tight md:text-3xl">{course.title}</h2>
        {course.next && <p className="mt-3 text-muted-foreground">{course.done ? "Next lesson" : "First lesson"}: <span className="font-medium text-foreground">{course.next.title}</span></p>}
        {course.months && <OpenMonths course={course} className="mt-1" />}
        <CourseProgress course={course} className="mt-6" />
        <Button asChild variant="cta" size="lg" className="mt-6 w-full sm:w-fit">
          <Link href={href}>{course.next && <Play aria-hidden="true" />}{action}<span className="sr-only">: {course.title}</span></Link>
        </Button>
      </div>
    </article>
  );
}

function SmallCourse({ course }: { course: MyCourse }) {
  const { status, action, href } = courseState(course);
  const complete = course.total > 0 && !course.next && !course.months;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card transition hover:border-gold/60 hover:shadow-lg">
      <div className="relative aspect-[16/9] overflow-hidden bg-deep">
        <Thumbnail course={course} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold text-card-foreground shadow-sm">
          {complete && <CircleCheck className="size-3.5 text-gold-text" aria-hidden="true" />}{status}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-2xl leading-tight">
          <Link href={href} className="outline-none after:absolute after:inset-0 focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring focus-visible:after:ring-inset">{course.title}</Link>
        </h3>
        {course.next && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{course.done ? "Next" : "First"}: {course.next.title}</p>}
        {course.months && <OpenMonths course={course} className="mt-1" />}
        <CourseProgress course={course} className="mt-auto pt-5" />
        {/* The title is the real link and covers the whole card. */}
        <span aria-hidden="true" className="mt-4 inline-flex items-center gap-1.5 border-t pt-4 text-sm font-semibold text-primary dark:text-gold-text">
          {action} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  );
}

export function MyCourses({ name, courses, pending, whatsapp, whatsappLabel }: Props) {
  // Courses come most recently used first.
  const featured = courses.find((c) => c.next && c.done) ?? courses.find((c) => c.next) ?? (courses.length === 1 ? courses[0] : undefined);
  const others = courses.filter((c) => c !== featured);
  const total = courses.reduce((sum, c) => sum + c.total, 0);
  const done = courses.reduce((sum, c) => sum + c.done, 0);
  return (
    <>
      <StudentHeader eyebrow={`Namaste, ${name}`} title="My courses" overlap={Boolean(featured)} text={total > 0 ? `${plural(courses.length, "course")}, ${done} of ${plural(total, "lesson")} done` : undefined}>
        <Button asChild variant="onDeep"><Link href="/account"><UserRound aria-hidden="true" /> My account</Link></Button>
      </StudentHeader>
      <div className={cn("wrap grid gap-12 pb-20", featured ? "-mt-18" : "pt-10")}>
        {featured && <FeaturedCourse course={featured} />}
        {pending.length > 0 && (
          <section aria-labelledby="pending-payments">
            <h2 id="pending-payments" className="text-2xl md:text-3xl">Waiting for confirmation</h2>
            <p className="mt-1 text-muted-foreground">We are checking these payments. Each course opens here once its payment is confirmed.</p>
            <ul className="mt-5 grid gap-3">
              {pending.map((p) => (
                <li key={p.id} className="flex items-start gap-4 rounded-xl border border-gold/60 bg-card p-5">
                  <Clock className="mt-0.5 size-5 shrink-0 text-gold-text" aria-hidden="true" />
                  <div className="min-w-0"><p className="font-medium">{p.title}</p><p className="mt-0.5 text-sm break-all text-muted-foreground">{p.utr ? `UTR ${p.utr}` : "Screenshot sent"}</p></div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {others.length > 0 && (
          <section aria-labelledby="other-courses">
            <h2 id="other-courses" className="text-2xl md:text-3xl">{featured ? "Your other courses" : "Your courses"}</h2>
            <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((c) => <li key={c._id}><SmallCourse course={c} /></li>)}
            </ul>
          </section>
        )}
        {!courses.length && !pending.length && (
          <EmptyState title="You have no courses yet" text="Choose a course to begin. Your lessons and progress will appear here."><Button asChild variant="cta" size="lg"><Link href="/courses">Browse courses</Link></Button></EmptyState>
        )}
        <section aria-labelledby="learn-help" className="flex flex-wrap items-center justify-between gap-5 rounded-xl border bg-secondary p-6">
          <div>
            <h2 id="learn-help" className="text-2xl">Need help with a course?</h2>
            <p className="mt-1 text-muted-foreground">Ask us about a lesson, a payment or your account.</p>
          </div>
          <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:*:w-full">
            <Button asChild variant="outline">
              {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {whatsappLabel}</a> : <Link href="/contact">Contact us</Link>}
            </Button>
            {(courses.length > 0 || pending.length > 0) && <Button asChild variant="outline"><Link href="/courses">Browse more courses</Link></Button>}
          </div>
        </section>
      </div>
    </>
  );
}
