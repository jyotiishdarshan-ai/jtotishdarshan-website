"use client";

import { useState } from "react";
import { confirmUpload, signUpload } from "@/actions/admin/media";
import { UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";
import type { ActionResult } from "@/types";
import type { Media } from "@/lib/validations/common";

/** Sends a file straight to Cloudinary with a one-time signature, reporting progress from 0 to 100. */
export function useUpload(kind: UploadKind, isPrivate = false) {
  const [progress, setProgress] = useState<number | null>(null);

  async function upload(file: Blob, name = "image"): Promise<ActionResult<Media>> {
    const rule = UPLOAD_RULES[kind];
    if (file.size > rule.maxBytes) return { ok: false, error: `This file is too large. Use ${rule.label}.` };
    if (file.type && !rule.accept.split(",").includes(file.type) && file.type !== "image/vnd.microsoft.icon") return { ok: false, error: `This file type is not supported. Use ${rule.label}.` };
    setProgress(0);
    try {
      const signed = await signUpload(kind, isPrivate);
      if (!signed.ok) return signed;
      const body = new FormData();
      for (const [key, value] of Object.entries(signed.data.fields)) body.append(key, value);
      body.append("file", file, name);
      const publicId = await new Promise<string>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", signed.data.url);
        request.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        request.onerror = () => reject(new Error("The upload was interrupted. Check your connection and try again."));
        request.onload = () => {
          const reply = JSON.parse(request.responseText || "{}") as { public_id?: string; error?: { message?: string } };
          if (request.status < 300 && reply.public_id) resolve(reply.public_id);
          else reject(new Error(reply.error?.message ?? "Cloudinary did not accept this file."));
        };
        request.send(body);
      });
      return await confirmUpload(kind, publicId, isPrivate);
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "The upload failed. Please try again." };
    } finally {
      setProgress(null);
    }
  }
  return { upload, progress };
}
