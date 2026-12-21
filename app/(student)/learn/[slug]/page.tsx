import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, CircleCheck, Circle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LessonActions } from "@/components/forms/lesson-actions";
import { ReviewForm } from "@/components/forms/review-form";
import { LessonContent } from "@/components/shared/lesson-content";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatMinutes } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { getEnrolledCourse } from "@/lib/student";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Lessons" };

export default async function LearnPage({ params, searchParams }: PageProps<"/learn/[slug]">) {
  const [{ slug }, { lesson: wanted }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/learn/${slug}`);
  const data = await getEnrolledCourse(user.id, slug);
  if (!data) redirect(`/courses/${slug}`);
  const { course, completed, lastLesson, done, total, percent } = data;

  const lessons = course.modules.flatMap((m) => m.lessons);
  const find = (key: unknown) => lessons.findIndex((l) => l.key === key);
  const index = [find(wanted), find(lastLesson), 0].find((i) => i >= 0)!;
  const lesson = lessons[index];
  const href = (key: string) => `/learn/${slug}?lesson=${key}`;
  const [previous, next] = [lessons[index - 1], lessons[index + 1]];

  const outline = (
    <nav aria-label="Lessons">
      {course.modules.map((m) => (
        <div key={m.key} className="mb-5 last:mb-0">
          <p className="mb-1 font-heading text-lg font-semibold">{m.title}</p>
          <ul>
            {m.lessons.map((l) => {
              const isDone = completed.includes(l.key);
              const Icon = isDone ? CircleCheck : Circle;
              return (
                <li key={l.key}>
                  <Link href={href(l.key)} aria-current={l.key === lesson?.key ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:font-medium")}>
                    <Icon className={cn("size-4.5 shrink-0", isDone ? "text-gold-text" : "text-muted-foreground/60")} aria-label={isDone ? "Done" : "Not done"} />
                    <span className="min-w-0 flex-1">{l.title}</span>
                    <span className="text-xs text-muted-foreground">{formatMinutes(l.durationMinutes)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="wrap grid gap-10 py-8 lg:grid-cols-[1fr_20rem] lg:py-12">
      <div className="min-w-0">
        <Link href="/learn" className="inline-flex min-h-11 items-center gap-2 text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />My courses</Link>
        {lesson ? (
          <>
            <h1 className="mt-1 mb-6 text-3xl md:text-4xl">{lesson.title}</h1>
            <LessonContent lesson={lesson} courseSlug={slug} watermark={[user.name, user.phone || user.email].filter(Boolean).join(" · ")} />
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
              <LessonActions key={lesson.key} courseId={course._id} lessonKey={lesson.key} done={completed.includes(lesson.key)} nextHref={next ? href(next.key) : null} />
              <div className="flex gap-3">
                {previous && <Button asChild variant="outline"><Link href={href(previous.key)}><ArrowLeft /> Previous</Link></Button>}
                {next && <Button asChild variant="outline"><Link href={href(next.key)}>Next <ArrowRight /></Link></Button>}
              </div>
            </div>
            {percent >= 50 && <ReviewForm courseId={course._id} />}
          </>
        ) : (
          <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">Lessons are being added to this course. Please check back soon.</p>
        )}
      </div>
      <aside className="h-fit rounded-xl border bg-card p-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
        <div className="px-3 pb-4">
          <h2 className="text-xl">{course.title}</h2>
          <Progress value={percent} aria-label={`${percent}% complete`} className="mt-3 h-2" />
          <p className="mt-2 text-sm text-muted-foreground">{done} of {total} lessons done</p>
        </div>
        {outline}
      </aside>
    </div>
  );
}
