import type { Metadata } from "next";
import { LinkTabs } from "@/components/admin/link-tabs";
import { MediaLibrary } from "@/components/admin/media-library";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdminPage } from "@/lib/session";

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage({ searchParams }: PageProps<"/jyotish-admin/media">) {
  await requireAdminPage();
  const type = (await searchParams).type === "video" ? "video" : "image";
  return (
    <>
      <PageTitle title="Media library" intro="Everything uploaded to Cloudinary. Files in use cannot be deleted." />
      <LinkTabs label="File type" current={type} tabs={[{ key: "image", label: "Images and PDFs", href: "/jyotish-admin/media" }, { key: "video", label: "Videos", href: "/jyotish-admin/media?type=video" }]} />
      <MediaLibrary key={type} type={type} />
    </>
  );
}
