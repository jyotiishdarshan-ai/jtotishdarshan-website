"use server";

import { refreshSite } from "@/lib/refresh";
import { after } from "next/server";
import type { ZodType } from "zod";
import { adminAction, done, fail, parseInput } from "@/lib/action";
import { connectDB } from "@/lib/db";
import { cleanHtml } from "@/lib/html";
import { deleteOrphans } from "@/lib/media-cleanup";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { settingsSchemas, type SettingsKey, type SiteSettings } from "@/lib/validations/settings";
import { SiteSettingsModel } from "@/models";

export async function saveSettings(group: SettingsKey, input: unknown) {
  return adminAction(async () => {
    if (!Object.hasOwn(settingsSchemas, group)) return fail("Unknown settings group.");
    const parsed = parseInput(settingsSchemas[group] as ZodType<SiteSettings[SettingsKey]>, input);
    if (!parsed.ok) return parsed;
    let data: unknown = parsed.data;
    if (group === "legal") data = Object.fromEntries(Object.entries(data as SiteSettings["legal"]).map(([k, v]) => [k, cleanHtml(v)]));
    if (group === "about") data = { ...(data as SiteSettings["about"]), bio: cleanHtml((data as SiteSettings["about"]).bio) };
    if (group === "payments" && (data as SiteSettings["payments"]).mode === "razorpay" && !isRazorpayConfigured())
      return fail("Add the Razorpay keys to the environment variables first, then switch to online payment.");

    await connectDB();
    const before = await SiteSettingsModel.findOneAndUpdate({ key: "site" }, { $set: { [group]: data } }, { upsert: true }).lean();
    refreshSite("settings");
    after(() => deleteOrphans(before?.[group], data));
    return done(undefined, "Saved. The website is updated.");
  });
}
