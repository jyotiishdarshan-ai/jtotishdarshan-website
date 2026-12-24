import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { ContentList } from "@/components/admin/content-list";
import { CourseList } from "@/components/admin/course-list";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { courseRows, loadSection } from "@/lib/admin-sections";

export const metadata: Metadata = { title: "Content" };

/** Courses, services, blog, categories, testimonials, FAQ and gallery share this route. Courses get their own table. */
export default async function SectionPage({ params }: PageProps<"/jyotish-admin/[section]">) {
  const { section: slug } = await params;
  const section = await loadSection(slug);

  if (slug === "courses") {
    const rows = await courseRows();
    return (
      <>
        <PageTitle title={section.title} intro={section.intro}>
          {rows.length > 0 && <Button asChild><Link href="/jyotish-admin/courses/new"><Plus /> {section.addLabel}</Link></Button>}
        </PageTitle>
        <CourseList rows={rows} />
      </>
    );
  }

  const rows = await section.rows();
  return (
    <>
      <PageTitle title={section.title} intro={section.intro}>
        {rows.length > 0 && <Button asChild><Link href={`/jyotish-admin/${slug}/new`}><Plus /> {section.addLabel}</Link></Button>}
      </PageTitle>
      <ContentList kind={section.kind} section={slug} rows={rows} sortable={section.sortable} empty={section.empty} addLabel={section.addLabel} />
    </>
  );
}
