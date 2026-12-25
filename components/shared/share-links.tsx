"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Button } from "@/components/ui/button";

export function ShareLinks({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Copy the link from the address bar instead.");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="outline"><a href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-4.5" /> Share on WhatsApp</a></Button>
      <Button type="button" variant="outline" onClick={copy}>{copied ? <Check /> : <Link2 />} <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span></Button>
    </div>
  );
}
