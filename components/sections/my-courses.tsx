import { ArrowRight, CircleCheck, CirclePlay, Clock, Play, UserRound } from "lucide-react";
import Link from "next/link";
import { StudentHeader } from "@/components/sections/student-header";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { KundliChart } from "@/components/shared/kundli-chart";
import { MediaImage } from "@/components/shared/media-image";
import { Button, buttonVariants } from "@/components/ui/button";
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

const isComplete = (c: MyCourse) => c.total > 0 && !c.next && !c.months;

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

function ProgressLine({ done, total, percent, label }: { done: number; total: number; percent: number; label: string }) {
  return (
    <>
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{done} of {plural(total, "lesson")} done</span>
        <span className="font-semibold tabular-nums">{percent}%</span>
      </div>
      <Progress value={percent} aria-label={`${label}: ${percent}% complete`} className="h-2 dark:*:data-[slot=progress-indicator]:bg-gold" />
    </>
  );
}

function CourseProgress({ course, className }: { course: MyCourse; className?: string }) {
  if (!course.total) return <p className={cn("text-sm text-muted-foreground", className)}>We are adding the lessons. Please check back soon.</p>;
  return <div className={className}><ProgressLine {...course} label={course.title} /></div>;
}

/** Links above the row's own link, so it can be pressed separately. */
function OpenMonths({ course: { slug, title, months, next }, className }: { course: MyCourse; className?: string }) {
  if (!months) return null;
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground", className)}>
      <span>{months.paid} of {months.total} months open</span>
      {months.canPay && next && <Link href={`/courses/${slug}/enroll`} className="relative z-10 inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring dark:text-gold-text">Open more<span className="sr-only"> months of {title}</span></Link>}
    </p>
  );
}

/** The one course to carry on with, so the next lesson is a single tap away. */
function FeaturedCourse({ course }: { course: MyCourse }) {
  const { status, action, href } = courseState(course);
  return (
    <article className="grid overflow-hidden rounded-xl border bg-card shadow-lg md:grid-cols-[2fr_3fr]">
      <div className="relative aspect-[16/9] overflow-hidden bg-deep md:aspect-auto md:min-h-72"><Thumbnail course={course} eager sizes="(min-width: 1024px) 320px, (min-width: 768px) 40vw, 100vw" /></div>
      <div className="flex min-w-0 flex-col justify-center p-5 sm:p-7">
        <p className="text-sm font-medium text-gold-text">{course.next && course.done ? "Continue learning" : status}</p>
        <h2 className="mt-1 text-2xl leading-tight md:text-3xl">{course.title}</h2>
        {course.next && <p className="mt-2 text-muted-foreground">{course.done ? "Next lesson" : "First lesson"}: <span className="font-medium text-foreground">{course.next.title}</span></p>}
        <OpenMonths course={course} className="mt-1" />
        <CourseProgress course={course} className="mt-5" />
        <Button asChild variant="cta" size="lg" className="mt-6 w-full sm:w-fit">
          <Link href={href}>{course.next && <Play aria-hidden="true" />}{action}<span className="sr-only">: {course.title}</span></Link>
        </Button>
      </div>
    </article>
  );
}

function CourseRow({ course }: { course: MyCourse }) {
  const { status, action, href } = courseState(course);
  const Icon = isComplete(course) ? CircleCheck : course.total && course.done ? CirclePlay : Clock;
  return (
    <article className="group relative grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-4 rounded-xl border bg-card p-4 transition hover:border-gold/60 hover:shadow-md sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5">
      <div className="relative aspect-square self-start overflow-hidden rounded-lg bg-deep sm:aspect-[4/3] sm:self-center"><Thumbnail course={course} sizes="(min-width: 640px) 160px, 96px" /></div>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-sm font-medium text-gold-text"><Icon className="size-4 shrink-0" aria-hidden="true" />{status}</p>
        <h3 className="mt-1 text-xl leading-tight">
          <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring">{course.title}</Link>
        </h3>
        {course.next && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{course.done ? "Next" : "First"}: {course.next.title}</p>}
        {course.next && <OpenMonths course={course} />}
        <CourseProgress course={course} className="mt-3 max-sm:hidden" />
      </div>
      <CourseProgress course={course} className="col-span-2 sm:hidden" />
      {/* The title is the real link and covers the whole row. */}
      <span aria-hidden="true" className={cn(buttonVariants({ variant: "outline" }), "max-sm:col-span-2 sm:w-42 group-hover:bg-muted")}>{action} <ArrowRight /></span>
    </article>
  );
}

