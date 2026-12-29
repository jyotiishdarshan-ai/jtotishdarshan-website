"use client";

import { BookOpen, CircleAlert, Copy, EllipsisVertical, ExternalLink, FilePen, Globe, ImageOff, Layers, Pencil, Plus, Search, Star, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteContent, duplicateCourse, toggleContent } from "@/actions/admin/content";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { actionError } from "@/lib/action-error";
import type { CourseRow } from "@/lib/admin-sections";
import { formatDate, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/types";
import { Confirm } from "./confirm";

const filters = [
  { value: "all", label: "All", test: () => true },
  { value: "published", label: "Published", test: (c: CourseRow) => c.published },
  { value: "draft", label: "Drafts", test: (c: CourseRow) => !c.published },
  { value: "featured", label: "Featured", test: (c: CourseRow) => c.featured },
] as const;
type Filter = (typeof filters)[number]["value"];

const sorts = {
  updated: { label: "Recently updated", fn: (a: CourseRow, b: CourseRow) => b.updatedAt.localeCompare(a.updatedAt) },
  title: { label: "Title A to Z", fn: (a: CourseRow, b: CourseRow) => a.title.localeCompare(b.title) },
  students: { label: "Most students", fn: (a: CourseRow, b: CourseRow) => b.students - a.students },
  price: { label: "Highest price", fn: (a: CourseRow, b: CourseRow) => b.amount - a.amount },
};
type Sort = keyof typeof sorts;

export function CourseList({ rows: initial }: { rows: CourseRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [source, setSource] = useState(initial);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("updated");
  const [deleting, setDeleting] = useState<CourseRow | null>(null);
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

  function toggle(row: CourseRow, field: "published" | "featured", value: boolean) {
    const before = rows;
    setRows(rows.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)));
    run(() => toggleContent("course", row.id, field === "published" ? "status" : "featured", value), () => setRows(before));
  }
  const duplicate = (row: CourseRow) =>
    start(async () => {
      const result = await duplicateCourse(row.id).catch((error: unknown) => ({ ok: false as const, error: actionError(error) }));
      if (!result.ok) return void toast.error(result.error);
      toast.success(result.message);
      router.push(`/jyotish-admin/courses/${result.data.id}`);
    });

  const stats = [
    { label: "Total courses", value: rows.length, icon: BookOpen },
    { label: "Published", value: rows.filter((r) => r.published).length, icon: Globe },
    { label: "Drafts", value: rows.filter((r) => !r.published).length, icon: FilePen },
    { label: "Active students", value: rows.reduce((n, r) => n + r.students, 0), icon: Users },
  ];

  if (!rows.length)
    return (
      <div className="rounded-xl border border-dashed px-6 py-16 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><BookOpen className="size-5" aria-hidden="true" /></span>
        <h2 className="mt-4 text-2xl">No courses yet</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">Add your first course, build its curriculum and publish it when it is ready to sell.</p>
        <Button asChild className="mt-6"><Link href="/jyotish-admin/courses/new"><Plus /> Add course</Link></Button>
      </div>
    );

  const word = search.toLowerCase().trim();
  const test = filters.find((f) => f.value === filter)!.test;
  const shown = rows
    .filter((r) => test(r) && (!word || `${r.title} ${r.slug} ${r.category ?? ""} ${r.level} ${r.language}`.toLowerCase().includes(word)))
    .sort(sorts[sort].fn);

  const actions = (row: CourseRow) => (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="outline" size="sm"><Link href={`/jyotish-admin/courses/${row.id}`}><Pencil /> Edit</Link></Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`More actions for ${row.title}`}><EllipsisVertical /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {row.viewHref ? (
            <DropdownMenuItem asChild><a href={row.viewHref} target="_blank" rel="noreferrer"><ExternalLink /> View on website</a></DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled><ExternalLink /> Publish to view on website</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => duplicate(row)}><Copy /> Duplicate as draft</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(row)}><Trash2 /> Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  const thumb = (row: CourseRow, size: string) => (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted text-muted-foreground", size)}>
      {row.image ? <MediaImage media={row.image} alt="" fill sizes="96px" className="object-cover" /> : <ImageOff className="size-4" aria-hidden="true" />}
    </span>
  );

  const status = (row: CourseRow) => (
    <div className="flex flex-col gap-1">
      <label className="flex min-h-9 w-fit cursor-pointer items-center gap-2">
        <Switch checked={row.published} disabled={busy} aria-label={`Published: ${row.title}`} onCheckedChange={(v) => toggle(row, "published", v)} />
        <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", row.published ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
          <span className={cn("size-1.5 rounded-full", row.published ? "bg-emerald-600 dark:bg-emerald-400" : "bg-muted-foreground/60")} aria-hidden="true" />
          {row.published ? "Live" : "Draft"}
        </span>
      </label>
      {!row.published && !row.ready && (
        <span className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400"><CircleAlert className="size-3" aria-hidden="true" /> Needs short description</span>
      )}
    </div>
  );

  const featured = (row: CourseRow) => (
    <Button
      variant="ghost" size="icon" disabled={busy} aria-pressed={row.featured}
      aria-label={row.featured ? `Remove ${row.title} from featured` : `Feature ${row.title} on the homepage`}
      title={row.featured ? "Featured on the homepage" : "Not featured"}
      onClick={() => toggle(row, "featured", !row.featured)}
    >
      <Star className={cn(row.featured ? "fill-gold text-gold" : "text-muted-foreground")} />
    </Button>
  );

  const price = (row: CourseRow) => (
    <div className="whitespace-nowrap">
      <span className={cn("font-medium", row.free && "text-emerald-700 dark:text-emerald-400")}>{row.price}</span>
      {row.was && <span className="ml-1.5 text-xs text-muted-foreground line-through">{row.was}</span>}
    </div>
  );

  return (
    <>
      <ul className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="flex items-center gap-3 rounded-xl border bg-card p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground max-sm:hidden"><s.icon className="size-4" aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block truncate text-sm text-muted-foreground">{s.label}</span>
              <span className="block font-heading text-2xl leading-tight font-semibold tabular-nums">{s.value}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="overflow-hidden rounded-xl border bg-card" aria-busy={busy}>
        <div className="flex flex-col gap-3 border-b p-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Show courses">
            {filters.map((f) => {
              const count = rows.filter(f.test).length;
              return (
                <button
                  key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}
                  className={cn("flex min-h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring", filter === f.value && "bg-background text-foreground shadow-sm")}
                >
                  {f.label}<span className="rounded-full bg-foreground/10 px-1.5 text-xs tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" aria-label="Search courses" placeholder="Search title, category, level" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
              <SelectTrigger aria-label="Sort courses" className="sm:w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(sorts).map(([value, s]) => <SelectItem key={value} value={value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {shown.length ? (
          <>
            {/* Wide screens: a table */}
            <table className="w-full text-sm max-xl:hidden">
              <thead className="bg-muted/50 text-left text-xs tracking-wide text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Course</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Price</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Content</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Students</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-1 py-2.5 text-center font-medium">Featured</th>
                  <th scope="col" className="px-4 py-2.5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shown.map((row) => (
                  <tr key={row.id} className="align-middle transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {thumb(row, "h-12 w-20")}
                        <div className="min-w-0">
                          <Link href={`/jyotish-admin/courses/${row.id}`} className="line-clamp-2 font-medium underline-offset-4 hover:underline">{row.title}</Link>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {[row.category ?? "No category", row.level, row.language].join(" · ")}
                          </p>
                          <p className="text-xs text-muted-foreground">Updated {formatDate(row.updatedAt)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">{price(row)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="flex items-center gap-1.5"><BookOpen className="size-3.5 text-muted-foreground" aria-hidden="true" />{plural(row.lessons, "lesson")}</span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Layers className="size-3.5" aria-hidden="true" />{plural(row.modules, "module")}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">{row.students}</td>
                    <td className="px-3 py-3">{status(row)}</td>
                    <td className="px-1 py-3 text-center">{featured(row)}</td>
                    <td className="px-4 py-3">{actions(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Narrower screens: cards */}
            <ul className="divide-y xl:hidden">
              {shown.map((row) => (
                <li key={row.id} className="flex flex-col gap-3 p-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:gap-4 sm:px-4">
                  <div className="flex min-w-0 flex-1 gap-3">
                    {thumb(row, "h-14 w-20 sm:h-16 sm:w-24")}
                    <div className="min-w-0 flex-1">
                      <Link href={`/jyotish-admin/courses/${row.id}`} className="line-clamp-2 font-medium underline-offset-4 hover:underline">{row.title}</Link>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{[row.category ?? "No category", row.level, row.language].join(" · ")}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
                        {price(row)}
                        <span className="text-muted-foreground">{plural(row.lessons, "lesson")}</span>
                        <span className="text-muted-foreground">{plural(row.students, "student")}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:gap-4">
                    {status(row)}
                    <div className="flex items-center">{featured(row)}{actions(row)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="p-10 text-center">
            <p className="font-medium">No course matches</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another word or show all courses.</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</Button>
          </div>
        )}
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">Showing {shown.length} of {plural(rows.length, "course")}</p>
      </div>

      <Confirm
        open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)} title="Delete this course permanently?" action="Delete"
        text={deleting?.students ? `"${deleting.title}" has ${plural(deleting.students, "enrolled student")}, so it cannot be deleted. Switch it to Draft to hide it instead.` : `"${deleting?.title}", its curriculum and files used only here will be deleted. This cannot be undone.`}
        onConfirm={() => { const row = deleting!; setDeleting(null); run(() => deleteContent("course", row.id)); }}
      />
    </>
  );
}
