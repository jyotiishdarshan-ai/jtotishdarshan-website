"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const copy = () => navigator.clipboard.writeText(text).then(() => toast.success(done), () => toast.error("Could not copy. Select the text instead."));
  return <Button type="button" variant="ghost" size="icon-sm" onClick={() => void copy()} aria-label={label} title={label}><Copy /></Button>;
}
