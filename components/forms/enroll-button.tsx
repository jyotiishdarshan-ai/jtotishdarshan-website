"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { startEnrollment } from "@/actions/learning";
import { Button } from "@/components/ui/button";
import { payWithRazorpay } from "@/lib/razorpay-client";

export function EnrollButton({ courseId, slug, label, months = null }: { courseId: string; slug: string; label: string; /** Months to pay for. Null for the whole course. */ months?: number | null }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const enroll = () =>
    start(async () => {
      const result = await startEnrollment(courseId, months);
      if (!result.ok) return void toast.error(result.error);
      if (result.data.checkout) {
        const payment = await payWithRazorpay(result.data.checkout);
        if (!payment.ok) return void toast.error(payment.error);
        if (payment.data === "closed") return void toast("Payment was not completed. You can try again any time.");
      }
      toast.success(months ? "Payment received. Your lessons are open." : "You are enrolled. Welcome!");
      router.push(`/learn/${slug}`);
    });
  return (
    <Button variant="cta" size="lg" className="w-full" disabled={busy} onClick={enroll}>
      {busy ? <><LoaderCircle className="animate-spin" aria-hidden="true" /> One moment…</> : label}
    </Button>
  );
}
