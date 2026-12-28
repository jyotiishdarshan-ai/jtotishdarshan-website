import { GraduationCap, LogOut } from "lucide-react";
import Link from "next/link";
import { logout } from "@/actions/account";
import { PasswordForm, ProfileForm } from "@/components/forms/account-forms";
import { StudentHeader } from "@/components/sections/student-header";
import { Button } from "@/components/ui/button";

const card = "rounded-xl border bg-card p-5 sm:p-8";

export function AccountView({ name, email, phone }: { name: string; email: string; phone: string }) {
  return (
    <>
      <StudentHeader eyebrow={`Namaste, ${name}`} title="My account" text="Keep your details up to date and your account safe.">
        <Button asChild variant="onDeep"><Link href="/learn"><GraduationCap aria-hidden="true" /> My courses</Link></Button>
      </StudentHeader>
      <div className="wrap grid items-start gap-6 py-10 pb-20 lg:grid-cols-[1.7fr_1fr] lg:gap-10">
        <div className="grid min-w-0 gap-6">
          <section aria-labelledby="account-profile" className={card}>
            <h2 id="account-profile" className="text-2xl">Your details</h2>
            <p className="mt-1 mb-6 text-muted-foreground">We use your number to reach you about your courses and bookings.</p>
            <ProfileForm name={name} phone={phone} />
          </section>
          <section aria-labelledby="account-password" className={card}>
            <h2 id="account-password" className="text-2xl">Change password</h2>
            <p className="mt-1 mb-6 text-muted-foreground">Enter your current password first, then choose a new one.</p>
            <PasswordForm />
          </section>
        </div>
        <section aria-labelledby="account-login" className="min-w-0 rounded-xl border bg-card p-6 lg:sticky lg:top-24">
          <h2 id="account-login" className="text-2xl">Your login</h2>
          <p className="mt-4 text-sm text-muted-foreground">Email</p>
          <p className="font-medium wrap-anywhere">{email}</p>
          <p className="mt-2 text-sm text-muted-foreground">You log in with this email. It cannot be changed here.</p>
          <form action={logout} className="mt-6 border-t pt-6">
            <Button type="submit" variant="outline" className="w-full"><LogOut aria-hidden="true" /> Log out</Button>
          </form>
        </section>
      </div>
    </>
  );
}
