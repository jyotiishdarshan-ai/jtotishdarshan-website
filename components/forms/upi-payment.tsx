"use client";

import { Check, Copy, Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { submitPaymentProof } from "@/actions/learning";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import type { Media } from "@/lib/validations/common";
import { utrSchema } from "@/lib/validations/forms";
import { TextField } from "./fields";
import { useActionForm } from "./use-action-form";

type Props = { courseId: string; price: string; qr: Media | null; upiId: string; upiName: string };

function CopyUpiId({ upiId }: { upiId: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Press and hold the UPI ID to copy it.");
    }
  };
  return (
    <div>
      <p className="text-sm text-muted-foreground">UPI ID</p>
      <div className="mt-1 flex items-center gap-2 rounded-lg border bg-background py-1 pr-1 pl-3">
        <span className="min-w-0 flex-1 font-medium break-all select-all">{upiId}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => void copy()} aria-label={copied ? "UPI ID copied" : "Copy UPI ID"}>{copied ? <><Check /> Copied</> : <><Copy /> Copy</>}</Button>
      </div>
    </div>
  );
}

const Step = ({ number, title, children }: { number: number; title: string; children: ReactNode }) => (
  <section>
    <h3 className="flex items-center gap-3 text-xl"><span className="grid size-8 shrink-0 place-items-center rounded-full border border-gold font-sans text-sm font-semibold text-gold-text">{number}</span>{title}</h3>
    <div className="mt-4 sm:pl-11">{children}</div>
  </section>
);

/** Cloudinary sends the file as a download with this flag. A plain link would only open it. */
const downloadUrl = (url: string) => url.replace("/image/upload/", "/image/upload/fl_attachment/");

/** Pay by QR code or UPI ID, then send the UTR for the admin to verify. */
export function UpiPayment({ courseId, price, qr, upiId, upiName }: Props) {
  const router = useRouter();
  const { form, submit, busy } = useActionForm({
    schema: utrSchema,
    defaults: { utr: "" },
    action: (data) => submitPaymentProof(courseId, data),
    onDone: () => {
      toast.success("Payment details sent");
      window.scrollTo({ top: 0 });
      router.refresh();
    },
  });
  return (
    <div className="grid gap-8">
      <Step number={1} title={`Pay ${price}`}>
        <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          {qr && (
            <div className="mx-auto w-56 rounded-xl border bg-white p-3">
              <MediaImage media={qr} alt={`QR code to pay ${upiName || "by UPI"}`} sizes="224px" className="h-auto w-full" />
            </div>
          )}
          <div className={qr ? "grid gap-4" : "grid gap-4 sm:col-span-2"}>
            <p className="text-muted-foreground">{qr ? "Scan the code with any UPI app, such as Google Pay, PhonePe or Paytm." : "Send the amount to this UPI ID from any app, such as Google Pay, PhonePe or Paytm."}</p>
            {upiName && <p><span className="block text-sm text-muted-foreground">Name on the account</span><span className="font-medium">{upiName}</span></p>}
            {upiId && <CopyUpiId upiId={upiId} />}
            {qr && <Button asChild variant="outline" className="w-full sm:w-fit"><a href={downloadUrl(qr.url)} download target="_blank" rel="noopener noreferrer"><Download /> Save QR code</a></Button>}
          </div>
        </div>
      </Step>
      <Step number={2} title="Send us the UTR number">
        <FormProvider {...form}>
          <form onSubmit={submit} noValidate className="grid gap-5">
            <TextField name="utr" label="UTR or transaction ID" required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} placeholder="e.g. 412345678901" hint="Open the payment in your UPI app to find it. It is usually 12 digits." />
            <Button type="submit" variant="cta" size="lg" disabled={busy} className="w-full">{busy ? "Sending…" : "Submit for verification"}</Button>
          </form>
        </FormProvider>
      </Step>
    </div>
  );
}
