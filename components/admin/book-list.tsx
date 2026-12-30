"use client";

import { BookMarked, CircleAlert, CreditCard, ExternalLink, Eye, EyeOff, MessageSquare, Package, Pencil, Plus, QrCode, Search, Settings, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteContent, reorderContent, toggleContent } from "@/actions/admin/content";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { actionError } from "@/lib/action-error";
import type { BookRow } from "@/lib/admin-sections";
import type { BookSelling, OrderWay } from "@/lib/book-order";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/types";
import { Confirm } from "./confirm";
import { SortableItem, SortableList } from "./sortable";

const filters = [
  { value: "all", label: "All", test: () => true },
  { value: "visible", label: "Live", test: (b: BookRow) => b.visible },
  { value: "hidden", label: "Hidden", test: (b: BookRow) => !b.visible },
] as const;
type Filter = (typeof filters)[number]["value"];

const ORDER_LABELS: Record<OrderWay, string> = { whatsapp: "Orders on WhatsApp", upi: "QR code or UPI", razorpay: "Razorpay", shop: "Shop link", contact: "Contact page" };
const ORDER_ICONS = { whatsapp: WhatsAppIcon, upi: QrCode, razorpay: CreditCard, shop: ExternalLink, contact: MessageSquare };

type Props = { rows: BookRow[]; /** How buyers pay, chosen in Settings. */ mode: BookSelling["mode"]; /** How many books the homepage shows. Null when its books section is off. */ limit: number | null };

