import Link from "next/link";
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { SOCIAL_ICONS, SOCIAL_NAMES, WhatsAppIcon } from "@/components/shared/brand-icons";
import { getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { SiteHeader } from "./site-header";

const footerLink = "inline-flex min-h-11 items-center gap-3 rounded-sm text-deep-foreground/80 underline-offset-4 outline-none transition-colors hover:text-deep-foreground hover:underline focus-visible:ring-3 focus-visible:ring-deep-gold/60 lg:min-h-9";
const footerTitle = "mb-2 text-sm font-semibold text-deep-gold lg:mb-3";
const footerNote = "flex gap-3 py-2.5 text-deep-foreground/80 lg:py-1.5";
const footerIcon = "size-4.5 shrink-0 text-deep-gold";

export async function SiteShell({ children }: { children: ReactNode }) {
  const { general, navigation, contact, announcement, labels, theme } = await getSettings();
  const whatsapp = whatsappLink(contact.whatsappNumber, contact.whatsappMessage);
  const socials = Object.entries(contact.social).filter(([, url]) => url) as [keyof typeof SOCIAL_ICONS, string][];

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      {announcement.enabled && announcement.text && (
        <div className="bg-gold text-sm text-gold-foreground">
          <div className="wrap flex flex-wrap items-center justify-center gap-x-3 py-2 text-center">
            <p>{announcement.text}</p>
            {announcement.linkLabel && announcement.href && (
              <Link href={announcement.href} className="inline-flex items-center gap-1 py-1 font-semibold underline underline-offset-4">
                {announcement.linkLabel} <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}
      <SiteHeader general={general} menu={navigation.headerMenu} bookLabel={labels.book} darkMode={theme.darkMode} />
      <main id="main" className="page-enter flex-1">{children}</main>

      <footer className="border-t-2 border-gold bg-deep text-deep-foreground">
        <div className="wrap grid gap-x-12 gap-y-10 py-12 md:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_auto] lg:gap-x-16 lg:py-16">
          <div className="md:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-block rounded-sm leading-tight outline-none focus-visible:ring-3 focus-visible:ring-deep-gold/60">
              <span className="block font-heading text-3xl font-bold">{general.siteName}</span>
              {general.siteNameHindi && <span lang="hi" className="block font-heading text-deep-gold">{general.siteNameHindi}</span>}
            </Link>
            {navigation.footerText && <p className="mt-4 max-w-md text-deep-foreground/80">{navigation.footerText}</p>}
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {socials.map(([key, url]) => {
                  const Icon = SOCIAL_ICONS[key];
                  return (
                    <li key={key}>
                      <a
                        href={url} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_NAMES[key]}
                        className="grid size-11 place-items-center rounded-full border border-deep-foreground/25 outline-none transition-colors hover:border-gold hover:bg-gold hover:text-gold-foreground focus-visible:ring-3 focus-visible:ring-deep-gold/60"
                      >
                        <Icon className="size-5" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 content-start gap-8 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
            {navigation.footerColumns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <p className={footerTitle}>{column.title}</p>
                <ul>
                  {column.links.map((l) => (
                    <li key={l.label + l.href}><Link href={l.href || "/"} className={footerLink}>{l.label}</Link></li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          {(contact.phone || contact.email || contact.address || contact.hours) && (
            <div className="min-w-0 md:max-w-72">
              <p className={footerTitle}>Reach us</p>
              <ul>
                {contact.phone && <li><a href={`tel:${contact.phone.replace(/\s/g, "")}`} className={footerLink}><Phone className={footerIcon} aria-hidden="true" />{contact.phone}</a></li>}
                {contact.email && <li><a href={`mailto:${contact.email}`} className={footerLink}><Mail className={footerIcon} aria-hidden="true" /><span className="min-w-0 wrap-anywhere">{contact.email}</span></a></li>}
                {contact.hours && <li className={footerNote}><Clock className={`mt-0.5 ${footerIcon}`} aria-hidden="true" /><span className="whitespace-pre-line">{contact.hours}</span></li>}
                {contact.address && <li className={footerNote}><MapPin className={`mt-0.5 ${footerIcon}`} aria-hidden="true" /><span className="whitespace-pre-line">{contact.address}</span></li>}
              </ul>
            </div>
          )}
        </div>
        {navigation.copyright && (
          <div className="border-t border-deep-foreground/15">
            {/* The right side stays clear for the floating WhatsApp button. */}
            <p className="wrap flex min-h-22 items-center pr-24! text-sm text-deep-foreground/75">© {navigation.copyright}</p>
          </div>
        )}
      </footer>

      {whatsapp && (
        <aside aria-label={labels.whatsapp}>
          <a
            href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={labels.whatsapp}
            className="fixed right-4 bottom-4 z-40 grid size-14 place-items-center rounded-full bg-[#0b7a3e] text-white shadow-lg transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring focus-visible:outline-none sm:right-6 sm:bottom-6"
          >
            <WhatsAppIcon className="size-7" />
          </a>
        </aside>
      )}
    </>
  );
}
