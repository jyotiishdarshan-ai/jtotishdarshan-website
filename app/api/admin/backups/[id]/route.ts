import { readBackupFile } from "@/lib/backup";
import { getCurrentUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/common";

export async function GET(_request: Request, { params }: RouteContext<"/api/admin/backups/[id]">) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Admins only", { status: 403 });
  const id = objectIdSchema.safeParse((await params).id);
  const file = id.success ? await readBackupFile(id.data) : null;
  if (!file) return new Response("This backup's file is no longer kept.", { status: 404 });
  const stamp = file.takenAt.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }).replace(/[ :]/g, "-");
  // Streamed, because hosting such as Vercel limits the size of a response sent in one piece.
  return new Response(new Blob([new Uint8Array(file.data)]).stream(), {
    headers: {
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="jyotish-darshan-backup-${stamp}.json.gz"`,
      "Cache-Control": "no-store",
    },
  });
}
