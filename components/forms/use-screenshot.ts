"use client";

import { useState } from "react";
import { sendFile } from "@/lib/send-file";
import { shrinkImage } from "@/lib/shrink-image";
import type { ActionResult } from "@/types";

type Start = () => Promise<ActionResult<{ url: string; fields: Record<string, string> }>>;

/** The payment screenshot of a form: chosen first, uploaded when the form is sent. */
export function useScreenshot(start: Start) {
  const [file, setFile] = useState<File | null>(null);
  const [missing, setMissing] = useState(false);
  // Kept after a refused form, so the same picture is not uploaded twice.
  const [sent, setSent] = useState<{ file: File; id: string } | null>(null);

  /** Gives the id of the uploaded file, or "" without one. */
  async function upload(): Promise<ActionResult<string>> {
    if (!file) return { ok: true, data: "" };
    if (sent?.file === file) return { ok: true, data: sent.id };
    const signed = await start();
    if (!signed.ok) return signed;
    try {
      const id = await sendFile(signed.data, await shrinkImage(file), file.name);
      setSent({ file, id });
      return { ok: true, data: id };
    } catch {
      return { ok: false, error: "The screenshot could not be uploaded. Check your connection and try again." };
    }
  }
  return { file, setFile, missing, setMissing, upload };
}
