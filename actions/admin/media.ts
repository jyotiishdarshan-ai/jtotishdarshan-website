"use server";

import { z } from "zod";
import { adminAction, done, fail } from "@/lib/action";
import { cloudinary, isCloudinaryConfigured, UPLOAD_ROOT } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { findUsedIds } from "@/lib/media-cleanup";
import { MAX_SAVED_IMAGE_BYTES, UPLOAD_KINDS, UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";
import type { Media } from "@/lib/validations/common";

const NOT_READY = "Cloudinary is not connected. Add the three CLOUDINARY_ keys to your environment variables and restart.";
const inRoot = (id: string) => id.startsWith(`${UPLOAD_ROOT}/`);

type Resource = {
  public_id: string; secure_url: string; resource_type: Media["resourceType"]; type: Media["deliveryType"]; format?: string;
  width?: number; height?: number; bytes: number; created_at: string;
};
const toMedia = (r: Resource): Media => ({
  publicId: r.public_id, url: r.secure_url, resourceType: r.resource_type, deliveryType: r.type === "authenticated" ? "authenticated" : "upload",
  format: r.format, width: r.width, height: r.height, bytes: r.bytes,
});

/** Signs one direct browser-to-Cloudinary upload. The signature fixes the folder, formats and access type. */
export async function signUpload(kind: UploadKind, isPrivate: boolean) {
  return adminAction<{ url: string; fields: Record<string, string> }>(async () => {
    if (!isCloudinaryConfigured()) return fail(NOT_READY);
    const rule = UPLOAD_RULES[z.enum(UPLOAD_KINDS).parse(kind)];
    const params = {
      allowed_formats: rule.formats.join(","),
      folder: `${UPLOAD_ROOT}/${kind}`,
      timestamp: String(Math.round(Date.now() / 1000)),
      type: isPrivate ? "authenticated" : "upload",
    };
    const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
    return done({
      url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${rule.resourceType}/upload`,
      fields: { ...params, api_key: process.env.CLOUDINARY_API_KEY!, signature },
    });
  });
}

/** Reads the finished upload back from Cloudinary and removes it if it breaks the size or type limits. */
export async function confirmUpload(kind: UploadKind, publicId: string, isPrivate: boolean) {
  return adminAction<Media>(async () => {
    if (!isCloudinaryConfigured()) return fail(NOT_READY);
    const rule = UPLOAD_RULES[z.enum(UPLOAD_KINDS).parse(kind)];
    if (!inRoot(String(publicId))) return fail("Unknown file.");
    const options = { resource_type: rule.resourceType, type: isPrivate ? "authenticated" : "upload" };
    const file = (await cloudinary.api.resource(publicId, options)) as Resource;
    const maxBytes = kind === "image" ? MAX_SAVED_IMAGE_BYTES : rule.maxBytes;
    if (file.bytes > maxBytes || !(rule.formats as readonly string[]).includes(file.format ?? "")) {
      await cloudinary.uploader.destroy(publicId, options);
      return fail(`That file was not accepted. Use ${rule.label}.`);
    }
    return done(toMedia(file));
  });
}

export type LibraryItem = Media & { createdAt: string; inUse: boolean; previewUrl: string };

export async function listMedia(type: "image" | "video", cursor: string | null) {
  return adminAction<{ items: LibraryItem[]; next: string | null }>(async () => {
    if (!isCloudinaryConfigured()) return fail(NOT_READY);
    const search = cloudinary.search
      .expression(`folder:${UPLOAD_ROOT}/* AND resource_type:${type === "video" ? "video" : "image"}`)
      .sort_by("created_at", "desc")
      .max_results(30);
    if (cursor) search.next_cursor(String(cursor));
    const result = (await search.execute()) as { resources: Resource[]; next_cursor?: string };
    await connectDB();
    const used = await findUsedIds(result.resources.map((r) => r.public_id));
    const items = result.resources.map((r) => ({
      ...toMedia(r),
      createdAt: r.created_at,
      inUse: used.has(r.public_id),
      previewUrl: cloudinary.url(r.public_id, {
        resource_type: r.resource_type, type: r.type, secure: true, sign_url: r.type === "authenticated",
        format: "jpg", transformation: [{ width: 400, height: 300, crop: "fill", quality: "auto" }],
      }),
    }));
    return done({ items, next: result.next_cursor ?? null });
  });
}

export async function deleteMedia(publicId: string, resourceType: Media["resourceType"], deliveryType: Media["deliveryType"]) {
  return adminAction(async () => {
    if (!isCloudinaryConfigured()) return fail(NOT_READY);
    if (!inRoot(String(publicId))) return fail("Unknown file.");
    await connectDB();
    if ((await findUsedIds([publicId])).size) return fail("This file is used on the website. Remove it there first.");
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: z.enum(["image", "video", "raw"]).parse(resourceType),
      type: z.enum(["upload", "authenticated"]).parse(deliveryType),
      invalidate: true,
    });
    return result.result === "ok" ? done(undefined, "File deleted") : fail("Cloudinary could not delete this file. It may already be gone.");
  });
}
