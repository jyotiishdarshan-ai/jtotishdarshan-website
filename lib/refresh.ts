import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import type { ContentTag } from "@/lib/data";

/**
 * Makes an admin edit visible on the very next page load. Expiring the tag alone is not enough:
 * the first visit to a detail page could still be answered with the data saved in its prerendered shell.
 */
export function refreshSite(...tags: ContentTag[]) {
  tags.forEach((tag) => updateTag(tag));
  revalidatePath("/", "layout");
}
