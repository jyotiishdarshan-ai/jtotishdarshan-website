"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { GalleryItem } from "@/types";

export function PhotoGrid({ photos, filter = false }: { photos: GalleryItem[]; filter?: boolean }) {
  const [album, setAlbum] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const albums = [...new Set(photos.map((p) => p.album).filter(Boolean))];
  const shown = photos.filter((p) => p.image && (!album || p.album === album));
  const current = open === null ? null : shown[open];
  const step = (by: number) => setOpen((i) => (i === null ? null : (i + by + shown.length) % shown.length));
  const chip = "min-h-11 rounded-lg border px-4 text-sm transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";

  return (
    <>
      {filter && albums.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {["", ...albums].map((a) => <button key={a} type="button" className={chip} aria-pressed={album === a} onClick={() => setAlbum(a)}>{a || "All"}</button>)}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {shown.map((p, i) => (
          <li key={p._id}>
            <button type="button" onClick={() => setOpen(i)} className="group block w-full rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <span className="relative block aspect-square overflow-hidden rounded-xl bg-deep">
                <MediaImage media={p.image!} alt={p.image!.alt || p.title} fill sizes="(min-width: 1024px) 270px, (min-width: 768px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-103" />
              </span>
              <span className="mt-2 block text-sm text-muted-foreground">{p.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={current !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="sm:max-w-4xl" onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
          {current?.image && (
            <>
              <DialogTitle className="pr-10">{current.title}</DialogTitle>
              <DialogDescription className="sr-only">Photo {open! + 1} of {shown.length}</DialogDescription>
              <MediaImage media={current.image} alt={current.image.alt || current.title} sizes="(min-width: 900px) 860px, 100vw" className="max-h-[70dvh] w-full rounded-lg object-contain" />
              {shown.length > 1 && (
                <div className="flex justify-between">
                  <Button variant="outline" size="icon" aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft /></Button>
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
