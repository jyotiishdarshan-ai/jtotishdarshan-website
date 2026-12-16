import type { Metadata } from "next";
import { SettingsTabs } from "@/components/admin/settings-tabs";

export const metadata: Metadata = { title: "Homepage" };

export default async function Page({ searchParams }: PageProps<"/admin/homepage">) {
  return <SettingsTabs path="/admin/homepage" title="Homepage" intro="Edit each section, switch it on or off, and drag to change the order." wanted={(await searchParams).tab} tabs={[["homepage", "Homepage"]]} />;
}
