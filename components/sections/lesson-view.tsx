import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Circle, CircleCheck, ListVideo, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LessonActions } from "@/components/forms/lesson-actions";
import { ReviewForm } from "@/components/forms/review-form";
import { EmptyState } from "@/components/shared/empty-state";
import { LessonContent } from "@/components/shared/lesson-content";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatMinutes, formatPrice, plural } from "@/lib/format";
import { monthOf } from "@/lib/month-plan";
import type { LockedMonth } from "@/lib/student";
import type { CourseModule } from "@/lib/validations/content";
import { cn } from "@/lib/utils";

type Props = {
  course: { _id: string; slug: string; title: string; modules: CourseModule[]; monthlyPlan?: boolean };
  /** Months not paid for yet: titles only. */
  locked: LockedMonth[];
  /** The month to pay for next, or null when everything is open. */
  nextMonth: { month: number; price: number; currency: string; canPay: boolean } | null;
  completed: string[];
  done: number;
  total: number;
  percent: number;
  /** The lesson asked for in the address, and the last one marked, in that order of preference. */
  wanted: unknown[];
  watermark: string;
};

const summary = "flex list-none items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden";

function OpenNextMonth({ slug, next, className }: { slug: string; next: NonNullable<Props["nextMonth"]>; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gold/60 bg-card p-5", className)}>
      <div>
        <p className="font-medium">Month {next.month} is not open yet</p>
        <p className="mt-0.5 text-muted-foreground">{next.canPay ? `Pay ${formatPrice(next.price, next.currency)} to open its lessons.` : "Please message us to open it."}</p>
      </div>
      {next.canPay && <Button asChild variant="cta"><Link href={`/courses/${slug}/enroll`}>Open month {next.month}</Link></Button>}
    </div>
  );
}

