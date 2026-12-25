"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { sendEnquiry } from "@/actions/public";
import { Button } from "@/components/ui/button";
import { enquirySchema, type EnquiryInput } from "@/lib/validations/forms";
import { Honeypot, TextareaField, TextField } from "./fields";
import { SentMessage } from "./sent-message";
import { useActionForm } from "./use-action-form";

type Props = { source: EnquiryInput["source"]; reference?: string; subject?: string; /** Fills the message box, so there is less to type. */ message?: string; whatsapp?: string; whatsappLabel?: string; user?: { name: string; email: string; phone: string } };

export function EnquiryForm({ source, reference = "", subject = "", message = "", whatsapp, whatsappLabel, user }: Props) {
  const [sent, setSent] = useState(false);
  const { form, submit, busy } = useActionForm({
    schema: enquirySchema,
    defaults: { name: user?.name ?? "", phone: user?.phone ?? "", email: user?.email ?? "", subject, message, source, reference, website: "" },
    action: sendEnquiry,
    onDone: () => setSent(true),
  });
  if (sent) return <SentMessage title="Message sent" text="Thank you. We will get back to you soon." whatsapp={whatsapp} whatsappLabel={whatsappLabel} />;
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="relative grid gap-5 sm:grid-cols-2">
        <TextField name="name" label="Your name" required autoComplete="name" />
        <TextField name="phone" label="Phone or WhatsApp" required type="tel" autoComplete="tel" />
        <TextField name="email" label="Email (optional)" type="email" autoComplete="email" className="sm:col-span-2" />
        {source === "contact" && <TextField name="subject" label="Subject (optional)" className="sm:col-span-2" />}
        <TextareaField name="message" label="Message" required rows={5} className="sm:col-span-2" />
        <Honeypot />
        <Button type="submit" variant="cta" size="lg" disabled={busy} className="sm:col-span-2 sm:w-fit">{busy ? "Sending…" : "Send message"}</Button>
      </form>
    </FormProvider>
  );
}
