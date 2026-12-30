"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CourseCard } from "@/components/shared/course-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { finalPrice, plural } from "@/lib/format";
import { LANGUAGES, LEVELS, MODES } from "@/lib/course-options";
import { cn } from "@/lib/utils";
import type { CourseCard as Course } from "@/types";

const PRICES: Record<string, { label: string; test: (p: number) => boolean }> = {
  free: { label: "Free", test: (p) => p === 0 },
  "5000": { label: "Up to 5,000", test: (p) => p <= 5000 },
  "10000": { label: "Up to 10,000", test: (p) => p <= 10000 },
  more: { label: "Above 10,000", test: (p) => p > 10000 },
};

const ANY = "any";
/** Below this many courses, reading the list is quicker than filtering it. */
const FILTER_FROM = 4;
type Filter = { key: string; label: string; any: string; options: { value: string; label: string }[]; test: (course: Course, value: string) => boolean };
const same = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }));

export function CourseGrid({ courses, wide = false }: { courses: Course[]; wide?: boolean }) {
  return (
    <ul className={cn("reveal-items grid gap-6", !wide && "sm:grid-cols-2 lg:grid-cols-3")}>
      {courses.map((c) => <li key={c._id}><CourseCard course={c} headingLevel="h2" wide={wide} /></li>)}
    </ul>
  );
}

/** Filters live in the address bar, so a filtered list can be shared or bookmarked. */
export function CourseBrowser({ courses, categories }: { courses: Course[]; categories: { slug: string; name: string }[] }) {
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const get = (key: string) => params.get(key) ?? "";
  // The address bar updates a moment after each key press, so the box keeps its own text.
  const [text, setText] = useState(get("q"));

  const show = (next: URLSearchParams) => window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value && value !== ANY) next.set(key, value);
    else next.delete(key);
    show(next);
  }
  function clear() {
    const next = new URLSearchParams(params);
    for (const key of ["q", ...all.map((f) => f.key)]) next.delete(key);
    show(next);
    setText("");
  }

  const all: Filter[] = [
    { key: "category", label: "Topic", any: "Any topic", options: categories.map((c) => ({ value: c.slug, label: c.name })), test: (c, v) => c.category?.slug === v },
    { key: "level", label: "Level", any: "Any level", options: same(LEVELS), test: (c, v) => c.level === v },
    { key: "language", label: "Language", any: "Any language", options: same(LANGUAGES), test: (c, v) => c.language === v },
    { key: "mode", label: "Mode", any: "Any mode", options: same(MODES), test: (c, v) => c.mode === v },
    { key: "price", label: "Price", any: "Any price", options: Object.entries(PRICES).map(([value, p]) => ({ value, label: p.label })), test: (c, v) => !PRICES[v] || PRICES[v].test(finalPrice(c)) },
  ];
  // Only choices that lead to a course are offered, and a filter with one choice is no filter.
  const filters = all
    .map((f) => ({ ...f, options: f.options.filter((o) => o.value === get(f.key) || courses.some((c) => f.test(c, o.value))) }))
    .filter((f) => get(f.key) || f.options.length > 1);

  const q = get("q").toLowerCase().trim();
  const shown = courses.filter((c) =>
    (!q || `${c.title} ${c.shortDescription} ${c.tags.join(" ")}`.toLowerCase().includes(q)) &&
    all.every((f) => !get(f.key) || f.test(c, get(f.key))));
  const chosen = filters.filter((f) => get(f.key));
  const active = chosen.length > 0 || Boolean(q);

  if (courses.length < FILTER_FROM && !active) return <CourseGrid courses={courses} wide={courses.length < 3} />;

  return (
    <>
      <search className="mb-6 grid gap-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Label htmlFor="course-search" className="sr-only">Search courses</Label>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="course-search" type="search" placeholder="Search courses" value={text} onChange={(e) => { setText(e.target.value); set("q", e.target.value); }} className="h-12 pl-11 md:text-base" />
          </div>
          {filters.length > 0 && (
            <Button type="button" variant="outline" className="h-12 px-4 md:hidden" aria-expanded={open} aria-controls="course-filters" onClick={() => setOpen(!open)}>
              <SlidersHorizontal /> Filters{chosen.length > 0 && ` (${chosen.length})`}
            </Button>
          )}
        </div>
        {filters.length > 0 && (
          <div id="course-filters" className={cn("grid-cols-2 gap-3 md:grid md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]", open ? "grid" : "hidden")}>
            {filters.map((f) => (
              <Select key={f.key} value={get(f.key) || ANY} onValueChange={(v) => set(f.key, v)}>
                <SelectTrigger aria-label={f.label} className={cn(get(f.key) && "border-gold! font-medium")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>{f.any}</SelectItem>
                  {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            ))}
          </div>
        )}
      </search>
      <div className="mb-5 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
        <p role="status" className="mr-auto text-muted-foreground">
          {active ? `${shown.length} of ${plural(courses.length, "course")}` : plural(courses.length, "course")}
        </p>
        {active && <Button type="button" variant="ghost" size="sm" onClick={clear}><X /> Clear all</Button>}
      </div>
      {shown.length ? <CourseGrid courses={shown} /> : (
        <EmptyState title="No courses match" text="Try removing a filter or searching for another word.">
          <Button type="button" variant="outline" onClick={clear}>Show all courses</Button>
        </EmptyState>
      )}
    </>
  );
}
