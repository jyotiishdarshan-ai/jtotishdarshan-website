"use client";

import { Copy, FileText, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { deleteMedia, listMedia, type LibraryItem } from "@/actions/admin/media";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";
import { Confirm } from "./confirm";
import { useUpload } from "./use-upload";

const fileSize = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
const fileKind = (type: "image" | "video", file: File): UploadKind => (type === "video" ? "video" : file.type === "application/pdf" ? "pdf" : "image");

function UploadButton({ type, onDone }: { type: "image" | "video"; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const uploaders = { image: useUpload("image"), video: useUpload("video"), pdf: useUpload("pdf") };
  const progress = uploaders.image.progress ?? uploaders.video.progress ?? uploaders.pdf.progress;
  async function send(files: File[]) {
    for (const file of files) {
      const result = await uploaders[fileKind(type, file)].upload(file, file.name);
      if (result.ok) toast.success(`${file.name} uploaded`);
      else toast.error(`${file.name}: ${result.error}`);
    }
    onDone();
  }
  return (
    <div className="flex items-center gap-3">
      {progress !== null && <Progress value={progress} aria-label="Upload progress" className="h-2 w-32" />}
      <input ref={input} type="file" multiple className="sr-only" tabIndex={-1} aria-label="Choose files" accept={type === "video" ? UPLOAD_RULES.video.accept : `${UPLOAD_RULES.image.accept},${UPLOAD_RULES.pdf.accept}`} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void send(files); }} />
      <Button type="button" disabled={progress !== null} onClick={() => input.current?.click()}><Upload /> Upload</Button>
    </div>
  );
}

export function MediaLibrary({ type }: { type: "image" | "video" }) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    listMedia(type, null).then((r) => {
      if (!live) return;
      if (!r.ok) return setError(r.error);
      setItems(r.data.items);
      setNext(r.data.next);
    }).catch(() => live && setError("We could not reach the server. Please try again."));
    return () => { live = false; };
  }, [type, version]);

  async function more() {
    const r = await listMedia(type, next);
    if (!r.ok) return void toast.error(r.error);
    setItems((old) => [...(old ?? []), ...r.data.items]);
    setNext(r.data.next);
  }
  async function remove(item: LibraryItem) {
    const r = await deleteMedia(item.publicId, item.resourceType, item.deliveryType);
    if (!r.ok) return void toast.error(r.error);
    toast.success(r.message);
    setItems((old) => old?.filter((i) => i.publicId !== item.publicId) ?? null);
  }
  const copy = (url: string) => navigator.clipboard.writeText(url).then(() => toast.success("Link copied"), () => toast.error("The link could not be copied."));

  if (error) return <EmptyState title="The library is not available" text={error} />;
  return (
    <>
      <div className="mb-5 flex justify-end"><UploadButton type={type} onDone={() => setVersion((v) => v + 1)} /></div>
      {!items && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" role="status" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>}
      {items && !items.length && <EmptyState title="Nothing uploaded yet" text="Files you upload here or in any form show up in this list." />}
      {items && items.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => {
            const name = m.publicId.split("/").pop()!;
            return (
              <li key={m.publicId} className="overflow-hidden rounded-xl border bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element -- already a small Cloudinary thumbnail */}
                {m.format === "pdf" ? <div className="grid aspect-[4/3] place-items-center bg-muted"><FileText className="size-8 text-muted-foreground" /></div> : <img src={m.previewUrl} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />}
                <div className="p-3">
                  <p className="truncate text-sm" title={name}>{name}</p>
                  <p className="text-xs text-muted-foreground">{m.format?.toUpperCase()}, {fileSize(m.bytes ?? 0)}</p>
                  <div className="mt-1 flex min-h-11 items-center justify-between">
                    <Badge variant={m.inUse ? "default" : "outline"}>{m.inUse ? "In use" : "Not used"}</Badge>
                    <span className="flex">
                      {m.deliveryType === "upload" && <Button type="button" variant="ghost" size="icon" aria-label={`Copy link to ${name}`} onClick={() => void copy(m.url)}><Copy /></Button>}
                      {!m.inUse && <Confirm title="Delete this file?" text="It will be removed from Cloudinary. This cannot be undone." action="Delete file" onConfirm={() => remove(m)}><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${name}`}><Trash2 /></Button></Confirm>}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {next && <Button type="button" variant="outline" className="mt-6" onClick={() => void more()}>Show more</Button>}
    </>
  );
}
