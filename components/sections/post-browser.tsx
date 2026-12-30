"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterChip } from "@/components/shared/filter-chip";
import { LeadPost, PostCard } from "@/components/shared/post-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PostCard as Post } from "@/types";

const PAGE = 9;
/** Below this many articles, reading the list is quicker than searching it. */
const SEARCH_FROM = 7;

/** With `lead`, the newest article is shown large above the others. */
export function PostGrid({ posts, lead = false }: { posts: Post[]; lead?: boolean }) {
  const rest = lead ? posts.slice(1) : posts;
  return (
    <div className="grid gap-12">
      {lead && <LeadPost post={posts[0]} />}
      {rest.length > 0 && (
        <ul className={cn("reveal-items grid gap-x-6 gap-y-10 sm:grid-cols-2", !(lead && rest.length === 2) && "lg:grid-cols-3")}>
          {rest.map((p) => <li key={p._id}><PostCard post={p} /></li>)}
        </ul>
      )}
    </div>
  );
}

/** Filters live in the address bar, so a filtered list can be shared. */
export function PostBrowser({ posts, categories }: { posts: Post[]; categories: { slug: string; name: string }[] }) {
  const params = useSearchParams();
  const [limit, setLimit] = useState(PAGE);
  const [q, category, tag] = ["q", "category", "tag"].map((k) => params.get(k) ?? "");
  // The address bar updates a moment after each key press, so the box keeps its own text.
  const [text, setText] = useState(q);

  function show(next: URLSearchParams) {
    setLimit(PAGE);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }
  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    show(next);
  }
  function clear() {
    const next = new URLSearchParams(params);
    for (const key of ["q", "category", "tag"]) next.delete(key);
    show(next);
    setText("");
  }

  const word = q.toLowerCase().trim();
  const active = Boolean(word || category || tag);
  const shown = posts.filter((p) =>
    (!word || `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(word)) &&
    (!category || p.category?.slug === category) &&
    (!tag || p.tags.includes(tag)));
  // Only topics that lead to an article are offered
  const topics = categories.filter((c) => c.slug === category || posts.some((p) => p.category?.slug === c.slug));
  const searchable = posts.length >= SEARCH_FROM || Boolean(q);

  return (
    <>
      {(topics.length > 1 || searchable || active) && (
        <search className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {topics.length > 1 && <FilterChip active={!category} onClick={() => set("category", "")}>All</FilterChip>}
            {topics.length > 1 && topics.map((c) => <FilterChip key={c.slug} active={category === c.slug} onClick={() => set("category", c.slug)}>{c.name}</FilterChip>)}
          </div>
          {searchable && (
            <div className="relative md:w-72">
              <Label htmlFor="post-search" className="sr-only">Search articles</Label>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id="post-search" type="search" placeholder="Search articles" value={text} onChange={(e) => { setText(e.target.value); set("q", e.target.value); }} className="pl-11" />
            </div>
          )}
        </search>
      )}
      <div className={cn("flex min-h-11 flex-wrap items-center gap-x-3", active ? "mb-5" : "sr-only")}>
        <p role="status" className="mr-auto text-muted-foreground">{active ? `${shown.length} of ${plural(posts.length, "article")}` : plural(posts.length, "article")}{tag && ` about ${tag}`}</p>
        {active && <Button type="button" variant="ghost" size="sm" onClick={clear}><X /> Clear all</Button>}
      </div>
      {shown.length ? <PostGrid posts={shown.slice(0, active ? limit : limit + 1)} lead={!active} /> : (
        <EmptyState title="No articles found" text="Try another word or choose a different topic."><Button type="button" variant="outline" onClick={clear}>Show all articles</Button></EmptyState>
      )}
      {shown.length > (active ? limit : limit + 1) && <div className="mt-12 text-center"><Button variant="outline" size="lg" onClick={() => setLimit(limit + PAGE)}>Show more articles</Button></div>}
    </>
  );
}
