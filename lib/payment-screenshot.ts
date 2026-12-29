import "server-only";
import { cloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { MAX_SAVED_IMAGE_BYTES, SCREENSHOT_RULE } from "@/lib/upload-rules";
import type { Media } from "@/lib/validations/common";

/** Outside UPLOAD_ROOT on purpose: students' screenshots must never show up in the media library. */
const folderOf = (userId: string) => `jyotish-darshan-payments/${userId}`;
const PRIVATE = { resource_type: "image", type: "authenticated" } as const;

/** Lets one student send one image into their own private folder. */
export function signScreenshot(userId: string) {
  const params = { allowed_formats: SCREENSHOT_RULE.formats.join(","), folder: folderOf(userId), timestamp: String(Math.round(Date.now() / 1000)), type: PRIVATE.type };
  return {
    url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    fields: { ...params, api_key: process.env.CLOUDINARY_API_KEY!, signature: cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!) },
  };
}

/** Reads the upload back from Cloudinary. Null when it is not this student's file or breaks the limits. */
export async function readScreenshot(userId: string, publicId: string): Promise<Media | null> {
  if (!isCloudinaryConfigured() || !publicId.startsWith(`${folderOf(userId)}/`)) return null;
  const file = (await cloudinary.api.resource(publicId, PRIVATE)) as { public_id: string; secure_url: string; format: string; bytes: number; width: number; height: number };
  if (file.bytes > MAX_SAVED_IMAGE_BYTES || !(SCREENSHOT_RULE.formats as readonly string[]).includes(file.format)) {
    await cloudinary.uploader.destroy(publicId, PRIVATE);
    return null;
  }
  return { publicId: file.public_id, url: file.secure_url, resourceType: "image", deliveryType: "authenticated", format: file.format, width: file.width, height: file.height, bytes: file.bytes };
}

/** Signed links for the admin: a small preview and the full picture. */
export function screenshotLinks(file: Media | null | undefined) {
  if (!file || !isCloudinaryConfigured()) return null;
  const options = { ...PRIVATE, sign_url: true, secure: true };
  return {
    full: cloudinary.url(file.publicId, { ...options, format: file.format }),
    preview: cloudinary.url(file.publicId, { ...options, format: "jpg", transformation: [{ width: 400, height: 500, crop: "fill", gravity: "north", quality: "auto" }] }),
  };
}
