"use client";

import { ArrowRight, Check, MapPin, Minus, Plus, ShieldCheck } from "lucide-react";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { orderBook, startBookScreenshot } from "@/actions/books";
import { Button } from "@/components/ui/button";
import { MAX_COPIES } from "@/lib/book-order";
import { formatPrice } from "@/lib/format";
import { payWithRazorpay } from "@/lib/razorpay-client";
import { cn } from "@/lib/utils";
import { bookOrderSchema } from "@/lib/validations/forms";
import type { ActionResult, Checkout } from "@/types";
import { Honeypot, TextareaField, TextField, useField } from "./fields";
import { ScreenshotField } from "./screenshot-field";
import { SentMessage } from "./sent-message";
import { UpiDetails, type UpiAccount } from "./upi-payment";
import { useActionForm } from "./use-action-form";
import { useScreenshot } from "./use-screenshot";

type Props = {
  bookId: string; price: number; currency: string;
  /** The book in the order summary. */
  title: string; byline: string; cover: ReactNode;
  /** Set when the buyer pays by QR or UPI. Null means Razorpay. */
  upi: UpiAccount | null;
  canAttach: boolean;
  user?: { name: string; phone: string; email: string };
  whatsapp: string; whatsappLabel: string;
};
type Placed = { number: string; checkout: Checkout | null };
type Stage = "delivery" | "payment";

function Copies() {
  const id = useId();
  const { field } = useField("quantity");
  const n = field.value as number;
  return (
    <div role="group" aria-labelledby={id} className="flex items-center justify-between gap-4">
      <span id={id} className="text-muted-foreground">Copies</span>
      <span className="flex items-center rounded-lg border bg-background">
        <Button type="button" variant="ghost" size="icon" aria-label="One copy less" disabled={n <= 1} onClick={() => field.onChange(n - 1)}><Minus /></Button>
        <output aria-live="polite" className="w-7 text-center font-semibold tabular-nums">{n}</output>
        <Button type="button" variant="ghost" size="icon" aria-label="One copy more" disabled={n >= MAX_COPIES} onClick={() => field.onChange(n + 1)}><Plus /></Button>
      </span>
    </div>
  );
}

/** Where the buyer is: delivery first, then payment. */
function Progress({ stage }: { stage: Stage }) {
  const paying = stage === "payment";
  const dot = "grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold";
  const active = "border-gold bg-gold text-gold-foreground";
  return (
    <ol aria-label="Order steps" className="flex items-center gap-3 border-b px-5 py-4 text-sm font-medium sm:px-8">
      <li aria-current={paying ? undefined : "step"} className="flex items-center gap-2.5">
        <span className={cn(dot, paying ? "border-gold text-gold-text" : active)}>{paying ? <Check className="size-4" aria-hidden="true" /> : 1}</span>
        Delivery{paying && <span className="sr-only"> (done)</span>}
      </li>
      <li aria-hidden="true" className={cn("h-px max-w-24 flex-1", paying ? "bg-gold" : "bg-border")} />
      <li aria-current={paying ? "step" : undefined} className={cn("flex items-center gap-2.5", !paying && "text-muted-foreground")}>
        <span className={cn(dot, paying && active)}>2</span>
        Payment
      </li>
    </ol>
  );
}

