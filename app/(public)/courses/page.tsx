import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CourseBrowser, CourseGrid } from "@/components/sections/course-browser";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getCategories, getCourses, getPageHeader } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("courses");
  return pageMetadata({ title, description: subtitle, path: "/courses" });
}

export default async function CoursesPage() {
  const [courses, categories] = await Promise.all([getCourses(), getCategories("course")]);
  return (
    <>
      <PageHeader page="courses" />
      <div className="wrap pb-20">
        {courses.length ? (
          <Suspense fallback={<CourseGrid courses={courses} />}>
            <CourseBrowser courses={courses} categories={categories.map(({ slug, name }) => ({ slug, name }))} />
          </Suspense>
        ) : (
          <EmptyState title="The first course is on its way" text="Tell us what you would like to learn and we will let you know when it opens."><Button asChild><Link href="/contact">Contact us</Link></Button></EmptyState>
        )}
      </div>
    </>
  );
}
