import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ServiceIcon } from "@/components/shared/service-icon";
import { Button } from "@/components/ui/button";
import { getPageHeader, getServices, getSettings } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("services");
  return pageMetadata({ title, description: subtitle, path: "/services" });
}

export default async function ServicesPage() {
  const [services, { labels }] = await Promise.all([getServices(), getSettings()]);
  return (
    <>
      <PageHeader page="services" />
      <div className="wrap pb-20">
        {services.length ? (
          <ul className="border-t">
            {services.map((s) => (
              <li key={s._id} className="grid gap-x-10 gap-y-5 border-b py-8 md:grid-cols-[1fr_auto] md:items-center">
                <div className="flex gap-5">
                  <ServiceIcon name={s.icon} className="mt-1 size-9 shrink-0 text-primary" />
                  <div>
                    <h2 className="text-2xl md:text-3xl"><Link href={`/services/${s.slug}`} className="underline-offset-4 hover:text-primary hover:underline">{s.title}</Link></h2>
                    <p className="mt-2 max-w-xl text-muted-foreground">{s.shortDescription}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pl-14 md:pl-0">
                  <p>
                    {s.price !== null && <span className="block font-heading text-2xl font-semibold">{formatPrice(s.price, s.currency)}</span>}
                    {s.duration && <span className="text-sm text-muted-foreground">{s.duration}</span>}
                  </p>
                  <Button asChild><Link href={`/services/${s.slug}#book`} aria-label={`${s.price === null ? "Get details" : labels.book}: ${s.title}`}>{s.price === null ? "Get details" : labels.book}</Link></Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Services are being added" text="Please check back soon, or send us your question."><Button asChild><Link href="/contact">Contact us</Link></Button></EmptyState>
        )}
      </div>
    </>
  );
}