export function LessonView({ course, locked, nextMonth, completed, done, total, percent, wanted, watermark }: Props) {
  const lessons = course.modules.flatMap((m) => m.lessons);
  const index = Math.max(0, ...wanted.map((key) => lessons.findIndex((l) => l.key === key)).filter((i) => i >= 0).slice(0, 1));
  const lesson = lessons[index];
  const [previous, next] = [lessons[index - 1], lessons[index + 1]];
  const section = course.modules.find((m) => m.lessons.some((l) => l.key === lesson?.key));
  const isDone = Boolean(lesson) && completed.includes(lesson.key);
  const href = (key: string) => `/learn/${course.slug}?lesson=${encodeURIComponent(key)}`;

  const outline: ReactNode = (
    <nav aria-label="Lessons" className="grid gap-1">
      {course.modules.map((m) => (
        <details key={m.key} open={m === section} className="group/module border-t pt-1 first:border-t-0 first:pt-0">
          <summary className={cn(summary, "min-h-12 px-3 py-2 hover:bg-muted")}>
            <span className="min-w-0 flex-1">
              {course.monthlyPlan && <span className="block text-xs font-medium text-gold-text">Month {monthOf(m)}</span>}
              <span className="block font-heading text-lg leading-snug font-semibold">{m.title}</span>
              <span className="text-xs text-muted-foreground">{m.lessons.filter((l) => completed.includes(l.key)).length} of {plural(m.lessons.length, "lesson")} done</span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/module:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="py-1">
            {m.lessons.map((l) => {
              const complete = completed.includes(l.key);
              const Icon = complete ? CircleCheck : Circle;
              return (
                <li key={l.key}>
                  <Link href={href(l.key)} aria-current={l.key === lesson?.key ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:bg-secondary aria-[current=page]:font-medium">
                    <Icon className={cn("size-4.5 shrink-0", complete ? "text-gold-text" : "text-muted-foreground/60")} role="img" aria-label={complete ? "Done" : "Not done"} />
                    <span className="min-w-0 flex-1">{l.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatMinutes(l.durationMinutes)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
      {locked.map(({ month, modules }) => (
        <details key={month} className="group/module border-t pt-1">
          <summary className={cn(summary, "min-h-12 px-3 py-2 hover:bg-muted")}>
            <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-lg leading-snug font-semibold">Month {month}</span>
              <span className="text-xs text-muted-foreground">Not open yet, {plural(modules.reduce((n, m) => n + m.lessons.length, 0), "lesson")}</span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/module:rotate-180" aria-hidden="true" />
          </summary>
          {modules.map((m) => (
            <div key={m.key} className="px-3 py-2 text-muted-foreground">
              <p className="text-sm font-medium">{m.title}</p>
              <ul className="mt-1 text-sm">{m.lessons.map((l) => <li key={l.key} className="flex gap-3 py-1"><span className="min-w-0 flex-1">{l.title}</span><span className="shrink-0 text-xs">{formatMinutes(l.durationMinutes)}</span></li>)}</ul>
            </div>
          ))}
        </details>
      ))}
      {nextMonth?.canPay && <Button asChild variant="outline" className="mt-3 w-full"><Link href={`/courses/${course.slug}/enroll`}>Open month {nextMonth.month}</Link></Button>}
    </nav>
  );

  return (
    <>
      <div className="bg-deep text-deep-foreground">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-4">
          <nav aria-label="Breadcrumb" className="min-w-0 text-sm">
            <ol className="flex items-center gap-1.5 text-deep-foreground/80">
              <li className="shrink-0"><Link href="/learn" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-deep-foreground hover:underline">My courses</Link></li>
              <li className="flex min-w-0 items-center gap-1.5"><ChevronRight className="size-4 shrink-0" aria-hidden="true" /><span className="line-clamp-1 font-medium text-deep-foreground">{course.title}</span></li>
            </ol>
          </nav>
          {total > 0 && (
            <div className="w-full sm:w-64">
              <p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="text-deep-foreground/85">{done} of {plural(total, "lesson")} done</span><span className="font-semibold">{percent}%</span></p>
              <Progress value={percent} aria-label={`${course.title}: ${percent}% complete`} className="h-2 bg-deep-foreground/20 *:data-[slot=progress-indicator]:bg-deep-gold" />
            </div>
          )}
        </div>
      </div>
      {lesson ? (
        <div className="wrap grid gap-8 py-6 pb-20 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10 lg:py-10 lg:pb-20">
          <div className="min-w-0">
            {/* On wide screens the list sits on the right. It closes again when another lesson opens. */}
            <details key={lesson.key} className="group/list mb-6 rounded-xl border bg-card lg:hidden">
              <summary className={cn(summary, "min-h-12 px-4 py-2 font-medium")}>
                <ListVideo className="size-5 shrink-0 text-gold-text" aria-hidden="true" /><span className="flex-1">All lessons</span>
                <ChevronDown className="size-4 shrink-0 transition-transform group-open/list:rotate-180" aria-hidden="true" />
              </summary>
              <div className="border-t p-2">{outline}</div>
            </details>
            <p className="text-sm font-medium text-gold-text">{[section?.title, `Lesson ${index + 1} of ${lessons.length}`, formatMinutes(lesson.durationMinutes)].filter(Boolean).join(" · ")}</p>
            <h1 className="mt-1 mb-6 text-3xl md:text-4xl">{lesson.title}</h1>
            <LessonContent lesson={lesson} courseSlug={course.slug} watermark={watermark} />
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
              <LessonActions key={lesson.key} courseId={course._id} lessonKey={lesson.key} done={isDone} nextHref={next ? href(next.key) : null} />
              {(previous || next) && (
                <div className="flex gap-3 max-sm:w-full max-sm:*:flex-1">
                  {previous && <Button asChild variant="outline"><Link href={href(previous.key)}><ArrowLeft aria-hidden="true" /> Previous</Link></Button>}
                  {next && <Button asChild variant={isDone ? "cta" : "outline"}><Link href={href(next.key)}>Next <ArrowRight aria-hidden="true" /></Link></Button>}
                </div>
              )}
            </div>
            {nextMonth && !next && <OpenNextMonth slug={course.slug} next={nextMonth} className="mt-8" />}
            {done === total && !nextMonth && (
              <div className="mt-8 flex items-start gap-4 rounded-xl border border-gold/60 bg-card p-5">
                <CircleCheck className="mt-0.5 size-6 shrink-0 text-gold-text" aria-hidden="true" />
                <div><p className="font-medium">You have finished every lesson in this course.</p><p className="mt-0.5 text-muted-foreground">You can come back and revise them here.</p></div>
              </div>
            )}
            {percent >= 50 && <ReviewForm courseId={course._id} />}
          </div>
          <aside aria-label="Course lessons" className="hidden h-fit rounded-xl border bg-card p-3 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
            <h2 className="px-3 pt-2 pb-3 text-xl">Course lessons</h2>
            {outline}
          </aside>
        </div>
      ) : (
        <div className="wrap py-10 pb-20">
          <EmptyState title="Lessons are coming soon" text="We are adding lessons to this course. Please check back soon."><Button asChild variant="outline"><Link href="/learn">Back to My courses</Link></Button></EmptyState>
          {nextMonth && <OpenNextMonth slug={course.slug} next={nextMonth} className="mt-8" />}
        </div>
      )}
    </>
  );
}
