import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/forms/auth-forms";
import { AuthHeading } from "@/components/forms/auth-heading";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage() {
  return (
    <>
      <AuthHeading title="Log in">Welcome back. Your lessons are waiting where you left them.</AuthHeading>
      <Suspense fallback={<Skeleton className="h-80 w-full" />}><LoginForm /></Suspense>
    </>
  );
}
