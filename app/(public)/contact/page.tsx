import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getPageHeader, getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { mapLink } from "@/lib/validations/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("contact");
  return pageMetadata({ title, description: subtitle, path: "/contact" });
}

export default async function ContactPage() {
  const { contact, labels } = await getSettings();
  const whatsapp = whatsappLink(contact.whatsappNumber, contact.whatsappMessage);
  const rows = [
    { Icon: Phone, label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    { Icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { Icon: MapPin, label: "Address", value: contact.address },
    { Icon: Clock, label: "Hours", value: contact.hours },
  ].filter((r) => r.value);
  return (
    <>
      <PageHeader page="contact" />
      <div className="wrap grid items-start gap-8 pb-20 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
        <div className="grid gap-6">
          {whatsapp && (
            <section aria-labelledby="contact-whatsapp" className="rounded-xl bg-secondary p-6">
              <h2 id="contact-whatsapp" className="text-2xl">Message us on WhatsApp</h2>
              <p className="mt-1 text-muted-foreground">The easiest way to ask a quick question.</p>
              <Button asChild size="lg" className="mt-5 w-full bg-[#0b7a3e] text-white hover:bg-[#096633]"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {labels.whatsapp}</a></Button>
            </section>
          )}
          {rows.length > 0 && (
            <dl className="divide-y rounded-xl border bg-card px-5">
              {rows.map(({ Icon, label, value, href }) => (
                <div key={label} className="grid grid-cols-[2.75rem_1fr] gap-x-4 py-4">
                  <dt className="contents">
                    <span className="row-span-2 grid size-11 place-items-center self-center rounded-full border border-gold/60"><Icon className="size-5 text-gold-text" strokeWidth={1.5} aria-hidden="true" /></span>
                    <span className="text-sm text-muted-foreground">{label}</span>
                  </dt>
                  <dd className="min-w-0 font-medium whitespace-pre-line">{href ? <a href={href} className="-my-1.5 inline-flex min-h-11 items-center break-all underline-offset-4 hover:underline">{value}</a> : value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-muted-foreground">Want a consultation? <Link href="/book" className="font-semibold text-primary underline underline-offset-4 dark:text-gold-text">Choose a day and time</Link> and we will confirm it with you.</p>
        </div>
        <section aria-labelledby="contact-form" className="rounded-xl border bg-card p-5 sm:p-8">
          <h2 id="contact-form" className="text-2xl md:text-3xl">Send a message</h2>
          <p className="mt-1 mb-6 text-muted-foreground">Leave your number and we will get back to you.</p>
          <EnquiryForm source="contact" whatsapp={whatsapp} whatsappLabel={labels.whatsapp} />
        </section>
        {contact.mapUrl && <iframe src={mapLink(contact.mapUrl)} title="Map showing our location" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-96 w-full rounded-xl border lg:col-span-2" />}
      </div>
    </>
  );
}
