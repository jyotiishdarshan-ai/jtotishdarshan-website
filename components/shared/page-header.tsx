import type { ReactNode } from "react";
import { getPageHeader } from "@/lib/data";
import type { PageKey } from "@/lib/validations/settings";

export async function PageHeader({ page, children }: { page: PageKey; children?: ReactNode }) {
  const { title, subtitle } = await getPageHeader(page);
  return (
    <div className="wrap pt-12 pb-8 md:pt-18 md:pb-10">
      <h1 className="enter text-4xl md:text-5xl">{title}</h1>
      {subtitle && <p className="enter mt-3 max-w-2xl [animation-delay:120ms] text-lg text-muted-foreground">{subtitle}</p>}
      {children}
    </div>
  );
}
