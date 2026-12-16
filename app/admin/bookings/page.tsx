import type { Metadata } from "next";
import { LeadPage } from "@/components/admin/lead-page";

export const metadata: Metadata = { title: "Bookings" };

export default async function Page({ searchParams }: PageProps<"/admin/bookings">) {
  return <LeadPage type="bookings" query={await searchParams} />;
}
