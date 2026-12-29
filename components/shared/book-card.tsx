import { BookMarked } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, whatsappLink } from "@/lib/format";
import type { Book } from "@/types";
import { MediaImage } from "./media-image";

/** The button opens the shop link. Without one, the visitor orders on WhatsApp or through the contact page. */
export function BookCard({ book: b, whatsappNumber }: { book: Book; whatsappNumber: string }) {
  const whatsapp = whatsappLink(whatsappNumber, `Namaste, I would like to order the book: ${b.title}.`);
  const href = b.buyUrl || whatsapp || "/contact";
  const label = b.buyUrl ? "Buy now" : whatsapp ? "Order on WhatsApp" : "Ask about it";
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-card transition hover:border-gold/60 hover:shadow-lg">
      <div className="relative aspect-[4/5] bg-secondary">
        {b.cover ? (
          <MediaImage media={b.cover} alt="" fill sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw" className="object-contain p-4" />
        ) : (
          <BookMarked className="absolute inset-0 m-auto size-16 text-gold-text" strokeWidth={1} aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-2xl leading-tight">{b.title}</h3>
        {(b.author || b.language) && <p className="mt-1 text-sm text-muted-foreground">{[b.author, b.language].filter(Boolean).join(" · ")}</p>}
        {b.description && <p className="mt-3 text-muted-foreground">{b.description}</p>}
        <div className="mt-auto pt-5">
          {b.price !== null && <p className="mb-3 font-heading text-2xl font-semibold">{b.price === 0 ? "Free" : formatPrice(b.price, b.currency)}</p>}
          <Button asChild variant="cta" className="w-full">
            <a href={href} aria-label={`${label}: ${b.title}`} {...(href.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{label}</a>
          </Button>
        </div>
      </div>
    </article>
  );
}
