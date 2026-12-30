"use server";

import { refreshSite } from "@/lib/refresh";
import { after } from "next/server";
import type { ZodType } from "zod";
import { adminAction, done, fail, parseInput } from "@/lib/action";
import { connectDB } from "@/lib/db";
import { cleanHtml } from "@/lib/html";
import { deleteOrphans } from "@/lib/media-cleanup";
import { testRazorpayKeys } from "@/lib/razorpay";
import { deleteRazorpayKeys, getRazorpayKeys, storeRazorpayKeys } from "@/lib/razorpay-keys";
import { razorpayKeysSchema, settingsSchemas, type SettingsKey, type SiteSettings } from "@/lib/validations/settings";
import { SiteSettingsModel } from "@/models";

export async function saveSettings(group: SettingsKey, input: unknown) {
  return adminAction(async () => {
    if (!Object.hasOwn(settingsSchemas, group)) return fail("Unknown settings group.");
    const parsed = parseInput(settingsSchemas[group] as ZodType<SiteSettings[SettingsKey]>, input);
    if (!parsed.ok) return parsed;
    let data: unknown = parsed.data;
    if (group === "legal") data = Object.fromEntries(Object.entries(data as SiteSettings["legal"]).map(([k, v]) => [k, cleanHtml(v)]));
    if (group === "about") data = { ...(data as SiteSettings["about"]), bio: cleanHtml((data as SiteSettings["about"]).bio) };
    if (group === "payments") {
      const { mode, bookMode } = data as SiteSettings["payments"];
      if ((mode === "razorpay" || bookMode === "razorpay") && !(await getRazorpayKeys())) return fail("Connect Razorpay first: add your keys below, then save.");
    }

    await connectDB();
    const before = await SiteSettingsModel.findOneAndUpdate({ key: "site" }, { $set: { [group]: data } }, { upsert: true }).lean();
    refreshSite("settings");
    after(() => deleteOrphans(before?.[group], data));
    return done(undefined, "Saved. The website is updated.");
  });
}

/** Tries the keys with Razorpay before saving them, so a typing mistake never reaches a buyer. */
export async function saveRazorpayKeys(input: unknown) {
  return adminAction(async () => {
    const parsed = parseInput(razorpayKeysSchema, input);
    if (!parsed.ok) return parsed;
    const result = await testRazorpayKeys(parsed.data.keyId, parsed.data.keySecret);
    if (result === "refused") return fail("Razorpay did not accept these keys. Copy both again from the Razorpay dashboard.", { keySecret: "This secret does not belong to the key ID" });
    if (result === "unreachable") return fail("We could not reach Razorpay to check the keys. Nothing was saved. Please try again.");
    await storeRazorpayKeys(parsed.data);
    refreshSite("settings");
    return done(undefined, "Razorpay is connected");
  });
}

export async function removeRazorpayKeys() {
  return adminAction(async () => {
    await deleteRazorpayKeys();
    refreshSite("settings");
    return done(undefined, "The saved keys were removed");
  });
}
