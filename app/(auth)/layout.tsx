import { SiteShell } from "@/components/sections/site-shell";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteShell>
      <div className="wrap max-w-lg! py-12 md:py-20">{children}</div>
    </SiteShell>
  );
}
