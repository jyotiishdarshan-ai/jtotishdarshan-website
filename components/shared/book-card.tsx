import { BookMarked, ExternalLink, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { orderWay, type BookSelling } from "@/lib/book-order";
import { formatPrice, whatsappLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Book } from "@/types";
import { WhatsAppIcon } from "./brand-icons";
import { ClampedText } from "./clamped-text";
import { MediaImage } from "./media-image";

/** The cover as a small book. Its height comes from --cover-height. */
export function BookCover({ book: b, className }: { book: Pick<Book, "title" | "cover">; className: string }) {
  const ratio = b.cover?.width && b.cover.height ? b.cover.width / b.cover.height : 2 / 3;
  return (
    // The frame takes the picture's own shape, so any cover is shown whole and nothing moves while it loads.
    <div
      className={cn("relative overflow-hidden rounded-l-xs rounded-r-md shadow-[0_12px_28px_-8px_rgb(0_0_0/0.5)]", className)}
      style={{ aspectRatio: ratio, width: `min(100%, calc(var(--cover-height) * ${ratio}))` }}
    >
      {b.cover ? (
        <MediaImage media={b.cover} alt="" fill sizes="320px" className="object-contain" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-4 bg-deep p-[8%] text-center text-deep-foreground">
          <BookMarked className="size-9 max-w-full text-deep-gold" strokeWidth={1.25} aria-hidden="true" />
          <span className="line-clamp-4 font-heading text-lg leading-snug" aria-hidden="true">{b.title}</span>
        </div>
      )}
      <span className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-linear-to-r from-black/30 via-white/15 to-transparent" aria-hidden="true" />
    </div>
  );
}

type Props = {
  /** No _id in the admin's preview of a new book. */
  book: Pick<Book, "title" | "author" | "language" | "description" | "cover" | "price" | "currency" | "buyUrl"> & { _id?: string };
  selling: BookSelling;
  /** Cover beside the text, for a list of one book. */
  wide?: boolean;
};

export function BookCard({ book: b, selling, wide = false }: Props) {
  const way = orderWay(b, selling);
  const order = { label: "Order now", href: `/books/${b._id ?? "new"}/order`, Icon: ShoppingBag };
  const { label, href, Icon } = {
    shop: { label: "Buy now", href: b.buyUrl, Icon: ExternalLink },
    razorpay: order,
    upi: order,
    whatsapp: { label: "Order on WhatsApp", href: whatsappLink(selling.whatsappNumber, `Namaste, I would like to order the book: ${b.title}.`), Icon: WhatsAppIcon },
    contact: { label: "Ask about it", href: "/contact", Icon: null },
  }[way];
  const content = <>{Icon && <Icon className="size-4.5" aria-hidden="true" />}{label}</>;
  return (
    <article className={cn("group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition duration-300 hover:border-gold/60 hover:shadow-lg motion-safe:hover:-translate-y-1", wide && "md:flex-row")}>
      <div className={cn("flex h-72 shrink-0 items-center justify-center bg-secondary p-6", wide && "md:h-auto md:min-h-96 md:w-[38%] md:p-10")}>
        <BookCover book={b} className={cn("transition-transform duration-500 [--cover-height:15rem] motion-safe:group-hover:-rotate-2 motion-safe:group-hover:scale-103", wide && "md:[--cover-height:20rem]")} />
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col p-5", wide && "md:justify-center md:p-10")}>
        {b.language && <p className="mb-1 text-sm font-medium text-gold-text">{b.language}</p>}
        <h3 className={cn("text-2xl leading-tight tracking-normal", wide && "md:text-4xl")}>{b.title}</h3>
        {b.author && <p className="mt-1.5 text-sm text-muted-foreground">by {b.author}</p>}
        {b.description && <ClampedText text={b.description} className={cn("mt-3 text-muted-foreground", wide && "md:mt-5 md:max-w-prose")} />}
        <div className={cn("mt-auto pt-5", wide && "md:mt-0 md:flex md:flex-wrap md:items-center md:gap-x-6 md:gap-y-4 md:pt-8")}>
          {b.price !== null && <p className={cn("mb-4 text-xl font-semibold tabular-nums", wide && "md:mb-0 md:text-2xl")}>{b.price === 0 ? "Free" : formatPrice(b.price, b.currency)}</p>}
          <Button asChild variant="cta" size={wide ? "lg" : "default"} className={cn("w-full", wide && "md:w-auto")}>
            {href.startsWith("/")
              ? <Link href={href} aria-label={`${label}: ${b.title}`}>{content}</Link>
              : <a href={href} aria-label={`${label}: ${b.title}`} target="_blank" rel="noopener noreferrer">{content}</a>}
          </Button>
        </div>
      </div>
    </article>
  );
}
