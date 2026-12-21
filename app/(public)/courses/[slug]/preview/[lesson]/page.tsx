import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonContent } from "@/components/shared/lesson-content";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { getPreviewLesson, getSettings } from "@/lib/data";

type Props = PageProps<"/courses/[slug]/preview/[lesson]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lesson } = await params;
  const found = await getPreviewLesson(slug, lesson);
  return { title: found ? `${found.lesson.title} (free preview)` : "Lesson not found", robots: { index: false } };
}

export default function PreviewPage({ params }: Props) {
  return <Suspense fallback={<DetailSkeleton />}>{params.then((p) => <Preview slug={p.slug} lessonKey={p.lesson} />)}</Suspense>;
}

async function Preview({ slug, lessonKey }: { slug: string; lessonKey: string }) {
  const [found, { labels }] = await Promise.all([getPreviewLesson(slug, lessonKey), getSettings()]);
  if (!found) notFound();
  return (
    <div className="wrap max-w-4xl! py-10 md:py-14">
      <Link href={`/courses/${slug}`} className="inline-flex min-h-11 items-center gap-2 text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />{found.courseTitle}</Link>
      <h1 className="mt-2 mb-8 text-4xl md:text-5xl">{found.lesson.title}</h1>
      <LessonContent lesson={found.lesson} courseSlug={slug} />
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-secondary p-6">
        <p className="font-heading text-2xl font-semibold">Continue with the full course</p>
        <Button asChild size="lg"><Link href={`/courses/${slug}/enroll`}>{labels.enroll}</Link></Button>
      </div>
    </div>
  );
}
