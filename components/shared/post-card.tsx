import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PostCard as Post } from "@/types";
import { MediaImage } from "./media-image";

const titleLink = "outline-none after:absolute after:inset-0 group-hover:text-primary focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring dark:group-hover:text-gold-text";

function Meta({ post }: { post: Post }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
      {post.category && <span className="font-medium text-gold-text">{post.category.name}</span>}
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
    </p>
  );
}

export function PostCard({ post, headingLevel: Heading = "h2", compact = false }: { post: Post; headingLevel?: "h2" | "h3"; compact?: boolean }) {
  return (
    <article className={cn("group relative", compact && "grid grid-cols-[7rem_1fr] gap-4 sm:grid-cols-[10rem_1fr]")}>
      <div className={cn("relative aspect-[16/10] overflow-hidden rounded-xl bg-deep", compact && "aspect-square sm:aspect-[4/3]")}>
        {post.cover && <MediaImage media={post.cover} fill sizes={compact ? "160px" : "(min-width: 1024px) 560px, 100vw"} className="object-cover transition-transform duration-500 group-hover:scale-103" />}
      </div>
      <div className={compact ? "self-center" : "pt-4"}>
        <Meta post={post} />
        <Heading className={cn("mt-1.5 leading-tight", compact ? "text-xl" : "text-2xl")}><Link href={`/blog/${post.slug}`} className={titleLink}>{post.title}</Link></Heading>
        <p className={cn("mt-2 text-muted-foreground", compact ? "hidden sm:line-clamp-2" : "line-clamp-3")}>{post.excerpt}</p>
      </div>
    </article>
  );
}

/** The newest article, large, at the top of the blog. */
export function LeadPost({ post }: { post: Post }) {
  return (
    <article className="group relative grid overflow-hidden rounded-xl border bg-card transition duration-300 hover:border-gold/60 hover:shadow-lg motion-safe:hover:-translate-y-1 md:grid-cols-[1.2fr_1fr]">
      <div className="relative aspect-[16/10] overflow-hidden bg-deep md:aspect-auto md:min-h-96">
        {post.cover && <MediaImage media={post.cover} fill eager sizes="(min-width: 768px) 640px, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-103" />}
      </div>
      <div className="flex flex-col justify-center p-6 md:p-10">
        <Meta post={post} />
        <h2 className="mt-3 text-3xl leading-tight md:text-4xl"><Link href={`/blog/${post.slug}`} className={cn(titleLink, "focus-visible:after:ring-inset")}>{post.title}</Link></h2>
        <p className="mt-4 line-clamp-4 text-lg text-muted-foreground">{post.excerpt}</p>
        {/* The title is the real link and covers the whole card. */}
        <span aria-hidden="true" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-primary dark:text-gold-text">Read article <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
      </div>
    </article>
  );
}
