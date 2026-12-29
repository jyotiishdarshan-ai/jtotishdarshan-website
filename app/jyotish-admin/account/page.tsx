import { LogOut, Mail, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { adminLogout } from "@/actions/account";
import { BackupActions, BackupHistory } from "@/components/admin/backup-panel";
import { PageTitle } from "@/components/admin/page-title";
import { PasswordForm, ProfileForm } from "@/components/forms/account-forms";
import { Button } from "@/components/ui/button";
import { listBackups } from "@/lib/backup";
import { BACKUP_FILES_KEPT } from "@/lib/backup-rules";
import { formatDate } from "@/lib/format";
import { requireAdminPage } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };
/** A backup or restore runs from this page and may take longer than a normal save. */
export const maxDuration = 60;

/** What the section is for on the left, its controls on the right. */
function Section({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-x-10 gap-y-5 border-t p-5 sm:p-6 xl:grid-cols-[1fr_2fr]">
      <div>
        <h2 id={id} className="text-xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function AdminAccountPage() {
  const user = await requireAdminPage();
  const backups = await listBackups();
  const last = backups.find((b) => b.kind === "manual");
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  return (
    <>
      <PageTitle title="Account" intro="Your admin details, password, backups and login." />
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center gap-4 p-5 sm:p-6">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-secondary font-heading text-xl font-semibold text-secondary-foreground sm:size-16 sm:text-2xl">{initials}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-lg font-semibold wrap-anywhere">{user.name}</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"><ShieldCheck className="size-3.5" aria-hidden="true" /> Admin</span>
            </div>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><Mail className="size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 wrap-anywhere">{user.email}</span></p>
          </div>
        </div>
        <Section id="account-profile" title="Profile" text="Your name and contact number. Your login email cannot be changed here.">
          <ProfileForm name={user.name} phone={user.phone} className="sm:grid-cols-2" />
        </Section>
        <Section id="account-password" title="Password" text="Enter your current password first, then choose a new one.">
          <PasswordForm className="sm:grid-cols-2" />
        </Section>
        <Section id="account-backup" title="Backup and restore" text="Saves all website content, settings, students, bookings, enquiries and payments.">
          <BackupActions />
          <p className="mt-4 text-sm">{last ? `Last backup: ${formatDate(last.createdAt, true)}` : "You have not made a backup yet."}</p>
          <p className="mt-1 text-sm text-muted-foreground">Download a copy now and then and keep it somewhere private: it holds your students&apos; details. Photos, videos and PDFs stay in Cloudinary and are not in the file.</p>
        </Section>
        <Section id="account-session" title="Log out" text="Do this when you finish on a shared computer.">
          <form action={adminLogout}>
            <Button type="submit" variant="outline" className="w-full sm:w-fit"><LogOut aria-hidden="true" /> Log out</Button>
          </form>
        </Section>
      </div>
      <section aria-labelledby="account-history" className="mt-6 overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-5 sm:px-6">
          <h2 id="account-history" className="text-xl">Backup and restore history</h2>
          <p className="mt-1 text-sm text-muted-foreground">Every backup and restore, newest first. Files are kept for the latest {BACKUP_FILES_KEPT} backups.</p>
        </div>
        <BackupHistory rows={backups} />
      </section>
    </>
  );
}
