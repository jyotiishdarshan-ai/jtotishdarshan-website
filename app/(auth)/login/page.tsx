import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-8 text-4xl md:text-5xl">Log in</h1>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}><LoginForm /></Suspense>
    </>
  );
}
