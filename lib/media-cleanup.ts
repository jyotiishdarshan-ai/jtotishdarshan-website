import "server-only";
import { cloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import type { Media } from "@/lib/validations/common";
import { BlogPost, Book, Course, GalleryItem, Service, SiteSettingsModel, Testimonial } from "@/models";

/** Finds every Cloudinary file inside a document, however deeply it is nested. */
export function collectMedia(value: unknown, found = new Map<string, Media>()): Map<string, Media> {
  if (Array.isArray(value)) value.forEach((v) => collectMedia(v, found));
  else if (value && typeof value === "object") {
    const m = value as Partial<Media>;
    if (typeof m.publicId === "string" && typeof m.url === "string") {
      if (m.publicId) found.set(m.publicId, m as Media);
    } else Object.values(value).forEach((v) => collectMedia(v, found));
  }
  return found;
}

/** The given ids that saved content still points at, including images inside rich text. */
export async function findUsedIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const docs = await Promise.all([
    Course.find().lean(), Service.find().lean(), BlogPost.find().lean(), GalleryItem.find().lean(), Book.find().lean(), Testimonial.find().lean(), SiteSettingsModel.find().lean(),
  ]);
  const text = JSON.stringify(docs);
  return new Set(ids.filter((id) => text.includes(id)));
}

/** Deletes files that a save or delete left behind. Files shared with other content are kept. */
export async function deleteOrphans(before: unknown, after: unknown) {
  if (!isCloudinaryConfigured()) return;
  const old = collectMedia(JSON.parse(JSON.stringify(before ?? null)));
  for (const id of collectMedia(after).keys()) old.delete(id);
  const used = await findUsedIds([...old.keys()]);
  await Promise.all(
    [...old.values()].filter((m) => !used.has(m.publicId)).map((m) =>
      cloudinary.uploader.destroy(m.publicId, { resource_type: m.resourceType, type: m.deliveryType, invalidate: true })
        .catch((e) => console.error("[cloudinary cleanup]", m.publicId, e?.message))),
  );
}
