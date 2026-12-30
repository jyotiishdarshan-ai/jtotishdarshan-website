"use client";

import {
  BookMarked, BookOpen, CalendarCheck, CircleHelp, ExternalLink, FileText, FolderTree, GraduationCap, Home, IndianRupee, Image as ImageIcon, Images, LayoutDashboard, LogOut, Menu, UserRound, MessageSquare,
  Newspaper, Package, Quote, Settings, Sparkles, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { adminLogout } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const GROUPS: { title: string; links: [href: string, label: string, Icon: LucideIcon][] }[] = [
  { title: "Daily", links: [["/jyotish-admin", "Dashboard", LayoutDashboard], ["/jyotish-admin/bookings", "Bookings", CalendarCheck], ["/jyotish-admin/payments", "Payments", IndianRupee], ["/jyotish-admin/book-orders", "Book orders", Package], ["/jyotish-admin/enquiries", "Enquiries", MessageSquare], ["/jyotish-admin/students", "Students", GraduationCap]] },
  { title: "Content", links: [["/jyotish-admin/courses", "Courses", BookOpen], ["/jyotish-admin/services", "Services", Sparkles], ["/jyotish-admin/books", "Books", BookMarked], ["/jyotish-admin/blog", "Blog", Newspaper], ["/jyotish-admin/categories", "Categories", FolderTree], ["/jyotish-admin/testimonials", "Testimonials", Quote], ["/jyotish-admin/faq", "FAQ", CircleHelp], ["/jyotish-admin/gallery", "Gallery", Images]] },
  { title: "Website", links: [["/jyotish-admin/homepage", "Homepage", Home], ["/jyotish-admin/pages", "Pages", FileText], ["/jyotish-admin/settings", "Settings", Settings], ["/jyotish-admin/media", "Media library", ImageIcon]] },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="grid gap-5">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-1 text-sm text-muted-foreground">{g.title}</p>
          {g.links.map(([href, label, Icon]) => {
            const current = href === "/jyotish-admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} onClick={onNavigate} aria-current={current ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:font-medium lg:min-h-10">
                <Icon className="size-4.5 text-primary" strokeWidth={1.75} aria-hidden="true" /> {label}
              </Link>
            );
          })}
        </div>
      ))}
      <div className="border-t pt-3">
        <Link href="/" target="_blank" className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-muted lg:min-h-10"><ExternalLink className="size-4.5" strokeWidth={1.75} aria-hidden="true" /> View website</Link>
        <Link href="/jyotish-admin/account" onClick={onNavigate} aria-current={pathname === "/jyotish-admin/account" ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:font-medium lg:min-h-10"><UserRound className="size-4.5" strokeWidth={1.75} aria-hidden="true" /> Account</Link>
        <form action={adminLogout}><button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 hover:bg-muted lg:min-h-10"><LogOut className="size-4.5" strokeWidth={1.75} aria-hidden="true" /> Log out</button></form>
      </div>
    </nav>
  );
}

export function AdminSidebar({ siteName }: { siteName: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-r bg-card p-3 text-sm lg:block">
      <Link href="/jyotish-admin" className="block px-3 py-3 font-heading text-xl font-bold text-primary">{siteName}</Link>
      <NavLinks />
    </aside>
  );
}

export function AdminTopbar({ siteName }: { siteName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card pr-2 pl-4 lg:hidden">
      <Link href="/jyotish-admin" className="flex min-h-11 items-center font-heading text-xl font-bold text-primary">{siteName}</Link>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open admin menu"><Menu className="size-5!" /></Button></SheetTrigger>
        <SheetContent side="left" className="overflow-y-auto">
          <SheetHeader><SheetTitle>{siteName}</SheetTitle><SheetDescription className="sr-only">Admin menu</SheetDescription></SheetHeader>
          <div className="px-3 pb-6 text-base"><NavLinks onNavigate={() => setOpen(false)} /></div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
