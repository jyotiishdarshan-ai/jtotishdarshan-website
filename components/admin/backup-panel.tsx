"use client";

import { ArchiveRestore, CircleAlert, DatabaseBackup, Download, FileUp, History, RotateCcw, ShieldCheck, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { backUpNow, restoreFrom } from "@/actions/admin/backup";
import { PasswordField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MAX_BACKUP_UPLOAD_MB, type BackupRow } from "@/lib/backup-rules";
import { formatDate } from "@/lib/format";
import { restoreSchema } from "@/lib/validations/forms";
import { useRun } from "./use-run";

const KINDS: Record<BackupRow["kind"], { title: string; Icon: LucideIcon }> = {
  manual: { title: "Backup", Icon: DatabaseBackup },
  safety: { title: "Saved before a restore", Icon: ShieldCheck },
  upload: { title: "Uploaded backup file", Icon: FileUp },
  restore: { title: "Restored", Icon: RotateCcw },
};
const FIRST_ROWS = 8;
const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function BackupActions() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { busy, run } = useRun();
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    if (file.size > MAX_BACKUP_UPLOAD_MB * 1024 * 1024) return void toast.error(`Backup files can be up to ${MAX_BACKUP_UPLOAD_MB} MB.`);
    setUploading(true);
    try {
      const response = await fetch("/api/admin/backups", { method: "POST", body: file });
      if (response.ok) {
        toast.success("File added to the history. Choose Restore next to it to use it.");
        router.refresh();
      } else {
        const answer = (await response.json().catch(() => null)) as { error?: string } | null;
        toast.error(answer?.error ?? "We could not upload this file. Please try again.");
      }
    } catch {
      toast.error("We could not reach the server. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button type="button" variant="cta" className="max-sm:w-full" disabled={busy || uploading} onClick={() => run(backUpNow)}>
        <DatabaseBackup aria-hidden="true" /> {busy ? "Backing up…" : "Back up now"}
      </Button>
      <Button type="button" variant="outline" className="max-sm:w-full" disabled={busy || uploading} onClick={() => input.current?.click()}>
        <FileUp aria-hidden="true" /> {uploading ? "Uploading…" : "Upload a backup file"}
      </Button>
      <input
        ref={input} type="file" accept=".gz,application/gzip" hidden aria-label="Backup file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so the same file can be chosen again
          if (file) void upload(file);
        }}
      />
    </div>
  );
}

export function BackupHistory({ rows }: { rows: BackupRow[] }) {
  const [all, setAll] = useState(false);
  const [chosen, setChosen] = useState<BackupRow | null>(null);
  if (!rows.length) {
    return (
      <div className="grid justify-items-center gap-2 px-5 py-10 text-center">
        <History className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <p className="font-medium">No backups yet</p>
        <p className="text-sm text-muted-foreground">Choose Back up now to make the first one.</p>
      </div>
    );
  }
  return (
    <>
      <ul className="divide-y">
        {(all ? rows : rows.slice(0, FIRST_ROWS)).map((row) => <HistoryRow key={row.id} row={row} onRestore={() => setChosen(row)} />)}
      </ul>
      {rows.length > FIRST_ROWS && (
        <div className="border-t p-3 text-center">
          <Button type="button" variant="ghost" size="sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</Button>
        </div>
      )}
      <Dialog open={Boolean(chosen)} onOpenChange={(open) => { if (!open) setChosen(null); }}>
        <DialogContent>{chosen && <RestoreForm key={chosen.id} row={chosen} onDone={() => setChosen(null)} />}</DialogContent>
      </Dialog>
    </>
  );
}

function HistoryRow({ row, onRestore }: { row: BackupRow; onRestore: () => void }) {
  const { title, Icon } = KINDS[row.kind];
  const isRestore = row.kind === "restore";
  const when = formatDate(row.createdAt, true);
  const showsTaken = isRestore || row.kind === "upload";
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-4.5" strokeWidth={1.75} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {title}
          {!row.ok && <Badge variant="destructive">Failed</Badge>}
        </p>
        <p className="text-sm text-muted-foreground">{[when, row.by && `by ${row.by}`, !isRestore && size(row.bytes)].filter(Boolean).join(" · ")}</p>
        {showsTaken && <p className="text-sm text-muted-foreground">Data from {formatDate(row.takenAt, true)}</p>}
        <p className="text-sm text-muted-foreground">{row.summary}</p>
      </div>
      {row.hasFile && (
        <div className="flex gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
          <Button asChild variant="outline" size="sm"><a href={`/api/admin/backups/${row.id}`} download aria-label={`Download the backup of ${when}`}><Download aria-hidden="true" /> Download</a></Button>
          <Button type="button" variant="outline" size="sm" onClick={onRestore} aria-label={`Restore the backup of ${when}`}><ArchiveRestore aria-hidden="true" /> Restore</Button>
        </div>
      )}
      {!row.hasFile && !isRestore && <p className="text-sm text-muted-foreground">File no longer kept</p>}
    </li>
  );
}

function RestoreForm({ row, onDone }: { row: BackupRow; onDone: () => void }) {
  const { form, submit, busy } = useActionForm({
    schema: restoreSchema,
    defaults: { password: "" },
    action: (data) => restoreFrom(row.id, data),
    onDone: (_, message) => { toast.success(message); onDone(); },
  });
  return (
    <>
      <DialogHeader>
        <DialogTitle>Restore this backup?</DialogTitle>
        <DialogDescription>The website goes back to how it was on {formatDate(row.takenAt, true)}, with {row.summary}.</DialogDescription>
      </DialogHeader>
      <div className="flex gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm">
        <CircleAlert className="mt-px size-4.5 shrink-0 text-destructive" aria-hidden="true" />
        <p>Students, bookings, payments and edits added after that are removed. The present data is backed up first, so you can go back. Admin accounts stay as they are.</p>
      </div>
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <PasswordField name="password" label="Your password" autoComplete="current-password" required />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={onDone}>Cancel</Button>
            <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Restoring…" : "Restore"}</Button>
          </div>
        </form>
      </FormProvider>
    </>
  );
}
