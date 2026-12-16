"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PostCard } from "@/components/shared/post-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { PostCard as Post } from "@/types";

const PAGE = 9;

export function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => <li key={p._id}><PostCard post={p} /></li>)}
    </ul>
  );
}

export function PostBrowser({ posts, categories }: { posts: Post[]; categories: { slug: string; name: string }[] }) {
  const params = useSearchParams();
  const [limit, setLimit] = useState(PAGE);
  const [q, category, tag] = ["q", "category", "tag"].map((k) => params.get(k) ?? "");

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setLimit(PAGE);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  const word = q.toLowerCase().trim();
  const shown = posts.filter((p) =>
    (!word || `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(word)) &&
    (!category || p.category?.slug === category) &&
    (!tag || p.tags.includes(tag)));
  const chip = "inline-flex min-h-11 items-center rounded-lg border px-4 text-sm transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";

  return (
    <>
      <search className="mb-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip} aria-pressed={!category} onClick={() => set("category", "")}>All</button>
          {categories.map((c) => <button key={c.slug} type="button" className={chip} aria-pressed={category === c.slug} onClick={() => set("category", c.slug)}>{c.name}</button>)}
          {tag && <button type="button" className={cn(chip, "border-dashed")} onClick={() => set("tag", "")} aria-label={`Remove tag filter ${tag}`}>#{tag} ×</button>}
        </div>
        <div className="relative md:w-72">
          <Label htmlFor="post-search" className="sr-only">Search articles</Label>
          <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
          <Input id="post-search" type="search" placeholder="Search articles" defaultValue={q} onChange={(e) => set("q", e.target.value)} className="pl-9" />
        </div>
      </search>
      <p role="status" className="sr-only">{shown.length} articles</p>
      {shown.length ? <PostGrid posts={shown.slice(0, limit)} /> : <EmptyState title="No articles found" text="Try another word or choose a different topic." />}
      {shown.length > limit && <div className="mt-10 text-center"><Button variant="outline" onClick={() => setLimit(limit + PAGE)}>Show more articles</Button></div>}
    </>
  );
}
