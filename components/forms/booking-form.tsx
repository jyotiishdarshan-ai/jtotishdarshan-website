"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { createBooking } from "@/actions/public";
import { Button } from "@/components/ui/button";
import { payWithRazorpay } from "@/lib/razorpay-client";
import { bookingSchema, CONSULT_MODES } from "@/lib/validations/forms";
import { Honeypot, SelectField, TextareaField, TextField, type Option } from "./fields";
import { SentMessage } from "./sent-message";
import { useActionForm } from "./use-action-form";

type Props = { services: Option[]; initialService?: string; submitLabel: string; note?: string; whatsapp?: string; whatsappLabel?: string };

const TIMES = ["Morning (10 am to 1 pm)", "Afternoon (1 pm to 4 pm)", "Evening (4 pm to 7 pm)"];

export function BookingForm({ services, initialService = "", submitLabel, note, whatsapp, whatsappLabel }: Props) {
  const [sent, setSent] = useState<"request" | "paid" | null>(null);
  const { form, submit, busy } = useActionForm({
    schema: bookingSchema,
    defaults: {
      service: initialService, name: "", phone: "", email: "", mode: "Google Meet or Zoom", preferredDate: "", preferredTime: "", birthDate: "", birthTime: "",
      birthPlace: "", message: "", website: "",
    },
    action: createBooking,
    onDone: async ({ checkout }) => {
      if (!checkout) return setSent("request");
      const payment = await payWithRazorpay(checkout);
      if (!payment.ok) toast.error(payment.error);
      setSent(payment.ok && payment.data === "paid" ? "paid" : "request");
    },
  });
  if (sent)
    return sent === "paid" ? (
      <SentMessage title="Booked and paid" text="Thank you. We will call or message you to confirm the exact time." />
    ) : (
      <SentMessage title="Request received" text={`We will call or message you to confirm the time. ${note ?? ""}`} whatsapp={whatsapp} whatsappLabel={whatsappLabel} />
    );
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="relative grid gap-8">
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-4 font-heading text-2xl font-semibold">Your consultation</legend>
          <SelectField name="service" label="Service" required options={services} emptyValue="" className="sm:col-span-2" />
          <SelectField name="mode" label="How would you like to meet?" options={CONSULT_MODES} hint="Google Meet or Zoom is preferred." />
          <SelectField name="preferredTime" label="Time of day" options={TIMES} emptyLabel="Any time" emptyValue="" />
          <TextField name="preferredDate" label="Preferred date" required type="date" hint="Usually scheduled within 48 hours. We will confirm the exact time." />
        </fieldset>
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-4 font-heading text-2xl font-semibold">Your details</legend>
          <TextField name="name" label="Your name" required autoComplete="name" />
          <TextField name="phone" label="Phone or WhatsApp" required type="tel" autoComplete="tel" />
          <TextField name="email" label="Email (optional)" type="email" autoComplete="email" className="sm:col-span-2" />
        </fieldset>
        <fieldset className="grid gap-5 sm:grid-cols-3">
          <legend className="mb-1 font-heading text-2xl font-semibold">Birth details</legend>
          <p className="text-muted-foreground sm:col-span-3">Optional now. We need these before a chart reading.</p>
          <TextField name="birthDate" label="Date of birth" type="date" />
          <TextField name="birthTime" label="Time of birth" type="time" />
          <TextField name="birthPlace" label="Place of birth" placeholder="City, state" />
          <TextareaField name="message" label="What would you like to ask? (optional)" rows={4} className="sm:col-span-3" />
        </fieldset>
        <Honeypot />
        <Button type="submit" variant="cta" size="lg" disabled={busy} className="sm:w-fit">{busy ? "Sending…" : submitLabel}</Button>
      </form>
    </FormProvider>
  );
}
