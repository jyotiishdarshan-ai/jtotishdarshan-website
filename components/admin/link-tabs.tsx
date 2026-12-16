import Link from "next/link";

/** Tabs that are real links, so a tab can be bookmarked and the back button works. */
export function LinkTabs({ label, tabs, current }: { label: string; tabs: { href: string; label: string; key: string }[]; current: string }) {
  return (
    <nav aria-label={label} className="-mx-4 mb-8 overflow-x-auto overflow-y-hidden border-b px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1">
        {tabs.map((t) => (
          <li key={t.key}><Link href={t.href} aria-current={t.key === current ? "page" : undefined} className="flex min-h-11 items-center border-b-2 border-transparent px-3 text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground">{t.label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
