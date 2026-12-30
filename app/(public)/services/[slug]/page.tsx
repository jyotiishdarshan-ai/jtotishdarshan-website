import type { Metadata } from "next";
import { Check, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/forms/booking-form";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { FaqList, faqJsonLd } from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { MediaImage } from "@/components/shared/media-image";
import { ScrollToHash } from "@/components/shared/scroll-to-hash";
import { ServiceIcon } from "@/components/shared/service-icon";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { getService, getServices, getSettings } from "@/lib/data";
import { formatPrice, whatsappLink } from "@/lib/format";
import { isEmptyHtml } from "@/lib/html";
import { onlinePaymentReady } from "@/lib/razorpay";
import { absolute, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Props = PageProps<"/services/[slug]">;

/** For a service without a fee, where the visitor asks for details first. */
const ENQUIRY_STEPS = [
  { title: "Send a message", text: "Use this form or WhatsApp. You do not pay anything here." },
  { title: "We get back to you", text: "We tell you about the fee and how it works, and answer your questions." },
  { title: "You decide", text: "Start only when it feels right for you." },
];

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
  const online = (await onlinePaymentReady(settings.payments.mode)) && Boolean(service.price);
  // Without a fee there is nothing to book yet, so the visitor asks for details instead.
  const enquire = service.price === null;
  const actionLabel = enquire ? "Connect for more information" : settings.labels.book;
  const whatsapp = whatsappLink(settings.contact.whatsappNumber, `Namaste, I would like to ${enquire ? "know more about" : "book"}: ${service.title}.`);
  const fee = service.price === null ? "Fee on request" : service.price === 0 ? "Free" : formatPrice(service.price, service.currency);
  const hasDescription = !isEmptyHtml(service.description);
  return (
    <>
      <ScrollToHash />
      <div className="bg-deep text-deep-foreground">
        <div className="wrap grid gap-14 py-8 md:py-12 lg:min-h-72 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <nav aria-label="Breadcrumb" className="mb-5 text-sm">
              <ol className="flex flex-wrap items-center gap-1.5 text-deep-foreground/75">
                <li><Link href="/services" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-deep-foreground hover:underline">Services</Link></li>
                <li className="flex min-w-0 items-center gap-1.5"><ChevronRight className="size-4 shrink-0" aria-hidden="true" /><span aria-current="page" className="line-clamp-1">{service.title}</span></li>
              </ol>
            </nav>
            <h1 className="text-4xl leading-[1.08] md:text-5xl">{service.title}</h1>
            <p className="mt-4 max-w-2xl text-lg text-deep-foreground/85">{service.shortDescription}</p>
            {/* On wide screens the card on the right shows these. */}
            <div className="lg:hidden">
              <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="font-heading text-3xl font-semibold">{fee}</span>
                {service.duration && <span className="flex items-center gap-2 font-medium"><Clock className="size-4.5 text-deep-gold" aria-hidden="true" />{service.duration}</span>}
              </p>
              <div className="mt-5 flex flex-wrap gap-3 max-sm:*:w-full">
                <Button asChild variant="cta" size="lg"><a href="#book">{actionLabel}</a></Button>
                {whatsapp && enquire && <Button asChild variant="onDeep" size="lg"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {settings.labels.whatsapp}</a></Button>}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="wrap grid gap-12 py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-14 lg:py-16">
        <div className="grid min-w-0 content-start gap-12">
          {service.image && <MediaImage media={service.image} alt={service.image.alt || service.title} eager sizes="(min-width: 1024px) 680px, 100vw" className="w-full rounded-xl" />}
          {service.benefits.length > 0 && (
            <section>
              <h2 className="text-3xl">What you get</h2>
              {enquire ? (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                  {service.benefits.map((b) => (
                    <li key={b} className="flex items-center gap-4 rounded-xl border bg-card p-5 font-medium">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold-text/40"><Check className="size-5 text-gold-text" aria-hidden="true" /></span>{b}
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="mt-5 grid gap-x-8 gap-y-3 rounded-xl border bg-card p-5 sm:grid-cols-2 sm:p-6">
                  {service.benefits.map((b) => <li key={b} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-gold-text" aria-hidden="true" />{b}</li>)}
                </ul>
              )}
            </section>
          )}
          {hasDescription && <section><h2 className="mb-5 text-3xl">About this service</h2><div className={cn("rich-text max-w-prose", enquire && "text-lg")} dangerouslySetInnerHTML={{ __html: service.description }} /></section>}
        </div>
        <aside aria-label="Fee and booking" className="hidden h-fit rounded-xl border bg-card p-6 shadow-lg lg:sticky lg:top-24 lg:-mt-56 lg:block">
          <span className="grid size-12 place-items-center rounded-full border border-gold/60"><ServiceIcon name={service.icon} className="size-6 text-gold-text" /></span>
          <p className="mt-5 font-heading text-4xl font-semibold">{fee}</p>
          {service.duration && <p className="mt-2 flex items-center gap-2 text-muted-foreground"><Clock className="size-4 text-gold-text" aria-hidden="true" />{service.duration}</p>}
          {enquire && <p className="mt-2 text-muted-foreground">Tell us what you are looking for and we will share the details.</p>}
          <Button asChild variant="cta" size="lg" className="mt-6 w-full"><a href="#book">{actionLabel}</a></Button>
          {whatsapp && <Button asChild variant="outline" size="lg" className="mt-3 w-full"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {settings.labels.whatsapp}</a></Button>}
        </aside>
      </div>
      <section id="book" className="section scroll-mt-16 border-t bg-secondary/40">
        {enquire ? (
          <div className="wrap grid items-start gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
            <div>
              <h2 className="text-3xl md:text-4xl">{actionLabel}</h2>
              <ol className="mt-8 grid gap-6">
                {ENQUIRY_STEPS.map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-gold-text/60 font-semibold text-gold-text">{i + 1}</span>
                    <div><h3 className="text-xl leading-snug">{step.title}</h3><p className="mt-0.5 text-muted-foreground">{step.text}</p></div>
                  </li>
                ))}
              </ol>
              {whatsapp && <Button asChild variant="outline" size="lg" className="mt-8 max-sm:w-full"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {settings.labels.whatsapp}</a></Button>}
            </div>
            <div className="min-w-0 rounded-xl border bg-card p-5 sm:p-8">
              <EnquiryForm source="service" reference={service.title} subject={service.title} message={`Namaste, I would like to know more about: ${service.title}.`} whatsapp={whatsapp} whatsappLabel={settings.labels.whatsapp} />
            </div>
          </div>
        ) : (
          <div className="wrap max-w-4xl!">
            <h2 className="text-3xl md:text-4xl">{settings.pages.booking.title}</h2>
            <p className="mt-2 mb-8 text-muted-foreground">Choose a day that suits you. We will confirm the exact time with you.</p>
            <div className="rounded-xl border bg-card p-5 sm:p-8">
              <BookingForm services={services.filter((s) => s.price !== null).map((s) => ({ value: s._id, label: s.title }))} initialService={service._id} submitLabel={online ? "Continue to payment" : settings.labels.book} note={online ? undefined : settings.payments.note} whatsapp={whatsapp} whatsappLabel={settings.labels.whatsapp} />
            </div>
          </div>
        )}
      </section>
      {service.faqs.length > 0 && (
        <section className="section"><div className="wrap max-w-3xl!"><h2 className="mb-6 text-3xl">Questions</h2><FaqList items={service.faqs} /></div><JsonLd data={faqJsonLd(service.faqs)} /></section>
      )}
      <JsonLd data={{ "@type": "Service", name: service.title, description: service.shortDescription, url: absolute(`/services/${slug}`), provider: { "@type": "Organization", name: settings.general.siteName }, ...(service.price !== null ? { offers: { "@type": "Offer", price: service.price, priceCurrency: service.currency } } : {}) }} />
    </>
  );
}