function Totals({ courses }: { courses: MyCourse[] }) {
  const sum = (key: "total" | "done") => courses.reduce((n, c) => n + c[key], 0);
  const [total, done] = [sum("total"), sum("done")];
  const figures = [{ label: "Courses", value: courses.length }, { label: "Completed", value: courses.filter(isComplete).length }];
  return (
    <section aria-labelledby="learn-totals" className="rounded-xl border bg-card p-5 shadow-lg">
      <h2 id="learn-totals" className="text-xl">Your progress</h2>
      <dl className="mt-3 grid grid-cols-2 gap-4">
        {figures.map((f) => <div key={f.label} className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">{f.label}</dt><dd className="text-3xl font-semibold tabular-nums">{f.value}</dd></div>)}
      </dl>
      {total > 0 && <div className="mt-4 border-t pt-4"><ProgressLine done={done} total={total} percent={Math.round((done / total) * 100)} label="All courses" /></div>}
    </section>
  );
}

function PendingPayments({ pending }: Pick<Props, "pending">) {
  return (
    <section aria-labelledby="pending-payments" className="rounded-xl border bg-card p-5">
      <h2 id="pending-payments" className="text-xl">Payments being checked</h2>
      <p className="mt-1 text-sm text-muted-foreground">Your lessons open here once we confirm the payment. You do not need to pay again.</p>
      <ul className="mt-4 divide-y border-t">
        {pending.map((p) => (
          <li key={p.id} className="flex items-start gap-3 py-3 last:pb-0">
            <Clock className="mt-0.5 size-5 shrink-0 text-gold-text" aria-hidden="true" />
            <div className="min-w-0"><p className="font-medium">{p.title}</p><p className="mt-0.5 text-sm break-all text-muted-foreground">{p.utr ? `UTR ${p.utr}` : "Screenshot sent"}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MyCourses({ name, courses, pending, whatsapp, whatsappLabel }: Props) {
  // Courses come most recently used first.
  const featured = courses.find((c) => c.next && c.done) ?? courses.find((c) => c.next) ?? (courses.length === 1 ? courses[0] : undefined);
  const others = courses.filter((c) => c !== featured);
  const aside = pending.length > 0 || courses.length > 1;
  return (
    <>
      <StudentHeader eyebrow={`Namaste, ${name}`} title="My courses" overlap={Boolean(featured)}>
        <Button asChild variant="onDeep"><Link href="/account"><UserRound aria-hidden="true" /> My account</Link></Button>
      </StudentHeader>
      <div className={cn("wrap grid gap-10 pb-20", featured ? "-mt-18" : "pt-10")}>
        {courses.length > 0 ? (
          // The side column comes second in the page, so on a phone payments show before a long list of courses.
          <div className={cn("grid grid-cols-[minmax(0,1fr)] items-start gap-x-6 gap-y-8", aside && "lg:grid-cols-[minmax(0,1fr)_19rem] lg:grid-rows-[auto_1fr]")}>
            {featured && <FeaturedCourse course={featured} />}
            {aside && (
              <div className={cn("grid items-start gap-6 lg:col-start-2 lg:row-start-1", courses.length > 1 && pending.length > 0 && "md:max-lg:grid-cols-2", others.length > 0 && "lg:row-span-2")}>
                {courses.length > 1 && <Totals courses={courses} />}
                {pending.length > 0 && <PendingPayments pending={pending} />}
              </div>
            )}
            {others.length > 0 && (
              <section aria-labelledby="other-courses" className="lg:col-start-1">
                <h2 id="other-courses" className="text-2xl">{featured ? "Your other courses" : "Your courses"}</h2>
                <ul className="mt-4 grid gap-4">
                  {others.map((c) => <li key={c._id}><CourseRow course={c} /></li>)}
                </ul>
              </section>
            )}
          </div>
        ) : pending.length > 0 ? <PendingPayments pending={pending} /> : (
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
