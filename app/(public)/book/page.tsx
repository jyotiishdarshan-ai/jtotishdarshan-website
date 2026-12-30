import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookingForm } from "@/components/forms/booking-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPageHeader, getServices, getSettings } from "@/lib/data";
import { formatPrice, whatsappLink } from "@/lib/format";
import { onlinePaymentReady } from "@/lib/razorpay";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("booking");
  return pageMetadata({ title, description: subtitle, path: "/book" });
}

async function Form({ searchParams }: Pick<PageProps<"/book">, "searchParams">) {
  const [{ service }, services, settings] = await Promise.all([searchParams, getServices(), getSettings()]);
  const online = await onlinePaymentReady(settings.payments.mode);
  // A service without a fee is discussed first, so it cannot be booked here.
  const bookable = services.filter((s) => s.price !== null);
  if (!bookable.length)
    return <EmptyState title="Booking opens soon" text="Send us a message and we will help you."><Button asChild variant="cta"><Link href="/contact">Contact us</Link></Button></EmptyState>;
  return (
    <BookingForm
      cards
      services={bookable.map((s) => ({ value: s._id, label: s.title, duration: s.duration, fee: s.price ? formatPrice(s.price, s.currency) : "Free" }))}
      initialService={bookable.find((s) => s.slug === service)?._id ?? (bookable.length === 1 ? bookable[0]._id : undefined)}
      submitLabel={online ? "Continue to payment" : settings.labels.book}
      note={online ? undefined : settings.payments.note}
      whatsapp={whatsappLink(settings.contact.whatsappNumber, settings.contact.whatsappMessage)}
      whatsappLabel={settings.labels.whatsapp}
    />
  );
}

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const { contact, labels, payments } = await getSettings();
  const whatsapp = whatsappLink(contact.whatsappNumber, "Namaste, I have a question before I book a consultation.");
  const steps = [
    (await onlinePaymentReady(payments.mode))
      ? { title: "Send and pay", text: "Fill in the form, confirm your email with a code, then pay the fee online." }
      : { title: "Send your request", text: "Fill in the form and confirm your email with a code. You do not pay anything on this page." },
    { title: "We confirm the time", text: "We call or message you to fix the exact time." },
    { title: "Talk to us", text: "Meet on Google Meet or Zoom, or by WhatsApp or phone call." },
  ];
  return (
    <>
      <PageHeader page="booking" />
      <div className="wrap grid items-start gap-8 pb-20 lg:grid-cols-[1.7fr_1fr] lg:gap-12">
        <Suspense fallback={<Skeleton className="h-[60rem] w-full rounded-xl" />}><Form searchParams={searchParams} /></Suspense>
        <div className="grid gap-6 lg:sticky lg:top-24">
          <section aria-labelledby="booking-steps" className="rounded-xl bg-secondary p-6">
            <h2 id="booking-steps" className="text-2xl">What happens next</h2>
            <ol className="mt-5 grid gap-5">
              {steps.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-gold font-semibold text-gold-text">{i + 1}</span>
                  <div><h3 className="text-lg leading-snug">{step.title}</h3><p className="mt-0.5 text-muted-foreground">{step.text}</p></div>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="booking-help" className="rounded-xl border bg-card p-6">
            <h2 id="booking-help" className="text-2xl">Have a question first?</h2>
            <p className="mt-1 text-muted-foreground">Ask us before you book.</p>
            <Button asChild variant="outline" size="lg" className="mt-5 w-full">
              {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {labels.whatsapp}</a> : <Link href="/contact">Contact us</Link>}
            </Button>
          </section>
        </div>
      </div>
    </>
  );
}
