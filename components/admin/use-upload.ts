"use client";

import { unstable_isUnrecognizedActionError } from "next/navigation";
import { useState } from "react";
import { confirmUpload, signUpload } from "@/actions/admin/media";
import { actionError } from "@/lib/action-error";
import { sendFile } from "@/lib/send-file";
import { shrinkImage } from "@/lib/shrink-image";
import { UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";
import type { ActionResult } from "@/types";
import type { Media } from "@/lib/validations/common";

/** Shrinks pictures below 500 KB, then sends the file straight to Cloudinary with a one-time signature, reporting progress from 0 to 100. */
export function useUpload(kind: UploadKind, isPrivate = false) {
  const [progress, setProgress] = useState<number | null>(null);

  async function upload(file: Blob, name = "image"): Promise<ActionResult<Media>> {
    const rule = UPLOAD_RULES[kind];
    if (file.size > rule.maxBytes) return { ok: false, error: `This file is too large. Use ${rule.label}.` };
    if (file.type && !rule.accept.split(",").includes(file.type) && file.type !== "image/vnd.microsoft.icon") return { ok: false, error: `This file type is not supported. Use ${rule.label}.` };
    setProgress(0);
    try {
      const ready = kind === "image" ? await shrinkImage(file) : file;
      const signed = await signUpload(kind, isPrivate);
      if (!signed.ok) return signed;
      const publicId = await sendFile(signed.data, ready, name, setProgress);
      return await confirmUpload(kind, publicId, isPrivate);
    } catch (error) {
      return { ok: false, error: unstable_isUnrecognizedActionError(error) ? actionError(error) : error instanceof Error ? error.message : "The upload failed. Please try again." };
    } finally {
      setProgress(null);
    }
  }
  return { upload, progress };
}
