import type { Metadata } from "next";
import { Check } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/forms/booking-form";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { FaqList, faqJsonLd } from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { MediaImage } from "@/components/shared/media-image";
import { ServiceIcon } from "@/components/shared/service-icon";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { getService, getServices, getSettings } from "@/lib/data";
import { formatPrice, whatsappLink } from "@/lib/format";
import { isEmptyHtml } from "@/lib/html";
import { onlinePaymentReady } from "@/lib/razorpay";
import { absolute, pageMetadata } from "@/lib/seo";

type Props = PageProps<"/services/[slug]">;

export async function generateStaticParams() {
  const services = await getServices();
  return services.length ? services.map(({ slug }) => ({ slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) return { title: "Service not found", robots: { index: false } };
  return pageMetadata({ title: service.title, description: service.shortDescription, path: `/services/${slug}`, image: service.image, seo: service.seo });
}

export default function ServicePage({ params }: Props) {
  return <Suspense fallback={<DetailSkeleton />}>{params.then(({ slug }) => <ServiceDetail slug={slug} />)}</Suspense>;
}

async function ServiceDetail({ slug }: { slug: string }) {
  const [service, services, settings] = await Promise.all([getService(slug), getServices(), getSettings()]);
  if (!service) notFound();
  const online = onlinePaymentReady(settings.payments.mode) && Boolean(service.price);
  // Without a fee there is nothing to book yet, so the visitor asks for details instead.
  const enquire = service.price === null;
  const actionLabel = enquire ? "Connect for more information" : settings.labels.book;
  const whatsapp = whatsappLink(settings.contact.whatsappNumber, `Namaste, I would like to ${enquire ? "know more about" : "book"}: ${service.title}.`);
  return (
    <>
      <div className="wrap grid gap-10 pt-12 pb-16 md:pt-18 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <div>
          <ServiceIcon name={service.icon} className="size-11 text-primary" />
          <h1 className="mt-4 text-4xl md:text-5xl">{service.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{service.shortDescription}</p>
          {(service.price !== null || service.duration) && <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-y py-5">
            {service.price !== null && <div><dt className="text-sm text-muted-foreground">Fee</dt><dd className="font-heading text-2xl font-semibold">{service.price === 0 ? "Free" : formatPrice(service.price, service.currency)}</dd></div>}
            {service.duration && <div><dt className="text-sm text-muted-foreground">Length</dt><dd className="font-heading text-2xl font-semibold">{service.duration}</dd></div>}
          </dl>}
          <Button asChild size="lg" className="mt-6 lg:hidden"><a href="#book">{actionLabel}</a></Button>
          {service.image && <MediaImage media={service.image} alt={service.image.alt || service.title} eager sizes="(min-width: 1024px) 680px, 100vw" className="mt-8 w-full rounded-xl" />}
          {!isEmptyHtml(service.description) && <div className="rich-text mt-8 max-w-prose" dangerouslySetInnerHTML={{ __html: service.description }} />}
        </div>
        {service.benefits.length > 0 && (
          <aside className="h-fit rounded-xl bg-secondary p-6 lg:sticky lg:top-24">
            <h2 className="text-2xl">What you get</h2>
            <ul className="mt-4 grid gap-3">
              {service.benefits.map((b) => <li key={b} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-gold-text" aria-hidden="true" />{b}</li>)}
            </ul>
            <Button asChild size="lg" className="mt-6 hidden w-full lg:inline-flex"><a href="#book">{actionLabel}</a></Button>
          </aside>
        )}
      </div>
      <section id="book" className="section scroll-mt-16 border-t bg-secondary/40">
        <div className="wrap max-w-3xl!">
          <h2 className="mb-8 text-3xl md:text-4xl">{enquire ? actionLabel : settings.pages.booking.title}</h2>
          {enquire ? (
            <>
              {whatsapp && <Button asChild size="lg" className="mb-8"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {settings.labels.whatsapp}</a></Button>}
              <EnquiryForm source="service" reference={service.title} subject={service.title} whatsapp={whatsapp} whatsappLabel={settings.labels.whatsapp} />
            </>
          ) : (
            <BookingForm services={services.filter((s) => s.price !== null).map((s) => ({ value: s._id, label: s.title }))} initialService={service._id} submitLabel={online ? "Continue to payment" : settings.labels.book} note={online ? undefined : settings.payments.note} whatsapp={whatsapp} whatsappLabel={settings.labels.whatsapp} />
          )}
        </div>
      </section>
      {service.faqs.length > 0 && (
        <section className="section"><div className="wrap max-w-3xl!"><h2 className="mb-6 text-3xl">Questions</h2><FaqList items={service.faqs} /></div><JsonLd data={faqJsonLd(service.faqs)} /></section>
      )}
      <JsonLd data={{ "@type": "Service", name: service.title, description: service.shortDescription, url: absolute(`/services/${slug}`), provider: { "@type": "Organization", name: settings.general.siteName }, ...(service.price !== null ? { offers: { "@type": "Offer", price: service.price, priceCurrency: service.currency } } : {}) }} />
    </>
  );
}
