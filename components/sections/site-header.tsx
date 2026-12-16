"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, Menu } from "lucide-react";
import { Suspense, useState } from "react";
import { MediaImage } from "@/components/shared/media-image";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { NavLink, SiteSettings } from "@/lib/validations/settings";
import { cn } from "@/lib/utils";

type Props = { general: SiteSettings["general"]; menu: NavLink[]; bookLabel: string; darkMode: boolean };

const menuLink = "inline-flex min-h-11 items-center rounded-lg px-3 transition-colors hover:bg-muted aria-[current=page]:text-primary aria-[current=page]:font-semibold";

/** The current path is only known per request on dynamic pages, so this part sits behind Suspense. */
function CurrentLink({ item, className, onClick }: { item: NavLink; className?: string; onClick?: () => void }) {
  const pathname = usePathname();
  const current = item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`));
  return <Link href={item.href || "/"} aria-current={current ? "page" : undefined} className={cn(menuLink, className)} onClick={onClick}>{item.label}</Link>;
}
function MenuLink(props: { item: NavLink; className?: string; onClick?: () => void }) {
  return (
    <Suspense fallback={<Link href={props.item.href || "/"} className={cn(menuLink, props.className)}>{props.item.label}</Link>}>
      <CurrentLink {...props} />
    </Suspense>
  );
}

export function SiteHeader({ general, menu, bookLabel, darkMode }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
      <div className="wrap flex h-16 items-center gap-2 lg:h-18">
        <Link href="/" className="mr-auto flex min-h-11 min-w-0 items-center gap-3" aria-label={`${general.siteName}, home`}>
          {general.logo && <MediaImage media={general.logo} alt="" sizes="160px" eager className="h-10 w-auto max-w-40 object-contain" />}
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-heading text-xl font-bold text-primary sm:text-2xl">{general.siteName}</span>
            {general.siteNameHindi && <span lang="hi" className="block font-heading text-xs text-gold-text">{general.siteNameHindi}</span>}
          </span>
        </Link>
        <nav aria-label="Main" className="hidden items-center text-[0.9375rem] lg:flex">
          {menu.map((item) => <MenuLink key={item.label + item.href} item={item} />)}
        </nav>
        {darkMode && <ThemeToggle />}
        <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex">
          <Link href="/learn" prefetch={false} aria-label="My courses"><CircleUserRound /></Link>
        </Button>
        <Button asChild className="hidden md:inline-flex"><Link href="/book">{bookLabel}</Link></Button>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu className="size-5!" /></Button>
          </SheetTrigger>
          <SheetContent className="w-[85%]! overflow-y-auto">
            <SheetHeader className="pt-5">
              <SheetTitle className="text-xl text-primary">{general.siteName}</SheetTitle>
              <SheetDescription className="sr-only">Site menu</SheetDescription>
            </SheetHeader>
            <nav aria-label="Mobile" className="grid px-3 text-lg">
              {[...menu, { label: "My Courses", href: "/learn" }].map((item) => (
                <MenuLink key={item.label + item.href} item={item} className="min-h-12" onClick={() => setOpen(false)} />
              ))}
            </nav>
            <div className="p-4">
              <SheetClose asChild><Button asChild size="lg" className="w-full"><Link href="/book">{bookLabel}</Link></Button></SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
