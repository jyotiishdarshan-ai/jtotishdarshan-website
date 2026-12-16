import "server-only";
import { v2 as cloudinary } from "cloudinary";
import type { Media } from "@/lib/validations/common";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

export const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

export const UPLOAD_ROOT = "jyotish-darshan";

/** Links to paid lesson files stay signed; public files keep their normal URL. */
export function playableUrl(file: Media | null): string | null {
  if (!file) return null;
  if (file.deliveryType !== "authenticated" || !isCloudinaryConfigured()) return file.url;
  return cloudinary.url(file.publicId, {
    type: "authenticated",
    resource_type: file.resourceType,
    sign_url: true,
    secure: true,
    format: file.resourceType === "raw" ? undefined : file.format,
  });
}
