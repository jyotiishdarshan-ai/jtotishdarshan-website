import type { NextRequest } from "next/server";
import { addUploadedBackup, BackupError } from "@/lib/backup";
import { MAX_BACKUP_UPLOAD_MB } from "@/lib/backup-rules";
import { getCurrentUser } from "@/lib/session";

export const maxDuration = 60;

/** Takes a backup file as the request body. A server action would stop at 1 MB. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return Response.json({ error: "Admins only" }, { status: 403 });
  const limit = MAX_BACKUP_UPLOAD_MB * 1024 * 1024;
  const tooLarge = () => Response.json({ error: `Backup files can be up to ${MAX_BACKUP_UPLOAD_MB} MB.` }, { status: 413 });
  if (Number(request.headers.get("content-length")) > limit) return tooLarge();
  try {
    const file = Buffer.from(await request.arrayBuffer());
    if (file.length > limit) return tooLarge();
    await addUploadedBackup(file, user.name);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof BackupError) return Response.json({ error: error.message }, { status: 400 });
    console.error("[backup upload]", error);
    return Response.json({ error: "We could not read this file just now. Please try again." }, { status: 500 });
  }
}
