import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSidebar, AdminTopbar } from "@/components/admin/admin-nav";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

/**
 * Every admin page calls requireAdminPage() itself: a layout is not run again when moving between pages,
 * so it must not be the thing that protects them. proxy.ts also turns visitors away earlier.
 */
export default async function AdminLayout({ children }: LayoutProps<"/jyotish-admin">) {
  const { general } = await getSettings();
  return (
    <div className="flex flex-1 max-lg:flex-col">
      <Suspense><AdminSidebar siteName={general.siteName} /></Suspense>
      <AdminTopbar siteName={general.siteName} />
      <main id="main" className="min-w-0 flex-1 px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-5xl pb-10">
          {children}
        </div>
      </main>
    </div>
  );
}
