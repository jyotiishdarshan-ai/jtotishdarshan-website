import { Mail } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getSettings } from "@/lib/data";
import { isEmptyHtml, withHeadingIds } from "@/lib/html";
import type { SiteSettings } from "@/lib/validations/settings";

type Doc = keyof SiteSettings["legal"];

const DOCS: Record<Doc, { title: string; label: string; intro: string; href: string }> = {
  privacy: { title: "Privacy Policy", label: "Privacy", intro: "What we do with the details you share with us.", href: "/privacy" },
  terms: { title: "Terms of Service", label: "Terms", intro: "What to know before you book a consultation or join a course.", href: "/terms" },
  refund: { title: "Refund Policy", label: "Refunds", intro: "How to cancel, reschedule or ask about a refund.", href: "/refund-policy" },
};

/** Looks like FilterChip, but goes to another page. */
const chip = "inline-flex min-h-11 items-center rounded-full border bg-card px-5 text-sm font-medium outline-none transition-colors hover:border-gold focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:border-transparent aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground dark:aria-[current=page]:bg-gold dark:aria-[current=page]:text-gold-foreground";

export async function LegalPage({ doc }: { doc: Doc }) {
  const { title, intro } = DOCS[doc];
  const { html, headings } = withHeadingIds((await getSettings()).legal[doc]);
  const hasContents = headings.length > 1;
  return (
    <div className="wrap pt-12 pb-20 md:pt-18">
      <header className="border-b pb-8">
        <h1 className="text-4xl md:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{intro}</p>
        <nav aria-label="Policies" className="mt-6 flex flex-wrap gap-2">
          {(Object.keys(DOCS) as Doc[]).map((key) => <Link key={key} href={DOCS[key].href} aria-current={key === doc ? "page" : undefined} className={chip}>{DOCS[key].label}</Link>)}
        </nav>
      </header>
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[14rem_1fr] lg:gap-16">
        {hasContents && (
          <nav aria-labelledby="legal-contents" className="sticky top-28 max-lg:hidden">
            <h2 id="legal-contents" className="font-sans text-sm font-semibold tracking-normal">On this page</h2>
            <ul className="mt-3 border-l text-sm">
              {headings.map((h) => <li key={h.id}><a href={`#${h.id}`} className="-ml-px block border-l border-transparent py-2 pl-4 text-muted-foreground transition-colors hover:border-gold hover:text-foreground">{h.text}</a></li>)}
            </ul>
          </nav>
        )}
        <div className={hasContents ? "min-w-0 max-w-3xl" : "min-w-0 max-w-3xl lg:col-span-2"}>
          {isEmptyHtml(html) ? <EmptyState title="Not published yet" text="Please contact us if you have a question about this policy." /> : <article className="rich-text text-lg" dangerouslySetInnerHTML={{ __html: html }} />}
          <aside aria-labelledby="legal-help" className="mt-12 flex flex-col items-start justify-between gap-5 rounded-xl bg-secondary p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 id="legal-help" className="text-2xl">Have a question?</h2>
              <p className="mt-1 text-muted-foreground">Write to us if anything here is not clear.</p>
            </div>
            <Button asChild variant="cta" size="lg" className="shrink-0 max-sm:w-full"><Link href="/contact"><Mail aria-hidden="true" /> Contact us</Link></Button>
          </aside>
        </div>
      </div>
    </div>
  );
}
