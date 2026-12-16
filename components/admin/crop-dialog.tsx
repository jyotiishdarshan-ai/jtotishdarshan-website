"use client";

import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const SHAPES: { label: string; value: number }[] = [{ label: "Wide 16:10", value: 1.6 }, { label: "Banner 3:1", value: 3 }, { label: "Square", value: 1 }, { label: "Portrait 4:5", value: 0.8 }];

async function cropToBlob(src: string, area: Area, type: string): Promise<Blob> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const scale = Math.min(1, 2400 / area.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  canvas.getContext("2d")!.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("crop failed"))), type === "image/png" ? "image/png" : "image/jpeg", 0.92));
}

type Props = { src: string; fileType: string; aspect?: number; onCancel: () => void; onDone: (blob: Blob | null) => void };

export function CropDialog({ src, fileType, aspect = 1.6, onCancel, onDone }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [shape, setShape] = useState(aspect);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Crop image</DialogTitle>
          <DialogDescription>Drag to move. Use the slider or pinch to zoom.</DialogDescription>
        </DialogHeader>
        <div className="relative h-[45dvh] overflow-hidden rounded-lg bg-black">
          <Cropper image={src} crop={crop} zoom={zoom} aspect={shape} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {SHAPES.map((s) => <Button key={s.label} type="button" size="sm" variant={shape === s.value ? "default" : "outline"} aria-pressed={shape === s.value} onClick={() => setShape(s.value)}>{s.label}</Button>)}
        </div>
        <label className="flex items-center gap-3">Zoom<input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-11 flex-1 accent-primary" /></label>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onDone(null)} disabled={busy}>Use whole image</Button>
          <Button type="button" disabled={!area || busy} onClick={async () => { setBusy(true); onDone(await cropToBlob(src, area!, fileType).catch(() => null)); }}>Crop and use</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
