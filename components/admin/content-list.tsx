"use client";

import { Copy, EllipsisVertical, ExternalLink, ImageOff, Pencil, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteContent, duplicateCourse, reorderContent, toggleContent } from "@/actions/admin/content";
import { EmptyState } from "@/components/shared/empty-state";
import { MediaImage } from "@/components/shared/media-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { actionError } from "@/lib/action-error";
import type { Row } from "@/lib/admin-sections";
import type { ContentKind } from "@/lib/content-registry";
import type { ActionResult } from "@/types";
import { Confirm } from "./confirm";
import { SortableItem, SortableList } from "./sortable";

type Props = { kind: ContentKind; section: string; rows: Row[]; sortable: boolean; empty: string; addLabel: string };

export function ContentList({ kind, section, rows: initial, sortable, empty, addLabel }: Props) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [source, setSource] = useState(initial);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<Row | null>(null);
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
    run(() => reorderContent(kind, next.map((r) => r.id)), () => setRows(before));
  }
  function toggle(row: Row, field: string, value: boolean) {
    const before = rows;
    setRows(rows.map((r) => (r.id === row.id ? { ...r, toggles: r.toggles.map((t) => (t.field === field ? { ...t, value } : t)) } : r)));
    run(() => toggleContent(kind, row.id, field, value), () => setRows(before));
  }
  const duplicate = (row: Row) =>
    start(async () => {
      const result = await duplicateCourse(row.id);
      if (!result.ok) return void toast.error(result.error);
      toast.success(result.message);
      router.push(`/jyotish-admin/${section}/${result.data.id}`);
    });

  if (!rows.length) return <EmptyState title="Nothing here yet" text={empty}><Button asChild><Link href={`/jyotish-admin/${section}/new`}>{addLabel}</Link></Button></EmptyState>;

  const word = search.toLowerCase().trim();
  const shown = rows.filter((r) => !word || `${r.title} ${r.detail}`.toLowerCase().includes(word));
  return (
    <>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
        <Input type="search" aria-label="Search this list" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>
      <div className="divide-y rounded-xl border bg-card" aria-busy={busy}>
        <SortableList ids={shown.map((r) => r.id)} onMove={move}>
          {shown.map((row) => {
            const edit = `/jyotish-admin/${section}/${row.id}`;
            return (
              <SortableItem key={row.id} id={row.id} label={row.title} disabled={!sortable || Boolean(word)} className="items-center bg-card p-2 first:rounded-t-xl last:rounded-b-xl sm:p-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {"image" in row && (
                    <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                      {row.image ? <MediaImage media={row.image} alt="" fill sizes="56px" className="object-cover" /> : <ImageOff className="size-4" aria-hidden="true" />}
                    </span>
                  )}
                  <div className="min-w-0 flex-1 basis-40">
                    <Link href={edit} className="line-clamp-2 font-medium underline-offset-4 hover:underline">{row.title}</Link>
                    <p className="line-clamp-1 text-sm text-muted-foreground">{row.detail}</p>
                  </div>
                  {row.badge && <Badge variant="secondary">{row.badge}</Badge>}
                  <div className="flex items-center gap-4 max-sm:w-full max-sm:justify-end">
                    {row.toggles.map((t) => (
                      <label key={t.field} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                        {t.label}
                        <Switch checked={t.value} disabled={busy} aria-label={`${t.label}: ${row.title}`} onCheckedChange={(v) => toggle(row, t.field, v)} />
                      </label>
                    ))}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`More actions for ${row.title}`}><EllipsisVertical /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild><Link href={edit}><Pencil /> Edit</Link></DropdownMenuItem>
                        {row.viewHref && <DropdownMenuItem asChild><a href={row.viewHref} target="_blank"><ExternalLink /> View on website</a></DropdownMenuItem>}
                        {kind === "course" && <DropdownMenuItem onSelect={() => duplicate(row)}><Copy /> Duplicate</DropdownMenuItem>}
                        <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(row)}><Trash2 /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </SortableItem>
            );
          })}
        </SortableList>
        {!shown.length && <p className="p-8 text-center text-muted-foreground">Nothing matches “{search}”.</p>}
      </div>
      <Confirm open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)} title="Delete this permanently?" text={`"${deleting?.title}" and files used only here will be deleted. This cannot be undone.`} action="Delete"
        onConfirm={() => { const row = deleting!; setDeleting(null); run(() => deleteContent(kind, row.id)); }} />
    </>
  );
}
