import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

/** The heading changes with the step, so it is part of the form. */
export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
