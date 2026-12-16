import { EmptyState } from "@/components/shared/empty-state";
import { getSettings } from "@/lib/data";
import { isEmptyHtml } from "@/lib/html";
import type { SiteSettings } from "@/lib/validations/settings";

export async function LegalPage({ doc, title }: { doc: keyof SiteSettings["legal"]; title: string }) {
  const html = (await getSettings()).legal[doc];
  return (
    <article className="wrap max-w-3xl! pt-12 pb-20 md:pt-18">
      <h1 className="mb-8 text-4xl md:text-5xl">{title}</h1>
      {isEmptyHtml(html) ? <EmptyState title="Not published yet" text="Please contact us if you have a question about this policy." /> : <div className="rich-text" dangerouslySetInnerHTML={{ __html: html }} />}
    </article>
  );
}
