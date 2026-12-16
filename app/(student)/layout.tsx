import type { Metadata } from "next";
import { SiteShell } from "@/components/sections/site-shell";

export const metadata: Metadata = { robots: { index: false } };

export default function StudentLayout({ children }: LayoutProps<"/">) {
  return <SiteShell>{children}</SiteShell>;
}
