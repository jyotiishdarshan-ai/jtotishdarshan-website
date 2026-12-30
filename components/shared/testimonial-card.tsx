import { Star } from "lucide-react";
import { embedUrl } from "@/lib/format";
import type { Testimonial } from "@/types";
import { MediaImage } from "./media-image";

export function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5 text-gold" role="img" aria-label={`Rated ${rating} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-4" fill={i < rating ? "currentColor" : "none"} aria-hidden="true" />)}
    </div>
  );
}

export function TestimonialCard({ item }: { item: Testimonial }) {
  const embed = item.kind === "video" && item.videoUrl ? embedUrl(item.videoUrl) : null;
  return (
    <figure className="flex h-full flex-col rounded-xl border bg-card p-6 transition-colors duration-300 hover:border-gold/60">
      {embed && <iframe src={embed} title={`Video from ${item.name}`} loading="lazy" allowFullScreen className="mb-5 aspect-video w-full rounded-lg" />}
      {!embed && item.kind === "video" && item.video && <video src={item.video.url} controls preload="none" aria-label={`Video from ${item.name}`} className="mb-5 aspect-video w-full rounded-lg bg-black" />}
      <Stars rating={item.rating} />
      {item.quote && <blockquote className="mt-3 font-heading text-xl leading-relaxed">{item.quote}</blockquote>}
      <figcaption className="mt-auto flex items-center gap-3 pt-5">
        {item.photo && <span className="relative size-11 shrink-0 overflow-hidden rounded-full"><MediaImage media={item.photo} alt="" fill sizes="44px" className="object-cover" /></span>}
        <span>
          <span className="block font-semibold">{item.name}</span>
          {item.role && <span className="block text-sm text-muted-foreground">{item.role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}
