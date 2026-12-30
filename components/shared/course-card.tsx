import { ArrowRight, BookOpen, Clock, Languages, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { percentOff, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CourseCard as Course } from "@/types";
import { KundliChart } from "./kundli-chart";
import { MediaImage } from "./media-image";
import { MonthlyPrice, Price } from "./price";

type Props = { course: Course; headingLevel?: "h2" | "h3"; /** Picture beside the text, for a list of one or two courses. */ wide?: boolean };

export function CourseCard({ course, headingLevel: Heading = "h3", wide = false }: Props) {
  const saving = percentOff(course);
  const facts = [
    { icon: Languages, text: course.language },
    { icon: MonitorPlay, text: course.mode },
    { icon: BookOpen, text: course.lessonCount ? plural(course.lessonCount, "lesson") : "" },
    { icon: Clock, text: course.duration },
  ].filter((f) => f.text);

  return (
    <article className={cn("group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card transition duration-300 hover:border-gold/60 hover:shadow-lg motion-safe:hover:-translate-y-1", wide && "md:flex-row")}>
      <div className={cn("relative aspect-[16/10] shrink-0 overflow-hidden bg-deep", wide && "md:aspect-auto md:min-h-80 md:w-[45%]")}>
        {course.thumbnail ? (
          <MediaImage
            media={course.thumbnail} fill className="object-cover transition-transform duration-500 group-hover:scale-103"
            sizes={wide ? "(min-width: 768px) 500px, 100vw" : "(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"}
          />
        ) : (
          <KundliChart animate={false} className="absolute inset-0 m-auto h-3/4 text-deep-gold opacity-50" />
        )}
        <span className="absolute top-3 left-3 rounded-full bg-card px-3 py-1 text-xs font-semibold text-card-foreground shadow-sm">{course.level}</span>
        {saving > 0 && <span className="absolute top-3 right-3 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-gold-foreground shadow-sm">{saving}% off</span>}
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col p-5", wide && "md:p-8")}>
        {course.category && <p className="mb-1 text-sm font-medium text-gold-text">{course.category.name}</p>}
        <Heading className={cn("text-2xl leading-tight", wide && "md:text-3xl")}>
          <Link href={`/courses/${course.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring focus-visible:after:ring-inset">{course.title}</Link>
        </Heading>
        <p className="mt-2 line-clamp-3 text-muted-foreground">{course.shortDescription}</p>
        <ul className="mt-4 mb-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {facts.map(({ icon: Icon, text }) => (
            <li key={text} className="flex min-w-0 items-start gap-2"><Icon className="mt-0.5 size-4 shrink-0 text-gold-text" aria-hidden="true" />{text}</li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4">
          <div className="min-w-0"><Price course={course} className="text-xl" /><MonthlyPrice course={course} /></div>
          {/* The title is the real link and covers the whole card. */}
          <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary dark:text-gold-text">
            View course <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}
