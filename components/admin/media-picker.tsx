"use client";

import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { listMedia, type LibraryItem } from "@/actions/admin/media";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { UploadKind } from "@/lib/upload-rules";
import type { Media } from "@/lib/validations/common";

/** Choose a file that is already in the media library. */
export function MediaPicker({ kind, onPick, onClose }: { kind: UploadKind; onPick: (media: Media) => void; onClose: () => void }) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function load(cursor: string | null) {
    const result = await listMedia(kind === "video" ? "video" : "image", cursor);
    if (!result.ok) return setError(result.error);
    setItems((old) => [...(cursor ? (old ?? []) : []), ...result.data.items]);
    setNext(result.data.next);
  }
  useEffect(() => {
    let live = true;
    listMedia(kind === "video" ? "video" : "image", null).then((result) => {
      if (!live) return;
      if (!result.ok) return setError(result.error);
      setItems(result.data.items);
      setNext(result.data.next);
    });
    return () => { live = false; };
  }, [kind]);

  const shown = items?.filter((i) => i.deliveryType === "upload" && (kind === "pdf") === (i.format === "pdf"));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader><DialogTitle>Media library</DialogTitle><DialogDescription>Choose a file you uploaded before.</DialogDescription></DialogHeader>
        {error && <p className="rounded-lg border p-4">{error}</p>}
        {!error && !shown && <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>}
        {shown && !shown.length && <p className="py-8 text-center text-muted-foreground">Nothing here yet. Upload a file first.</p>}
        {shown && shown.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shown.map((m) => (
              <li key={m.publicId}>
                <button type="button" onClick={() => onPick({ publicId: m.publicId, url: m.url, resourceType: m.resourceType, deliveryType: m.deliveryType, format: m.format, width: m.width, height: m.height, bytes: m.bytes })} className="block w-full overflow-hidden rounded-lg border text-left outline-none focus-visible:ring-3 focus-visible:ring-ring">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already a small Cloudinary thumbnail */}
                  {m.format === "pdf" ? <span className="grid aspect-[4/3] place-items-center bg-muted"><FileText /></span> : <img src={m.previewUrl} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />}
                  <span className="block truncate p-2 text-xs">{m.publicId.split("/").pop()}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {next && <Button type="button" variant="outline" onClick={() => void load(next)}>Show more</Button>}
      </DialogContent>
    </Dialog>
  );
}
