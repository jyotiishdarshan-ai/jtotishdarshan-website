"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { createBooking, sendBookingCode } from "@/actions/public";
import { Button } from "@/components/ui/button";
import { payWithRazorpay } from "@/lib/razorpay-client";
import { cn } from "@/lib/utils";
import { bookingSchema, codeSchema, CONSULT_MODES, type BookingInput } from "@/lib/validations/forms";
import type { Checkout } from "@/types";
import { CodeField, ResendCode, SpamNote } from "./email-code";
import { FormError, Honeypot, SelectField, TextareaField, TextField } from "./fields";
import { SentMessage } from "./sent-message";
import { ServiceChoice, type ServiceOption } from "./service-choice";
import { useActionForm } from "./use-action-form";

/** `cards` shows the services with their fee, in a card of its own. Without it the form fits inside a card on the page. */
type Props = { cards?: boolean; services: ServiceOption[]; initialService?: string; submitLabel: string; note?: string; whatsapp?: string; whatsappLabel?: string };

const TIMES = ["Morning (10 am to 1 pm)", "Afternoon (1 pm to 4 pm)", "Evening (4 pm to 7 pm)"];

/** The calendar opens without days that make no sense. Set on focus, because the server's "today" can differ. */
const limitTo = (side: "min" | "max") => (e: FocusEvent<HTMLInputElement>) => {
  const now = new Date();
  e.currentTarget[side] = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

function Legend({ step, children }: { step: number; children: ReactNode }) {
  return (
    <legend className="mb-4 flex items-center gap-3 font-heading text-2xl font-semibold">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-sans text-sm text-primary-foreground dark:bg-gold dark:text-gold-foreground">{step}</span>
      {children}
    </legend>
  );
}

/** The booking is made only with the code we emailed. */
function ConfirmEmail({ details, cards, submitLabel, onBooked, onBack }: { details: BookingInput; cards: boolean; submitLabel: string; onBooked: (checkout: Checkout | null) => Promise<void>; onBack: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { panel.current?.scrollIntoView({ block: "center" }); }, []);
  const { form, submit, busy } = useActionForm({
    inlineErrors: true,
    schema: codeSchema,
    defaults: { code: "" },
    action: ({ code }) => createBooking({ ...details, code }),
    onDone: ({ checkout }) => onBooked(checkout),
  });
  return (
    <FormProvider {...form}>
      <div ref={panel} className={cn(cards && "rounded-xl border bg-card p-5 sm:p-8")}>
        <div className="mx-auto max-w-md">
          <h2 className="text-2xl">Confirm your email</h2>
          <p role="status" className="mt-2 mb-6 text-muted-foreground">We sent a 6-digit code to <strong className="break-all text-foreground">{details.email}</strong>. It works for 10 minutes. Your booking is not made until you enter it.</p>
          <SpamNote />
          <form onSubmit={submit} noValidate className="grid gap-5 [&_input]:h-12">
            <FormError />
            <CodeField />
            <Button type="submit" variant="cta" size="lg" disabled={busy} className="w-full">{busy ? "One moment…" : submitLabel}</Button>
          </form>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ResendCode send={() => sendBookingCode(details)} />
            <Button type="button" variant="ghost" disabled={busy} onClick={onBack}>Change details</Button>
          </div>
        </div>
      </div>
    </FormProvider>
  );
}

export function BookingForm({ cards = false, services, initialService = "", submitLabel, note, whatsapp, whatsappLabel }: Props) {
  const [sent, setSent] = useState<"request" | "paid" | null>(null);
  /** What the code was sent for. Null while the form is being filled in. */
  const [details, setDetails] = useState<BookingInput | null>(null);
  const { form, submit, busy } = useActionForm<BookingInput, void>({
    schema: bookingSchema,
    defaults: {
      service: initialService, name: "", phone: "", email: "", mode: "Google Meet or Zoom", preferredDate: "", preferredTime: "", birthDate: "", birthTime: "",
      birthPlace: "", message: "", website: "",
    },
    action: sendBookingCode,
    onDone: (): void => setDetails(form.getValues()),
  });
  async function onBooked(checkout: Checkout | null) {
    if (!checkout) return setSent("request");
    const payment = await payWithRazorpay(checkout);
    if (!payment.ok) toast.error(payment.error);
    setSent(payment.ok && payment.data === "paid" ? "paid" : "request");
  }
  if (sent)
    return sent === "paid" ? (
      <SentMessage title="Booked and paid" text="Thank you. We will call or message you to confirm the exact time." />
    ) : (
      <SentMessage title="Request received" text={`We will call or message you to confirm the time. ${note ?? ""}`} whatsapp={whatsapp} whatsappLabel={whatsappLabel} />
    );
  if (details) return <ConfirmEmail details={details} cards={cards} submitLabel={submitLabel} onBooked={onBooked} onBack={() => setDetails(null)} />;
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className={cn("relative grid gap-9", cards && "rounded-xl border bg-card p-5 sm:p-8")}>
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <Legend step={1}>Your consultation</Legend>
          <div className="sm:col-span-2">{cards ? <ServiceChoice name="service" services={services} /> : <SelectField name="service" label="Service" required options={services} emptyValue="" />}</div>
          <TextField name="preferredDate" label="Preferred date" required type="date" onFocus={limitTo("min")} />
          <SelectField name="preferredTime" label="Time of day" options={TIMES} emptyLabel="Any time" emptyValue="" />
          <SelectField name="mode" label="How would you like to meet?" options={CONSULT_MODES} hint="Google Meet or Zoom is preferred." className="sm:col-span-2" />
        </fieldset>
        <fieldset className="grid gap-5 border-t pt-1 sm:grid-cols-2">
          <Legend step={2}>Your details</Legend>
          <TextField name="name" label="Your name" required autoComplete="name" />
          <TextField name="phone" label="Phone or WhatsApp" required type="tel" autoComplete="tel" hint="We confirm the time on this number." />
          <TextField name="email" label="Email" required type="email" autoComplete="email" hint="We will email you a code to confirm it." className="sm:col-span-2" />
        </fieldset>
        <fieldset className="grid gap-5 border-t pt-1 sm:grid-cols-3">
          <Legend step={3}>Birth details</Legend>
          <p className="-mt-2 text-muted-foreground sm:col-span-3">Optional now. We need these before a chart reading.</p>
          <TextField name="birthDate" label="Date of birth" type="date" onFocus={limitTo("max")} />
          <TextField name="birthTime" label="Time of birth" type="time" />
          <TextField name="birthPlace" label="Place of birth" placeholder="City, state" />
          <TextareaField name="message" label="What would you like to ask? (optional)" rows={4} className="sm:col-span-3" />
        </fieldset>
        <Honeypot />
        <Button type="submit" variant="cta" size="lg" disabled={busy} className="sm:w-fit sm:min-w-56">{busy ? "Sending code…" : "Continue"}</Button>
      </form>
    </FormProvider>
  );
}
