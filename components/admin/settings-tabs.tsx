import { getSettings } from "@/lib/data";
import { getRazorpayStatus } from "@/lib/razorpay-keys";
import { absolute } from "@/lib/seo";
import { requireAdminPage } from "@/lib/session";
import type { SettingsKey } from "@/lib/validations/settings";
import { LinkTabs } from "./link-tabs";
import { PageTitle } from "./page-title";
import { SettingsForm } from "./settings-form";

type Props = { path: string; title: string; intro: string; tabs: [SettingsKey, string][]; wanted: unknown };

export async function SettingsTabs({ path, title, intro, tabs, wanted }: Props) {
  await requireAdminPage();
  const settings = await getSettings();
  const group = tabs.find(([key]) => key === wanted)?.[0] ?? tabs[0][0];
  const razorpay = group === "payments" ? { ...(await getRazorpayStatus()), webhookUrl: absolute("/api/razorpay/webhook") } : undefined;
  return (
    <>
      <PageTitle title={title} intro={intro} />
      {tabs.length > 1 && <LinkTabs label={title} current={group} tabs={tabs.map(([key, label]) => ({ key, label, href: `${path}?tab=${key}` }))} />}
      <SettingsForm key={group} group={group} values={settings[group]} razorpay={razorpay} />
    </>
  );
}
