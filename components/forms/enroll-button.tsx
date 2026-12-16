"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { startEnrollment } from "@/actions/learning";
import { Button } from "@/components/ui/button";
import { payWithRazorpay } from "@/lib/razorpay-client";

export function EnrollButton({ courseId, slug, label }: { courseId: string; slug: string; label: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const enroll = () =>
    start(async () => {
      const result = await startEnrollment(courseId);
      if (!result.ok) return void toast.error(result.error);
      if (result.data.checkout) {
        const payment = await payWithRazorpay(result.data.checkout);
        if (!payment.ok) return void toast.error(payment.error);
        if (payment.data === "closed") return void toast("Payment was not completed. You can try again any time.");
      }
      toast.success("You are enrolled. Welcome!");
      router.push(`/learn/${slug}`);
    });
  return <Button size="lg" className="mt-5" disabled={busy} onClick={enroll}>{busy ? "One moment…" : label}</Button>;
}
