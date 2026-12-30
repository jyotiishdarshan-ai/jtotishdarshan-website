import type { Metadata } from "next";
import Link from "next/link";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ServiceCard } from "@/components/shared/service-card";
import { Button } from "@/components/ui/button";
import { getPageHeader, getServices, getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("services");
  return pageMetadata({ title, description: subtitle, path: "/services" });
}

/** What the booking form really asks for, and what happens after it. */
const STEPS = [
  { title: "Send your request", text: "Choose a day and time that suit you, and share your birth details." },
  { title: "We confirm the time", text: "We contact you to fix the time of your consultation." },
  { title: "Talk to us", text: "Meet on Google Meet or Zoom, or by WhatsApp or phone call." },
];

export default async function ServicesPage() {
  const [services, { labels, contact }] = await Promise.all([getServices(), getSettings()]);
  const whatsapp = whatsappLink(contact.whatsappNumber, "Namaste, please help me choose the right service.");
  return (
    <>
      <PageHeader page="services" />
      <div className="wrap pb-20">
        {services.length ? (
          <>
            <ul className={cn("reveal-items grid gap-6 sm:grid-cols-2", services.length === 1 && "max-w-xl sm:grid-cols-1", services.length > 2 && services.length !== 4 && "lg:grid-cols-3")}>
              {services.map((s) => <li key={s._id}><ServiceCard service={s} bookLabel={labels.book} /></li>)}
            </ul>
            {services.some((s) => s.price !== null) && (
              <section aria-labelledby="how-it-works" className="mt-16 md:mt-20">
                <h2 id="how-it-works" className="text-3xl md:text-4xl">How a consultation works</h2>
                <ol className="reveal-items mt-7 grid gap-7 md:grid-cols-3 md:gap-10">
                  {STEPS.map((step, i) => (
                    <li key={step.title} className="flex gap-4 md:border-t md:border-gold/60 md:pt-6">
                      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-gold font-semibold text-gold-text">{i + 1}</span>
                      <div><h3 className="text-xl">{step.title}</h3><p className="mt-1 text-muted-foreground">{step.text}</p></div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <aside aria-labelledby="service-help" className="mt-16 flex flex-col items-start justify-between gap-5 rounded-xl bg-secondary p-6 sm:p-8 md:flex-row md:items-center">
              <div>
                <h2 id="service-help" className="text-2xl">Not sure which one you need?</h2>
                <p className="mt-1 text-muted-foreground">Tell us your question in a line or two. We will help you choose.</p>
              </div>
              <Button asChild variant="outline" size="lg" className="max-md:w-full">
                {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {labels.whatsapp}</a> : <Link href="/contact">Ask us</Link>}
              </Button>
            </aside>
          </>
        ) : (
          <EmptyState title="Services are being added" text="Please check back soon, or send us your question."><Button asChild variant="cta"><Link href="/contact">Contact us</Link></Button></EmptyState>
        )}
      </div>
    </>
  );
}
