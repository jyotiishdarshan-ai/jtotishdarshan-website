import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { ContentList } from "@/components/admin/content-list";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { loadSection } from "@/lib/admin-sections";

export const metadata: Metadata = { title: "Content" };

/** Courses, services, blog, categories, testimonials, FAQ and gallery share this list. */
export default async function SectionPage({ params }: PageProps<"/jyotish-admin/[section]">) {
  const { section: slug } = await params;
  const section = await loadSection(slug);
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
