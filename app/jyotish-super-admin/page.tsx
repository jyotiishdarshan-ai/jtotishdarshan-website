import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/forms/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Admin login", robots: { index: false, follow: false } };

/** The only way into the admin panel. Nothing on the site links or redirects visitors here. */
export default function AdminLoginPage() {
  return (
    <main id="main" className="wrap flex max-w-md! flex-1 flex-col justify-center py-12">
      <h1 className="mb-8 text-4xl">Admin login</h1>
      <Suspense fallback={<Skeleton className="h-60 w-full" />}><Login /></Suspense>
    </main>
  );
}

async function Login() {
  if ((await getCurrentUser())?.role === "admin") redirect("/jyotish-admin");
  return <AdminLoginForm />;
}
