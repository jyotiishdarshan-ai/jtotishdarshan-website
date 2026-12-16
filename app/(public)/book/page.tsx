import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingForm } from "@/components/forms/booking-form";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getPageHeader, getServices, getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { onlinePaymentReady } from "@/lib/razorpay";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("booking");
  return pageMetadata({ title, description: subtitle, path: "/book" });
}

async function Form({ searchParams }: Pick<PageProps<"/book">, "searchParams">) {
  const [{ service }, services, settings] = await Promise.all([searchParams, getServices(), getSettings()]);
  const online = onlinePaymentReady(settings.payments.mode);
  return (
    <BookingForm
      services={services.filter((s) => s.price !== null).map((s) => ({ value: s._id, label: s.title }))}
      initialService={services.find((s) => s.slug === service)?._id}
      submitLabel={online ? "Continue to payment" : settings.labels.book}
      note={online ? undefined : settings.payments.note}
      whatsapp={whatsappLink(settings.contact.whatsappNumber, settings.contact.whatsappMessage)}
      whatsappLabel={settings.labels.whatsapp}
    />
  );
}

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <div className="mx-auto max-w-3xl pb-20">
      <PageHeader page="booking" />
      <div className="wrap">
        <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}><Form searchParams={searchParams} /></Suspense>
      </div>
    </div>
  );
}
