import type { Metadata } from "next";
import { SettingsTabs } from "@/components/admin/settings-tabs";

export const metadata: Metadata = { title: "Settings" };

export default async function Page({ searchParams }: PageProps<"/admin/settings">) {
  return <SettingsTabs path="/admin/settings" title="Settings" intro="Changes go live as soon as you save." wanted={(await searchParams).tab} tabs={[["general", "General"], ["theme", "Theme"], ["contact", "Contact and social"], ["navigation", "Menus"], ["announcement", "Announcement"], ["labels", "Buttons"], ["payments", "Payments"], ["seo", "SEO"]]} />;
}
