import type { Metadata } from "next";
import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { BookList } from "@/components/admin/book-list";
import { ContentList } from "@/components/admin/content-list";
import { CourseList } from "@/components/admin/course-list";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { bookRows, courseRows, loadSection } from "@/lib/admin-sections";
import { getBookSelling } from "@/lib/book-selling";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Content" };

/** Courses, services, blog, categories, testimonials, FAQ and gallery share this route. Courses and books get their own lists. */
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

  if (slug === "books") {
    const [{ homepage }, selling] = await Promise.all([getSettings(), getBookSelling()]);
    const rows = await bookRows(selling);
    const shelf = homepage.sections.find((s) => s.type === "books" && s.visible);
    return (
      <>
        <PageTitle title={section.title} intro={section.intro}>
          {shelf && rows.some((r) => r.visible) && <Button asChild variant="outline"><a href="/#books" target="_blank" rel="noreferrer"><ExternalLink /> View on website</a></Button>}
          {rows.length > 0 && <Button asChild><Link href="/jyotish-admin/books/new"><Plus /> {section.addLabel}</Link></Button>}
        </PageTitle>
        <BookList rows={rows} limit={shelf ? shelf.limit : null} mode={selling.mode} />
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
