import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/forms/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

/** The heading changes with the step, so it is part of the form. */
export default function RegisterPage() {
  return <Suspense fallback={<Skeleton className="h-[34rem] w-full" />}><RegisterForm /></Suspense>;
}
