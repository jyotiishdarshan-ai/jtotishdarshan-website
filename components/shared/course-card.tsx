import Link from "next/link";
import { plural } from "@/lib/format";
import type { CourseCard as Course } from "@/types";
import { MediaImage } from "./media-image";
import { Price } from "./price";

export function CourseCard({ course, headingLevel: Heading = "h3" }: { course: Course; headingLevel?: "h2" | "h3" }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-deep">
        {course.thumbnail && (
          <MediaImage media={course.thumbnail} fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-103" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm text-gold-text">{course.level}, {course.language}, {course.mode}</p>
        <Heading className="mt-1 text-2xl leading-tight">
          <Link href={`/courses/${course.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring">{course.title}</Link>
        </Heading>
        <p className="mt-2 line-clamp-3 text-muted-foreground">{course.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <Price course={course} className="text-xl" />
          <p className="text-sm text-muted-foreground">{[plural(course.lessonCount, "lesson"), course.duration].filter(Boolean).join(", ")}</p>
        </div>
      </div>
    </article>
  );
}
