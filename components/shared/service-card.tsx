import { ArrowRight, Check, Clock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import type { Service } from "@/types";
import { MediaImage } from "./media-image";
import { ServiceIcon } from "./service-icon";

/** Enough to compare services side by side. The service page has the full list. */
const MAX_BENEFITS = 4;

export function ServiceCard({ service: s, bookLabel, headingLevel: Heading = "h2" }: { service: Service; bookLabel: string; headingLevel?: "h2" | "h3" }) {
  const href = `/services/${s.slug}`;
  const enquire = s.price === null;
  const more = s.benefits.length - MAX_BENEFITS;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition duration-300 hover:border-gold/60 hover:shadow-lg motion-safe:hover:-translate-y-1">
      {s.image && <div className="relative aspect-[16/9] overflow-hidden bg-deep"><MediaImage media={s.image} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-103" /></div>}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/60 transition-colors duration-300 group-hover:bg-gold/15"><ServiceIcon name={s.icon} className="size-6 text-gold-text" /></span>
          {s.duration && <span className="flex items-center gap-2 text-sm font-medium"><Clock className="size-4 text-gold-text" aria-hidden="true" />{s.duration}</span>}
        </div>
        <Heading className="mt-5 text-2xl leading-tight"><Link href={href} className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">{s.title}</Link></Heading>
        <p className="mt-2 font-heading text-3xl font-semibold">{enquire ? <span className="text-xl text-muted-foreground">Fee on request</span> : s.price === 0 ? "Free" : formatPrice(s.price!, s.currency)}</p>
        <p className="mt-3 text-muted-foreground">{s.shortDescription}</p>
        {s.benefits.length > 0 && (
          <ul className="mt-5 grid gap-2.5 border-t pt-5">
            {s.benefits.slice(0, MAX_BENEFITS).map((b) => <li key={b} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-gold-text" aria-hidden="true" />{b}</li>)}
            {more > 0 && <li className="pl-7 text-sm text-muted-foreground">and {more} more</li>}
          </ul>
        )}
        <div className="mt-auto grid gap-1 pt-7">
          <Button asChild size="lg" variant={enquire ? "outline" : "cta"} className="w-full"><Link href={`${href}#book`} aria-label={`${enquire ? "Ask about it" : bookLabel}: ${s.title}`}>{enquire ? "Ask about it" : bookLabel}</Link></Button>
          <Link href={href} aria-label={`See details: ${s.title}`} className="inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline dark:text-gold-text">See details <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  );
}
