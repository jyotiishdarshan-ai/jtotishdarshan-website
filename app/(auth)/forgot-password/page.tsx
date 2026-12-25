import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="mb-8 text-4xl md:text-5xl">Forgot password</h1>
      <ForgotPasswordForm />
    </>
  );
}
