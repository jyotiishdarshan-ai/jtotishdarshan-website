import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/paging";

export function Pager({ path, query, page, total }: { path: string; query: Record<string, string>; page: number; total: number }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const href = (p: number) => `${path}?${new URLSearchParams({ ...query, page: String(p) })}`;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? <Button asChild variant="outline"><Link href={href(page - 1)}>Newer</Link></Button> : <span />}
      <p className="text-sm text-muted-foreground">Page {page} of {pages}</p>
      {page < pages ? <Button asChild variant="outline"><Link href={href(page + 1)}>Older</Link></Button> : <span />}
    </nav>
  );
}
