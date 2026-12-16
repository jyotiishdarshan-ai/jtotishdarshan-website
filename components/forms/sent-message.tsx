"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Button } from "@/components/ui/button";

/** Replaces a form once it is sent, and takes focus so screen readers announce it. */
export function SentMessage({ title, text, whatsapp, whatsappLabel }: { title: string; text: string; whatsapp?: string; whatsappLabel?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);
  return (
    <div ref={ref} tabIndex={-1} role="status" className="rounded-xl border bg-card p-8 text-center outline-none">
      <CircleCheck className="mx-auto size-10 text-gold-text" strokeWidth={1.5} aria-hidden="true" />
      <h2 className="mt-3 text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted-foreground">{text}</p>
      {whatsapp && <Button asChild variant="outline" className="mt-5"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {whatsappLabel}</a></Button>}
    </div>
  );
}
