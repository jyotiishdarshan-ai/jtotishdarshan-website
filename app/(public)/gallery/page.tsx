import type { Metadata } from "next";
import { PhotoGrid } from "@/components/sections/photo-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getGallery, getPageHeader } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title, subtitle } = await getPageHeader("gallery");
  return pageMetadata({ title, description: subtitle, path: "/gallery" });
}

export default async function GalleryPage() {
  const photos = await getGallery();
  return (
    <>
      <PageHeader page="gallery" />
      <div className="wrap pb-20">{photos.length ? <PhotoGrid photos={photos} filter /> : <EmptyState title="No photos yet" text="Photos from classes and events will appear here." />}</div>
    </>
  );
}
