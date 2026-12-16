import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/actions/account";
import { PasswordForm, ProfileForm } from "@/components/forms/account-forms";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  return (
    <div className="wrap max-w-3xl! py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">Account</h1>
          <p className="mt-2 break-all text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline"><Link href={user.role === "admin" ? "/jyotish-admin" : "/learn"}>{user.role === "admin" ? "Admin" : "My courses"}</Link></Button>
          <form action={logout}><Button type="submit" variant="outline">Log out</Button></form>
        </div>
      </div>
      <section className="mt-10 border-t pt-8"><h2 className="mb-5 text-2xl">Profile</h2><ProfileForm name={user.name} phone={user.phone} /></section>
      <section className="mt-10 border-t pt-8"><h2 className="mb-5 text-2xl">Password</h2><PasswordForm /></section>
    </div>
  );
}
