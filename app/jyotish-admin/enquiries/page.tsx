import type { Metadata } from "next";
import { LeadPage } from "@/components/admin/lead-page";

export const metadata: Metadata = { title: "Enquiries" };

export default async function Page({ searchParams }: PageProps<"/jyotish-admin/enquiries">) {
  return <LeadPage type="enquiries" query={await searchParams} />;
}