/** Orders one book without an account. With QR or UPI the address comes first, so nobody pays before it is complete. */
export function BookOrderForm({ bookId, price, currency, title, byline, cover, upi, canAttach, user, whatsapp, whatsappLabel }: Props) {
  const [placed, setPlaced] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("delivery");
  const [noteOpen, setNoteOpen] = useState(false);
  const panel = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { file, setFile, missing, setMissing, upload } = useScreenshot(startBookScreenshot);
  // The buyer may close Razorpay and press the button again. Unchanged details then open the same order.
  const open = useRef<{ details: string; order: Placed } | null>(null);
  const picture = Boolean(upi) && canAttach;

  const { form, submit, busy } = useActionForm({
    schema: bookOrderSchema,
    defaults: { name: user?.name ?? "", phone: user?.phone ?? "", email: user?.email ?? "", address: "", pincode: "", quantity: 1, note: "", expected: price, screenshot: "", utr: "", website: "" },
    action: async (data): Promise<ActionResult<Placed>> => {
      const details = JSON.stringify(data);
      if (open.current?.details === details) return { ok: true, data: open.current.order };
      const sent = await upload();
      if (!sent.ok) return sent;
      const result = await orderBook(bookId, { ...data, screenshot: sent.data, expected: price * data.quantity });
      if (result.ok && result.data.checkout) open.current = { details, order: result.data };
      return result;
    },
    onDone: async ({ number, checkout }) => {
      if (checkout) {
        const payment = await payWithRazorpay(checkout);
        if (!payment.ok) return void toast.error(payment.error);
        if (payment.data === "closed") return void toast("Payment was not completed. You can try again any time.");
      }
      setPlaced(number);
    },
  });
  const [quantity, name, phone, address, pincode] = form.watch(["quantity", "name", "phone", "address", "pincode"]);
  const total = formatPrice(price * quantity, currency);
  const paying = stage === "payment";

  function go(next: Stage) {
    flushSync(() => setStage(next));
    panel.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (upi && !paying)
      return void form.handleSubmit(
        () => go("payment"),
        // A wrong UTR belongs to the next step, where it can be seen and corrected.
        (errors) => (Object.keys(errors).every((key) => key === "utr") ? go("payment") : void toast.error("Some fields need attention.")),
      )(event);
    if (!picture || file) return void submit(event);
    event.preventDefault();
    setMissing(true);
    void form.trigger().then((valid) => {
      if (valid) panel.current?.querySelector<HTMLInputElement>("input[type=file]")?.focus();
      else toast.error("Some fields need attention.");
    });
  }

  return (
    <FormProvider {...form}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-8">
        <aside aria-labelledby="order-summary" className="rounded-xl border bg-card p-5 lg:sticky lg:top-24 lg:order-last lg:p-6">
          <h2 id="order-summary" className="text-xl">Order summary</h2>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex w-20 shrink-0 justify-center">{cover}</div>
            <div className="min-w-0">
              <p className="leading-snug font-semibold">{title}</p>
              {byline && <p className="mt-1 text-sm text-muted-foreground">{byline}</p>}
              <p className="mt-1.5 text-sm tabular-nums">{formatPrice(price, currency)}{quantity > 1 && <span className="text-muted-foreground"> × {quantity}</span>}</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 border-t pt-4">
            {/* The amount must not change while the buyer is paying it. */}
            {paying || busy || placed !== null
              ? <p className="flex justify-between gap-4"><span className="text-muted-foreground">Copies</span><span className="font-semibold tabular-nums">{quantity}</span></p>
              : <Copies />}
            <p className="flex items-baseline justify-between gap-4 border-t pt-4"><span className="font-medium">Total</span><span aria-live="polite" className="text-2xl font-semibold tabular-nums">{total}</span></p>
          </div>
        </aside>

        {placed !== null ? (
          <SentMessage
            title={upi ? "Order received" : "Paid. Thank you!"} whatsapp={whatsapp} whatsappLabel={whatsappLabel}
            text={`${placed && `Your order number is ${placed}. `}${upi ? "We check your payment first, then send the book to your address." : "We will send the book to your address soon."}`}
          />
        ) : (
          <form ref={panel} onSubmit={onSubmit} noValidate className="relative min-w-0 rounded-xl border bg-card">
            {upi && <Progress stage={stage} />}
            <div className="p-5 sm:p-8">
              <h2 ref={heading} tabIndex={-1} className="text-2xl outline-none">{paying ? "Pay and send the screenshot" : "Where should we send it?"}</h2>

              {/* Both steps stay in the page, so nothing typed or chosen is lost when going back. */}
              <div hidden={paying}>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <TextField name="name" label="Full name" required autoComplete="name" />
                  <TextField name="phone" label="Phone or WhatsApp" required type="tel" autoComplete="tel" />
                  <TextareaField name="address" label="Full address" required rows={3} className="sm:col-span-2" hint="House, street, area, city and state." />
                  <TextField name="pincode" label="PIN code" required autoComplete="postal-code" inputMode="numeric" />
                  <TextField name="email" label="Email (optional)" type="email" autoComplete="email" hint="For updates about your order." />
                  {noteOpen
                    ? <TextareaField name="note" label="Note (optional)" rows={2} className="sm:col-span-2" />
                    : <Button type="button" variant="ghost" className="-ml-3 w-fit px-3 text-gold-text sm:col-span-2" onClick={() => setNoteOpen(true)}><Plus /> Add a note</Button>}
                </div>
              </div>

              {upi && (
                <div hidden={!paying}>
                  <div className="mt-5 flex items-start gap-3 rounded-lg border bg-background p-4 text-sm">
                    <MapPin className="mt-0.5 size-4.5 shrink-0 text-gold-text" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{name} · {phone}</p>
                      <p className="mt-0.5 text-muted-foreground">{address}, {pincode}</p>
                    </div>
                    <Button type="button" variant="ghost" size="sm" disabled={busy} className="-my-1.5 text-gold-text" aria-label="Edit delivery details" onClick={() => go("delivery")}>Edit</Button>
                  </div>
                  <section className="mt-8">
                    <h3 className="font-sans text-lg tracking-normal">Pay {total}</h3>
                    <div className="mt-4"><UpiDetails {...upi} /></div>
                  </section>
                  <section className="mt-8 border-t pt-8">
                    <h3 className="font-sans text-lg tracking-normal">After you have paid</h3>
                    <div className="mt-4 grid gap-5">
                      {picture && <ScreenshotField file={file} onChange={setFile} disabled={busy} missing={missing} />}
                      <TextField name="utr" label={picture ? "UTR or transaction ID (optional)" : "UTR or transaction ID"} required={!picture} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} placeholder="e.g. 412345678901" hint="Open the payment in your UPI app to find it. It is usually 12 digits." />
                    </div>
                  </section>
                </div>
              )}

              <Honeypot />
              <Button type="submit" variant="cta" size="lg" disabled={busy} className="mt-8 w-full">
                {upi && !paying ? <>Continue to payment <ArrowRight /></> : busy ? "One moment…" : upi ? "Place order" : `Pay ${total}`}
              </Button>
              <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                <ShieldCheck className="size-4 shrink-0 text-gold-text" aria-hidden="true" />
                {!upi ? "Pay with UPI, card or net banking in Razorpay's secure window." : paying ? "We check every payment ourselves before sending the book." : "No account needed. You pay in the next step."}
              </p>
            </div>
          </form>
        )}
      </div>
    </FormProvider>
  );
}
