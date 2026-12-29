/** Shared by the server and the backup controls in the browser. */

/** Hosting such as Vercel refuses request bodies over 4.5 MB. Larger backups can still be restored from the history. */
export const MAX_BACKUP_UPLOAD_MB = 4;
/** Older entries stay in the history, but their files are cleared to save database space. */
export const BACKUP_FILES_KEPT = 20;

export type BackupRow = {
  id: string;
  kind: "manual" | "safety" | "upload" | "restore";
  ok: boolean;
  by: string;
  createdAt: string;
  takenAt: string;
  bytes: number;
  hasFile: boolean;
  /** For example "12 students, 4 courses". */
  summary: string;
};
