"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { CourseCard } from "@/components/shared/course-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { finalPrice, plural } from "@/lib/format";
import { LANGUAGES, LEVELS, MODES } from "@/lib/course-options";
import type { CourseCard as Course } from "@/types";

const PRICES: Record<string, { label: string; test: (p: number) => boolean }> = {
  free: { label: "Free", test: (p) => p === 0 },
  "5000": { label: "Up to 5,000", test: (p) => p <= 5000 },
  "10000": { label: "Up to 10,000", test: (p) => p <= 10000 },
  more: { label: "Above 10,000", test: (p) => p > 10000 },
};

const ANY = "any";
type Filter = { key: string; label: string; any: string; options: { value: string; label: string }[] };
const same = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }));

export function CourseGrid({ courses }: { courses: Course[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((c) => <li key={c._id}><CourseCard course={c} headingLevel="h2" /></li>)}
    </ul>
  );
}

/** Filters live in the address bar, so a filtered list can be shared or bookmarked. */
export function CourseBrowser({ courses, categories }: { courses: Course[]; categories: { slug: string; name: string }[] }) {
  const params = useSearchParams();
  const get = (key: string) => params.get(key) ?? "";

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value && value !== ANY) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  const filters: Filter[] = [
    { key: "level", label: "Level", any: "Any level", options: same(LEVELS) },
    { key: "language", label: "Language", any: "Any language", options: same(LANGUAGES) },
    { key: "mode", label: "Mode", any: "Any mode", options: same(MODES) },
    { key: "price", label: "Price", any: "Any price", options: Object.entries(PRICES).map(([value, p]) => ({ value, label: p.label })) },
    ...(categories.length ? [{ key: "category", label: "Topic", any: "Any topic", options: categories.map((c) => ({ value: c.slug, label: c.name })) }] : []),
  ];

  const q = get("q").toLowerCase().trim();
  const shown = courses.filter((c) =>
    (!q || `${c.title} ${c.shortDescription} ${c.tags.join(" ")}`.toLowerCase().includes(q)) &&
    (!get("level") || c.level === get("level")) &&
    (!get("language") || c.language === get("language")) &&
    (!get("mode") || c.mode === get("mode")) &&
    (!PRICES[get("price")] || PRICES[get("price")].test(finalPrice(c))) &&
    (!get("category") || c.category?.slug === get("category")));
  const active = filters.some((f) => get(f.key)) || Boolean(q);

  return (
    <>
      <search className="mb-8 grid gap-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="relative">
          <Label htmlFor="course-search" className="sr-only">Search courses</Label>
          <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
          <Input id="course-search" type="search" placeholder="Search courses" defaultValue={get("q")} onChange={(e) => set("q", e.target.value)} className="pl-9" />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
          {filters.map((f) => (
            <div key={f.key} className="grid gap-1.5">
              <Label htmlFor={`filter-${f.key}`} className="text-muted-foreground">{f.label}</Label>
              <Select value={get(f.key) || ANY} onValueChange={(v) => set(f.key, v)}>
                <SelectTrigger id={`filter-${f.key}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>{f.any}</SelectItem>
                  {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </search>
      <div className="mb-4 flex min-h-9 items-center justify-between gap-4">
        <p role="status" className="text-muted-foreground">{plural(shown.length, "course")}</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a fresh load resets every filter */}
        {active && <Button variant="ghost" size="sm" asChild><a href="/courses">Clear filters</a></Button>}
      </div>
      {shown.length ? <CourseGrid courses={shown} /> : <EmptyState title="No courses match" text="Try removing a filter or searching for another word." />}
    </>
  );
}
