import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentForm } from "@/components/admin/content-form";
import { PageTitle } from "@/components/admin/page-title";
import { loadChoices, loadSection } from "@/lib/admin-sections";
import { blanks } from "@/lib/blank";
import { getBookSelling } from "@/lib/book-selling";
import { registry } from "@/lib/content-registry";
import { plain } from "@/lib/db";
import { objectIdSchema } from "@/lib/validations/common";

export const metadata: Metadata = { title: "Edit" };

export default async function EditPage({ params }: PageProps<"/jyotish-admin/[section]/[id]">) {
  const { section: slug, id } = await params;
  const section = await loadSection(slug);
  const isNew = id === "new";
  const blank = blanks[section.kind]();
  let values: Record<string, unknown> = { ...blank };
  if (!isNew) {
    if (!objectIdSchema.safeParse(id).success) notFound();
    const saved = await registry[section.kind].model.findById(id).lean();
    if (!saved) notFound();
    const doc = plain<Record<string, unknown>>(saved);
    // Only the fields the form knows. Anything missing in an older record gets its default.
    values = Object.fromEntries(Object.entries(blank).map(([key, value]) => [key, doc[key] ?? value]));
    if (section.kind === "course") values.modules = (values.modules as object[]).map((m) => ({ month: 1, ...m }));
  }
  const [choices, selling] = await Promise.all([loadChoices(section.kind), getBookSelling()]);
  return (
    <>
      <Link href={`/jyotish-admin/${slug}`} className="inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />{section.title}</Link>
      <PageTitle title={isNew ? section.addLabel : String(values.title ?? values.name ?? values.question)} />
      <ContentForm key={id} kind={section.kind} section={slug} id={isNew ? null : id} values={values} choices={choices} selling={selling} />
    </>
  );
}
