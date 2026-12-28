import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LessonView } from "@/components/sections/lesson-view";
import { requireUser } from "@/lib/session";
import { getEnrolledCourse } from "@/lib/student";

export const metadata: Metadata = { title: "Lessons" };

export default async function LearnPage({ params, searchParams }: PageProps<"/learn/[slug]">) {
  const [{ slug }, { lesson: wanted }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/learn/${slug}`);
  const data = await getEnrolledCourse(user.id, slug);
  if (!data) redirect(`/courses/${slug}`);
  const { lastLesson, ...rest } = data;
  return <LessonView {...rest} wanted={[wanted, lastLesson]} watermark={[user.name, user.phone || user.email].filter(Boolean).join(" · ")} />;
}
