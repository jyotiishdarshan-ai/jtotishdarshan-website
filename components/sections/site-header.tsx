"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, Menu, X } from "lucide-react";
import { Suspense, useState, type ComponentProps } from "react";
import { MediaImage } from "@/components/shared/media-image";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { NavLink, SiteSettings } from "@/lib/validations/settings";
import { cn } from "@/lib/utils";

type Props = { general: SiteSettings["general"]; menu: NavLink[]; bookLabel: string; darkMode: boolean };

const barLink =
  "relative inline-flex h-full items-center rounded-sm px-2.5 font-medium whitespace-nowrap text-foreground/75 outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 xl:px-3.5 " +
  "after:absolute after:inset-x-2.5 after:-bottom-px after:h-0.5 after:origin-center after:scale-x-0 after:bg-gold after:transition-transform hover:after:scale-x-100 xl:after:inset-x-3.5 " +
  "aria-[current=page]:text-primary aria-[current=page]:after:scale-x-100 dark:aria-[current=page]:text-gold-text";
const sheetLink =
  "flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 " +
  "aria-[current=page]:bg-secondary aria-[current=page]:font-semibold aria-[current=page]:text-primary dark:aria-[current=page]:text-gold-text";
const accountLink =
  "hidden h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:inline-flex " +
  "aria-[current=page]:text-primary dark:aria-[current=page]:text-gold-text";
/** The dark theme's primary is a pale tint, so the main action uses gold there, like the hero. */
const bookButton = "dark:bg-gold dark:text-gold-foreground dark:hover:bg-gold/90";

type MenuLinkProps = Omit<ComponentProps<typeof Link>, "href" | "aria-current"> & { href: string };

/** The current path is only known per request on dynamic pages, so this part sits behind Suspense. */
function CurrentLink({ href, ...props }: MenuLinkProps) {
  const pathname = usePathname();
  const current = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return <Link href={href} aria-current={current ? "page" : undefined} {...props} />;
}
function MenuLink({ href, ...props }: MenuLinkProps) {
  const target = href || "/";
  return (
    <Suspense fallback={<Link href={target} {...props} />}>
      <CurrentLink href={target} {...props} />
    </Suspense>
  );
}

export function SiteHeader({ general, menu, bookLabel, darkMode }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const sheetMenu = menu.some((item) => (item.href || "/") === "/") ? menu : [{ label: "Home", href: "/" }, ...menu];

  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
      <div className="wrap flex h-16 items-center gap-2 lg:h-18 lg:gap-4">
        <Link href="/" className="mr-auto flex min-h-11 min-w-0 items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:mr-0" aria-label={`${general.siteName}, home`}>
          {general.logo && <MediaImage media={general.logo} alt="" sizes="160px" eager className="h-10 w-auto max-w-40 object-contain" />}
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-heading text-xl font-bold text-primary sm:text-2xl dark:text-foreground">{general.siteName}</span>
            {general.siteNameHindi && <span lang="hi" className="block font-heading text-xs text-gold-text">{general.siteNameHindi}</span>}
          </span>
        </Link>

        <nav aria-label="Main" className="mx-auto hidden h-full items-center text-[0.9375rem] lg:flex">
          {menu.map((item) => <MenuLink key={item.label + item.href} href={item.href} className={barLink}>{item.label}</MenuLink>)}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          {darkMode && <ThemeToggle />}
          <MenuLink href="/learn" prefetch={false} className={accountLink}>
            <CircleUserRound className="size-4.5" aria-hidden="true" />
            <span className="lg:max-xl:sr-only">My Courses</span>
          </MenuLink>
          <Button asChild className={cn("ml-1 hidden md:inline-flex", bookButton)}><Link href="/book">{bookLabel}</Link></Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-2 lg:hidden" aria-label="Open menu"><Menu className="size-6" /></Button>
            </SheetTrigger>
            <SheetContent showCloseButton={false} className="w-[85%]! gap-0">
              <SheetHeader className="h-16 shrink-0 flex-row items-center justify-between gap-2 border-b py-0 pr-2 pl-6">
                <SheetTitle className="truncate text-xl font-bold text-primary dark:text-foreground">{general.siteName}</SheetTitle>
                <SheetDescription className="sr-only">Site menu</SheetDescription>
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" aria-label="Close menu"><X className="size-5" /></Button>
                </SheetClose>
              </SheetHeader>
              <nav aria-label="Mobile" className="min-h-0 flex-1 overflow-y-auto p-3">
                <div className="grid gap-1">
                  {sheetMenu.map((item) => (
                    <MenuLink key={item.label + item.href} href={item.href} className={sheetLink} onClick={close}>{item.label}</MenuLink>
                  ))}
                </div>
                <div className="mt-3 border-t pt-3">
                  <MenuLink href="/learn" prefetch={false} className={sheetLink} onClick={close}>
                    <CircleUserRound className="size-5" aria-hidden="true" /> My Courses
                  </MenuLink>
                </div>
              </nav>
              <SheetFooter className="border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
                <Button asChild size="lg" className={bookButton}><Link href="/book" onClick={close}>{bookLabel}</Link></Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
