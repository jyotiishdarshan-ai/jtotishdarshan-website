import Link from "next/link";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PostCard as Post } from "@/types";
import { MediaImage } from "./media-image";

export function PostCard({ post, headingLevel: Heading = "h2", compact = false }: { post: Post; headingLevel?: "h2" | "h3"; compact?: boolean }) {
  return (
    <article className={cn("group relative", compact && "grid grid-cols-[7rem_1fr] gap-4 sm:grid-cols-[10rem_1fr]")}>
      <div className={cn("relative aspect-[16/10] overflow-hidden rounded-xl bg-deep", compact && "aspect-square sm:aspect-[4/3]")}>
        {post.cover && <MediaImage media={post.cover} fill sizes={compact ? "160px" : "(min-width: 1024px) 560px, 100vw"} className="object-cover transition-transform duration-500 group-hover:scale-103" />}
      </div>
      <div className={compact ? "self-center" : "pt-4"}>
        <p className="text-sm text-muted-foreground">
          {post.category && <span className="text-gold-text">{post.category.name}, </span>}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </p>
        <Heading className={cn("mt-1 leading-tight", compact ? "text-xl" : "text-2xl")}>
          <Link href={`/blog/${post.slug}`} className="outline-none after:absolute after:inset-0 group-hover:text-primary focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring">{post.title}</Link>
        </Heading>
        <p className={cn("mt-2 text-muted-foreground", compact ? "hidden sm:line-clamp-2" : "line-clamp-3")}>{post.excerpt}</p>
      </div>
    </article>
  );
}
