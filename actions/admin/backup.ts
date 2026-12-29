"use server";

import { compare } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { adminAction, done, fail, parseInput } from "@/lib/action";
import { BackupError, createBackup, restoreBackup } from "@/lib/backup";
import { allowRequest } from "@/lib/rate-limit";
import { refreshSite } from "@/lib/refresh";
import { assertAdmin } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/common";
import { restoreSchema } from "@/lib/validations/forms";
import { User } from "@/models";

export async function backUpNow() {
  return adminAction(async () => {
    const admin = await assertAdmin();
    try {
      await createBackup("manual", admin.name);
    } catch (error) {
      if (error instanceof BackupError) return fail(error.message);
      throw error;
    }
    revalidatePath("/jyotish-admin/account");
    return done(undefined, "Backup saved");
  });
}

/** Replaces the website's data, so it asks for the password again: an unlocked computer is not enough. */
export async function restoreFrom(backup: string, input: unknown) {
  return adminAction(async () => {
    const admin = await assertAdmin();
    const parsed = parseInput(restoreSchema, input);
    if (!parsed.ok) return parsed;
    const id = objectIdSchema.parse(backup);
    if (!(await allowRequest("restore", admin.id, 8, 900))) return fail("Too many attempts. Please wait 15 minutes.");
    const account = await User.findById(admin.id).select("+passwordHash").lean();
    if (!account || !(await compare(parsed.data.password, account.passwordHash))) return fail("Your password is incorrect.", { password: "Incorrect password" });
    try {
      await restoreBackup(id, admin.name);
    } catch (error) {
      revalidatePath("/jyotish-admin/account"); // the history has a new entry either way
      if (error instanceof BackupError) return fail(error.message);
      throw error;
    }
    refreshSite("settings", "courses", "services", "posts", "categories", "testimonials", "faqs", "gallery", "books");
    return done(undefined, "Restored. The website is updated.");
  });
}