export function BookList({ rows: initial, mode, limit }: Props) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [source, setSource] = useState(initial);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deleting, setDeleting] = useState<BookRow | null>(null);
  const [busy, start] = useTransition();

  // Fresh data from the server replaces the local copy
  if (source !== initial) {
    setSource(initial);
    setRows(initial);
  }

  const run = (action: () => Promise<ActionResult<unknown>>, undo?: () => void) =>
    start(async () => {
      const result = await action().catch((error: unknown) => ({ ok: false as const, error: actionError(error) }));
      if (result.ok) toast.success(result.message);
      else {
        undo?.();
        toast.error(result.error);
      }
      router.refresh();
    });

  function move(from: number, to: number) {
    const before = rows;
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    setRows(next);
    run(() => reorderContent("book", next.map((r) => r.id)), () => setRows(before));
  }
  function toggle(row: BookRow, visible: boolean) {
    const before = rows;
    setRows(rows.map((r) => (r.id === row.id ? { ...r, visible } : r)));
    run(() => toggleContent("book", row.id, "visible", visible), () => setRows(before));
  }

  if (!rows.length)
    return (
      <div className="rounded-xl border border-dashed px-6 py-16 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><BookMarked className="size-5" aria-hidden="true" /></span>
        <h2 className="mt-4 text-2xl">No books yet</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">Add a cover, a price and a short description. People can order on WhatsApp or through your shop link.</p>
        <Button asChild className="mt-6"><Link href="/jyotish-admin/books/new"><Plus /> Add book</Link></Button>
      </div>
    );

  const live = rows.filter((r) => r.visible);
  const word = search.toLowerCase().trim();
  const test = filters.find((f) => f.value === filter)!.test;
  const shown = rows.filter((r) => test(r) && (!word || `${r.title} ${r.author} ${r.language}`.toLowerCase().includes(word)));
  const canSort = rows.length > 1 && filter === "all" && !word;
  const notice =
    limit === null ? "The Books section is switched off, so visitors cannot see these books."
    : live.length > limit ? `The homepage shows only the first ${limit} of your ${live.length} live books.`
    : null;

  return (
    <>
      {notice && (
        <p className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-amber-600/40 bg-amber-500/10 px-4 py-3 text-sm">
          <CircleAlert className="size-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          {notice} <Link href="/jyotish-admin/homepage" className="font-medium underline underline-offset-4">Change it in Homepage</Link>
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3">
        <p className="text-sm"><span className="text-muted-foreground">Buyers pay by</span> <span className="font-medium">{{ whatsapp: "WhatsApp message", upi: "QR code or UPI, with a screenshot", razorpay: "Razorpay" }[mode]}</span></p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link href="/jyotish-admin/settings?tab=payments"><Settings /> Change</Link></Button>
          <Button asChild variant="outline" size="sm"><Link href="/jyotish-admin/book-orders"><Package /> Book orders</Link></Button>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card" aria-busy={busy}>
        <div className="flex flex-col gap-3 border-b p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Show books">
            {filters.map((f) => (
              <button
                key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}
                className={cn("flex min-h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring", filter === f.value && "bg-background text-foreground shadow-sm")}
              >
                {f.label}<span className="rounded-full bg-foreground/10 px-1.5 text-xs tabular-nums">{rows.filter(f.test).length}</span>
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" aria-label="Search books" placeholder="Search title or author" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>

        <div className="divide-y">
          <SortableList ids={shown.map((r) => r.id)} onMove={move}>
            {shown.map((row) => {
              const edit = `/jyotish-admin/books/${row.id}`;
              const missing = [!row.image && "cover", !row.described && "description", !row.price && "price"].filter(Boolean).join(", ");
              const OrderIcon = ORDER_ICONS[row.order];
              const StatusIcon = row.visible ? Eye : EyeOff;
              return (
                <SortableItem key={row.id} id={row.id} label={row.title} disabled={!canSort} className="items-center bg-card p-3 sm:px-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <span className="relative grid h-21 w-14 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted text-muted-foreground">
                        {row.image ? <MediaImage media={row.image} alt="" fill sizes="56px" className="object-contain" /> : <BookMarked className="size-5" aria-hidden="true" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link href={edit} className="line-clamp-2 font-medium underline-offset-4 hover:underline">{row.title}</Link>
                        <p className="line-clamp-1 text-sm text-muted-foreground">{[row.author, row.language].filter(Boolean).join(" · ") || "No author"}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
                          {row.price && <span className="font-medium tabular-nums">{row.price}</span>}
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <OrderIcon className="size-3.5" aria-hidden="true" />
                            {ORDER_LABELS[row.order]}
                          </span>
                        </p>
                        {missing && <p className="mt-1 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400"><CircleAlert className="size-3 shrink-0" aria-hidden="true" /> Missing: {missing}</p>}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 md:shrink-0 md:gap-5">
                      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                        <Switch checked={row.visible} disabled={busy} aria-label={`Show on the website: ${row.title}`} onCheckedChange={(v) => toggle(row, v)} />
                        <span className={cn("inline-flex w-18 items-center gap-1.5", row.visible ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}><StatusIcon className="size-4" aria-hidden="true" />{row.visible ? "Live" : "Hidden"}</span>
                      </label>
                      <div className="flex items-center gap-1">
                        <Button asChild variant="outline" size="sm"><Link href={edit} aria-label={`Edit ${row.title}`}><Pencil /> Edit</Link></Button>
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" disabled={busy} aria-label={`Delete ${row.title}`} title="Delete" onClick={() => setDeleting(row)}><Trash2 /></Button>
                      </div>
                    </div>
                  </div>
                </SortableItem>
              );
            })}
          </SortableList>
        </div>
        {!shown.length && (
          <div className="p-10 text-center">
            <p className="font-medium">No book matches</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => { setSearch(""); setFilter("all"); }}>Show all books</Button>
          </div>
        )}
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Showing {shown.length} of {plural(rows.length, "book")}{canSort && ". Drag the handle to change the order on the website."}
        </p>
      </div>
      <Confirm open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)} title="Delete this book permanently?" action="Delete"
        text={`"${deleting?.title}" and files used only here will be deleted. This cannot be undone. To hide it for now, switch it off instead.`}
        onConfirm={() => { const row = deleting!; setDeleting(null); run(() => deleteContent("book", row.id)); }} />
    </>
  );
}
