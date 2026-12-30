"use client";

import { CircleAlert, Info } from "lucide-react";
import Link from "next/link";
import { useWatch } from "react-hook-form";
import { NumberField, SelectField, SwitchField, TextareaField, TextField } from "@/components/forms/fields";
import { BookCard } from "@/components/shared/book-card";
import { orderWay, type BookSelling } from "@/lib/book-order";
import { CURRENCIES, type BookInput } from "@/lib/validations/content";
import { FormSection } from "./editor-shell";
import { MediaField } from "./media-field";

const wide = "sm:col-span-2";

/** The book form, with the card visitors will see beside it. */
export function BookFields({ selling }: { selling: BookSelling }) {
  const book = useWatch() as BookInput;
  const way = orderWay(book, selling);
  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        <FormSection title="Book details">
          <TextField name="title" label="Title" required className={wide} />
          <TextField name="author" label="Author" />
          <TextField name="language" label="Language" placeholder="Hindi" />
          <TextareaField name="description" label="Short description" hint={`What the book teaches and who it is for. ${book.description?.length ?? 0} of 400 characters.`} rows={4} className={wide} />
        </FormSection>
        <FormSection title="Cover" hint="Use the front cover only. A tall picture, about 800 by 1200 pixels, looks best.">
          <MediaField name="cover" label="Front cover" aspect={2 / 3} className={wide} />
        </FormSection>
        <FormSection title="Price and ordering">
          <NumberField name="price" label="Price" hint="Leave empty to hide the price. 0 shows Free." nullable />
          <SelectField name="currency" label="Currency" options={CURRENCIES} />
          <TextField name="buyUrl" label="Shop link (optional)" type="url" placeholder="https://www.amazon.in/..." hint="With a link, the button says Buy now and opens the shop. Leave it empty to sell the book yourself." className={wide} />
          {way !== "shop" && (
            <p className={`flex gap-2 rounded-lg bg-secondary px-4 py-3 text-sm ${wide}`}>
              {way === "contact" ? <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
              <span>
                {{
                  razorpay: "Buyers pay online with Razorpay.",
                  upi: "Buyers pay by QR code or UPI and send a screenshot.",
                  whatsapp: selling.mode === "whatsapp" ? "Buyers order on WhatsApp." : `Buyers order this book on WhatsApp, because ${book.price ? "UPI only works in rupees" : "it has no price"}.`,
                  contact: "No WhatsApp number is set, so the button opens the contact page.",
                }[way]}{" "}
                <Link href={`/jyotish-admin/settings?tab=${way === "contact" ? "contact" : "payments"}`} className="font-medium underline underline-offset-4">Change it in Settings</Link>
              </span>
            </p>
          )}
        </FormSection>
        <FormSection title="Publishing">
          <SwitchField name="visible" label="Show on the website" hint="Turn off to hide the book without deleting it." className={wide} />
        </FormSection>
      </div>
      <aside aria-label="Preview" className="max-w-xs xl:sticky xl:top-6 xl:self-start">
        <p className="mb-3 text-sm font-medium">Preview <span className="font-normal text-muted-foreground">{book.visible ? "as visitors see it" : "hidden from visitors"}</span></p>
        <div inert className={book.visible ? undefined : "opacity-60"}>
          <BookCard book={{ ...book, title: book.title || "Book title" }} selling={selling} />
        </div>
      </aside>
    </div>
  );
}
