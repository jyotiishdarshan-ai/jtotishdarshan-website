import type { Metadata } from "next";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/shared/json-ld";
import { MediaImage } from "@/components/shared/media-image";
import { PostCard } from "@/components/shared/post-card";
import { ShareLinks } from "@/components/shared/share-links";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { getPost, getPosts, getSettings } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { absolute, ogImageUrl, pageMetadata } from "@/lib/seo";

/** Whole minutes to read the article, at 200 words a minute. */
const readingMinutes = (html: string) => Math.max(1, Math.round(html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 200));

type Props = PageProps<"/blog/[slug]">;

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.length ? posts.slice(0, 50).map(({ slug }) => ({ slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  return pageMetadata({ title: post.title, description: post.excerpt, path: `/blog/${slug}`, image: post.cover, seo: post.seo, type: "article", publishedTime: post.publishedAt });
}

export default function PostPage({ params }: Props) {
  return <Suspense fallback={<DetailSkeleton />}>{params.then(({ slug }) => <Article slug={slug} />)}</Suspense>;
}

async function Article({ slug }: { slug: string }) {
  const [post, posts, { general, labels, pages }] = await Promise.all([getPost(slug), getPosts(), getSettings()]);
  if (!post) notFound();
  const score = (p: (typeof posts)[number]) => Number(p.category?._id === post.category?._id) * 2 + p.tags.filter((t) => post.tags.includes(t)).length;
  const related = posts.filter((p) => p._id !== post._id).sort((a, b) => score(b) - score(a)).slice(0, 3);
  return (
    <>
      <div aria-hidden="true" className="reading-bar fixed inset-x-0 top-0 z-40 h-1 bg-gold" />
      <article className="wrap max-w-3xl! pt-6 pb-16 md:pt-10">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/blog" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline">{pages.blog.title}</Link></li>
            {post.category && <li className="flex items-center gap-1.5"><ChevronRight className="size-4 shrink-0" aria-hidden="true" /><Link href={`/blog?category=${post.category.slug}`} className="inline-flex min-h-11 items-center font-medium text-gold-text underline-offset-4 hover:underline">{post.category.name}</Link></li>}
          </ol>
        </nav>
        <h1 className="text-4xl leading-[1.1] md:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-5 text-xl leading-relaxed text-muted-foreground">{post.excerpt}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 border-y py-4 text-sm text-muted-foreground">
          {post.author && <p>By <span className="font-semibold text-foreground">{post.author}</span></p>}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <p>{readingMinutes(post.content)} min read</p>
        </div>
        {post.cover && <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-xl bg-deep"><MediaImage media={post.cover} alt={post.cover.alt || ""} fill eager sizes="(min-width: 768px) 720px, 100vw" className="object-cover" /></div>}
        <div className="rich-text mt-10 text-lg" dangerouslySetInnerHTML={{ __html: post.content }} />
        <footer className="mt-12 grid gap-6 border-t pt-6">
          {post.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-2">
              {post.tags.map((t) => <li key={t}><Link href={`/blog?tag=${encodeURIComponent(t)}`} className="inline-flex min-h-11 items-center rounded-full border bg-card px-5 text-sm font-medium transition-colors hover:border-gold">#{t}</Link></li>)}
            </ul>
          )}
          <ShareLinks title={post.title} url={absolute(`/blog/${slug}`)} />
        </footer>
        <aside aria-labelledby="article-book" className="mt-12 flex flex-col items-start justify-between gap-5 rounded-xl bg-secondary p-6 sm:p-8 md:flex-row md:items-center">
          <div>
            <h2 id="article-book" className="text-2xl">Want this read in your own chart?</h2>
            <p className="mt-1 text-muted-foreground">Book a one-to-one consultation.</p>
          </div>
          <Button asChild variant="cta" size="lg" className="shrink-0 max-md:w-full"><Link href="/book">{labels.book}</Link></Button>
        </aside>
      </article>
      {related.length > 0 && (
        <section className="section border-t">
          <div className="wrap">
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 className="text-3xl md:text-4xl">Keep reading</h2>
              <Link href="/blog" className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline dark:text-gold-text">All articles <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link>
            </div>
            <ul className="reveal-items grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <li key={p._id}><PostCard post={p} headingLevel="h3" /></li>)}</ul>
          </div>
        </section>
      )}
      <JsonLd data={{ "@type": "Article", headline: post.title, description: post.excerpt, image: ogImageUrl(post.seo.ogImage ?? post.cover), datePublished: post.publishedAt, dateModified: post.updatedAt, author: { "@type": "Person", name: post.author || general.siteName }, publisher: { "@type": "Organization", name: general.siteName }, mainEntityOfPage: absolute(`/blog/${slug}`) }} />
    </>
  );
}
