"use client";

import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useRef, useState } from "react";
import { FilterChip } from "@/components/shared/filter-chip";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { GalleryItem } from "@/types";

/** `filter` is for the gallery page: album choices, and larger photos when there are enough of them. */
export function PhotoGrid({ photos, filter = false }: { photos: GalleryItem[]; filter?: boolean }) {
  const [album, setAlbum] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const swipeFrom = useRef<number | null>(null);
  const albums = [...new Set(photos.filter((p) => p.image).map((p) => p.album).filter(Boolean))];
  const shown = photos.filter((p) => p.image && (!album || p.album === album));
  const current = open === null ? null : shown[open];
  const step = (by: number) => setOpen((i) => (i === null ? null : (i + by + shown.length) % shown.length));
  const large = filter && photos.length > 4;

  return (
    <>
      {filter && albums.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {["", ...albums].map((a) => <FilterChip key={a} active={album === a} onClick={() => setAlbum(a)}>{a || "All"}</FilterChip>)}
        </div>
      )}
      <ul className={cn("reveal-items grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-5 md:gap-y-7", !large && "lg:grid-cols-4")}>
        {shown.map((p, i) => (
          <li key={p._id}>
            <button type="button" onClick={() => setOpen(i)} className="group block w-full rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <span className="relative block aspect-square overflow-hidden rounded-xl bg-deep">
                <MediaImage media={p.image!} alt={p.image!.alt || p.title} fill sizes={large ? "(min-width: 1024px) 370px, (min-width: 768px) 33vw, 50vw" : "(min-width: 1024px) 270px, (min-width: 768px) 33vw, 50vw"} className="object-cover transition-transform duration-500 group-hover:scale-103" />
                <span aria-hidden="true" className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-card text-card-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Expand className="size-4" /></span>
              </span>
              <span className="mt-2.5 block font-medium">{p.title}</span>
              {filter && !album && p.album && <span className="block text-sm text-muted-foreground">{p.album}</span>}
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={current !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="sm:max-w-4xl" onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
          onTouchStart={(e) => { swipeFrom.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
          onTouchEnd={(e) => {
            const moved = swipeFrom.current === null ? 0 : e.changedTouches[0].clientX - swipeFrom.current;
            swipeFrom.current = null;
            if (shown.length > 1 && Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
          }}>
          {current?.image && (
            <>
              <DialogTitle className="pr-10">{current.title}</DialogTitle>
              <DialogDescription className="sr-only">Photo {open! + 1} of {shown.length}</DialogDescription>
              <MediaImage media={current.image} alt={current.image.alt || current.title} sizes="(min-width: 900px) 860px, 100vw" className="max-h-[70dvh] w-full rounded-lg object-contain" />
              {shown.length > 1 && (
                <div className="flex items-center justify-between">
                  <Button variant="outline" size="icon" aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft /></Button>
                  <span aria-hidden="true" className="text-sm text-muted-foreground">{open! + 1} of {shown.length}</span>
                  <Button variant="outline" size="icon" aria-label="Next photo" onClick={() => step(1)}><ChevronRight /></Button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
