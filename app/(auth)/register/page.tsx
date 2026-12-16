import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/forms/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-4xl md:text-5xl">Create an account</h1>
      <p className="mt-3 mb-8 text-muted-foreground">You need one to open your lessons and save your progress.</p>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}><RegisterForm /></Suspense>
    </>
  );
}
