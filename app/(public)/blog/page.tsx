import type { Metadata } from "next";
import { Suspense } from "react";
import { PostBrowser, PostGrid } from "@/components/sections/post-browser";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getCategories, getPageHeader, getPosts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("blog");
  return pageMetadata({ title, description: subtitle, path: "/blog" });
}

export default async function BlogPage() {
  const [posts, categories] = await Promise.all([getPosts(), getCategories("blog")]);
  return (
    <>
      <PageHeader page="blog" />
      <div className="wrap pb-20">
        {posts.length ? (
          <Suspense fallback={<PostGrid posts={posts.slice(0, 10)} lead />}>
            <PostBrowser posts={posts} categories={categories.map(({ slug, name }) => ({ slug, name }))} />
          </Suspense>
        ) : (
          <EmptyState title="No articles yet" text="The first one will appear here soon." />
        )}
      </div>
    </>
  );
}
