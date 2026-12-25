import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/page-title";
import { PasswordForm, ProfileForm } from "@/components/forms/account-forms";
import { requireAdminPage } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default async function AdminAccountPage() {
  const user = await requireAdminPage();
  return (
    <>
      <PageTitle title="Account" intro={user.email} />
      <div className="max-w-xl">
        <section><h2 className="mb-5 text-2xl">Profile</h2><ProfileForm name={user.name} phone={user.phone} /></section>
        <section className="mt-10 border-t pt-8"><h2 className="mb-5 text-2xl">Password</h2><PasswordForm /></section>
      </div>
    </>
  );
}
