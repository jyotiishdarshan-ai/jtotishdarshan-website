"use client";

import { Crop, FileText, FolderOpen, Trash2, Upload, Video } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { FieldShell, useField } from "@/components/forms/fields";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { UPLOAD_RULES, type UploadKind } from "@/lib/upload-rules";
import type { Media } from "@/lib/validations/common";
import { cn } from "@/lib/utils";
import { CropDialog } from "./crop-dialog";
import { MediaPicker } from "./media-picker";
import { useUpload } from "./use-upload";

type Props = {
  name: string; label: string; hint?: string; className?: string; kind?: UploadKind;
  /** Starting crop shape, width divided by height. */
  aspect?: number;
  /** For paid lessons: the file can only be opened through a signed link. */
  isPrivate?: boolean;
  required?: boolean;
};

const canCrop = (type: string) => ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(type);

export function MediaField({ name, label, hint, className, kind = "image", aspect, isPrivate = false, required }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { field, error } = useField(name);
  const media = field.value as Media | null;
  const { upload, progress } = useUpload(kind, isPrivate);
  const [cropping, setCropping] = useState<{ src: string; file: Blob; name: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const busy = progress !== null;

  async function send(file: Blob, fileName: string) {
    const result = await upload(file, fileName);
    if (!result.ok) return void toast.error(result.error);
    field.onChange({ ...result.data, alt: media?.alt ?? "" });
    toast.success("Uploaded. Save to apply the change.");
  }
  function choose(file: File | undefined) {
    if (!file) return;
    if (kind === "image" && canCrop(file.type)) setCropping({ src: URL.createObjectURL(file), file, name: file.name });
    else void send(file, file.name);
  }
  async function cropExisting() {
    try {
      const blob = await (await fetch(media!.url)).blob();
      setCropping({ src: URL.createObjectURL(blob), file: blob, name: "cropped" });
    } catch {
      toast.error("This image could not be opened for cropping. Upload it again instead.");
    }
  }
  function closeCrop() {
    if (cropping) URL.revokeObjectURL(cropping.src);
    setCropping(null);
  }

  return (
    <FieldShell id={id} label={label} hint={hint ?? UPLOAD_RULES[kind].label} required={required} error={error?.message} className={className}>
      <div className={cn("rounded-lg border border-dashed border-input bg-card p-3", error && "border-destructive")}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) choose(e.dataTransfer.files[0]); }}>
        {media && kind === "image" && <MediaImage media={media} alt={media.alt || ""} sizes="400px" className="mb-3 max-h-52 w-auto max-w-full rounded-md object-contain" />}
        {media && kind !== "image" && (
          <p className="mb-3 flex items-center gap-2 text-sm">{kind === "pdf" ? <FileText className="size-4" /> : <Video className="size-4" />}<span className="truncate">{media.publicId.split("/").pop()}</span>{media.bytes && <span className="text-muted-foreground">{(media.bytes / 1024 / 1024).toFixed(1)} MB</span>}</p>
        )}
        {busy && <div className="mb-3 grid gap-1.5"><Progress value={progress} aria-label="Upload progress" className="h-2" /><p className="text-sm text-muted-foreground" role="status">Uploading, {progress}%</p></div>}
        <div className="flex flex-wrap gap-2">
          <input ref={input} id={id} type="file" accept={UPLOAD_RULES[kind].accept} className="sr-only" tabIndex={-1} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}><Upload /> {media ? "Replace" : "Upload"}</Button>
          {!isPrivate && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setPicking(true)}><FolderOpen /> Library</Button>}
          {media && kind === "image" && media.format !== "svg" && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void cropExisting()}><Crop /> Crop</Button>}
          {media && <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => field.onChange(null)}><Trash2 /> Remove</Button>}
        </div>
        {media && kind === "image" && <Input aria-label={`${label}: describe the image`} placeholder="Describe the image for people who cannot see it" value={media.alt ?? ""} onChange={(e) => field.onChange({ ...media, alt: e.target.value })} className="mt-3" />}
      </div>
      {cropping && <CropDialog src={cropping.src} fileType={cropping.file.type} aspect={aspect} onCancel={closeCrop} onDone={(blob) => { const original = cropping; closeCrop(); void send(blob ?? original.file, original.name); }} />}
      {picking && <MediaPicker kind={kind} onClose={() => setPicking(false)} onPick={(m) => { field.onChange({ ...m, alt: media?.alt ?? "" }); setPicking(false); }} />}
    </FieldShell>
  );
}
