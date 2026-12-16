import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getPageHeader, getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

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
      <div className="wrap grid gap-12 pb-16 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div>
          <dl className="divide-y border-y">
            {rows.map(({ Icon, label, value, href }) => (
              <div key={label} className="py-4 pl-9">
                <dt className="relative text-sm text-muted-foreground"><Icon className="absolute top-0 -left-9 size-5 text-primary" strokeWidth={1.5} aria-hidden="true" />{label}</dt>
                <dd className="text-lg whitespace-pre-line">{href ? <a href={href} className="inline-flex min-h-11 items-center break-all underline-offset-4 hover:underline">{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
          {whatsapp && <Button asChild size="lg" className="mt-6"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {labels.whatsapp}</a></Button>}
        </div>
        <div className="rounded-xl border bg-card p-5 sm:p-8">
          <h2 className="mb-6 text-2xl">Send a message</h2>
          <EnquiryForm source="contact" whatsapp={whatsapp} whatsappLabel={labels.whatsapp} />
        </div>
      </div>
      {contact.mapUrl && <iframe src={contact.mapUrl} title="Map showing our location" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-96 w-full border-t" />}
    </>
  );
}
