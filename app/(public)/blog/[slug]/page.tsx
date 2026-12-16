import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/shared/json-ld";
import { MediaImage } from "@/components/shared/media-image";
import { PostCard } from "@/components/shared/post-card";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { getPost, getPosts, getSettings } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { absolute, ogImageUrl, pageMetadata } from "@/lib/seo";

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
  const [post, posts, { general, labels }] = await Promise.all([getPost(slug), getPosts(), getSettings()]);
  if (!post) notFound();
  const score = (p: (typeof posts)[number]) => Number(p.category?._id === post.category?._id) * 2 + p.tags.filter((t) => post.tags.includes(t)).length;
  const related = posts.filter((p) => p._id !== post._id).sort((a, b) => score(b) - score(a)).slice(0, 3);
  return (
    <>
      <article className="wrap max-w-3xl! pt-12 pb-16 md:pt-18">
        <p className="text-muted-foreground">
          {post.category && <><Link href={`/blog?category=${post.category.slug}`} className="text-gold-text underline underline-offset-4">{post.category.name}</Link>, </>}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </p>
        <h1 className="mt-2 text-4xl leading-[1.1] md:text-5xl">{post.title}</h1>
        {post.author && <p className="mt-4">By {post.author}</p>}
        {post.cover && <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-xl bg-deep"><MediaImage media={post.cover} alt={post.cover.alt || ""} fill eager sizes="(min-width: 768px) 720px, 100vw" className="object-cover" /></div>}
        <div className="rich-text mt-10 text-lg" dangerouslySetInnerHTML={{ __html: post.content }} />
        {post.tags.length > 0 && (
          <ul aria-label="Tags" className="mt-10 flex flex-wrap gap-2">
            {post.tags.map((t) => <li key={t}><Link href={`/blog?tag=${encodeURIComponent(t)}`} className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm hover:bg-muted">#{t}</Link></li>)}
          </ul>
        )}
        <div className="mt-12 rounded-xl bg-secondary p-6 sm:p-8">
          <h2 className="text-2xl">Want this read in your own chart?</h2>
          <Button asChild className="mt-4"><Link href="/book">{labels.book}</Link></Button>
        </div>
      </article>
      {related.length > 0 && (
        <section className="section border-t">
          <div className="wrap">
            <h2 className="mb-8 text-3xl">Keep reading</h2>
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <li key={p._id}><PostCard post={p} headingLevel="h3" /></li>)}</ul>
          </div>
        </section>
      )}
      <JsonLd data={{ "@type": "Article", headline: post.title, description: post.excerpt, image: ogImageUrl(post.seo.ogImage ?? post.cover), datePublished: post.publishedAt, dateModified: post.updatedAt, author: { "@type": "Person", name: post.author || general.siteName }, publisher: { "@type": "Organization", name: general.siteName }, mainEntityOfPage: absolute(`/blog/${slug}`) }} />
    </>
  );
}
