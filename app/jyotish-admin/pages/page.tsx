import type { Metadata } from "next";
import { SettingsTabs } from "@/components/admin/settings-tabs";

export const metadata: Metadata = { title: "Pages" };

export default async function Page({ searchParams }: PageProps<"/jyotish-admin/pages">) {
  return <SettingsTabs path="/jyotish-admin/pages" title="Pages" intro="The About profile, headings on every page, and your policies." wanted={(await searchParams).tab} tabs={[["about", "About"], ["pages", "Page headings"], ["legal", "Policies"]]} />;
}
