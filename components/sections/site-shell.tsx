import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { SOCIAL_ICONS, SOCIAL_NAMES, WhatsAppIcon } from "@/components/shared/brand-icons";
import { getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { SiteHeader } from "./site-header";

const inlineLink = "inline-flex min-h-11 items-center gap-2 text-deep-foreground/80 underline-offset-4 hover:text-deep-foreground hover:underline";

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
      <main id="main" className="flex-1">{children}</main>

      <footer className="bg-deep text-deep-foreground">
        <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_2fr]">
          <div>
            <p className="font-heading text-2xl font-semibold">{general.siteName}</p>
            {general.siteNameHindi && <p lang="hi" className="font-heading text-deep-gold">{general.siteNameHindi}</p>}
            <p className="mt-4 max-w-sm text-deep-foreground/80">{navigation.footerText}</p>
            {socials.length > 0 && (
              <ul className="mt-5 -ml-3 flex flex-wrap">
                {socials.map(([key, url]) => {
                  const Icon = SOCIAL_ICONS[key];
                  return (
                    <li key={key}>
                      <a href={url} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_NAMES[key]} className="grid size-11 place-items-center rounded-lg hover:bg-deep-foreground/10">
                        <Icon className="size-5" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
            {navigation.footerColumns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <p className="font-semibold">{column.title}</p>
                <ul className="mt-2">
                  {column.links.map((l) => (
                    <li key={l.label + l.href}><Link href={l.href || "/"} className={inlineLink}>{l.label}</Link></li>
                  ))}
                </ul>
              </nav>
            ))}
            {(contact.phone || contact.email || contact.address) && (
              <div className="col-span-2 sm:col-span-1">
                <p className="font-semibold">Reach us</p>
                <ul className="mt-2">
                  {contact.phone && <li><a href={`tel:${contact.phone.replace(/\s/g, "")}`} className={inlineLink}><Phone className="size-4 shrink-0" aria-hidden="true" />{contact.phone}</a></li>}
                  {contact.email && <li><a href={`mailto:${contact.email}`} className={`${inlineLink} break-all`}><Mail className="size-4 shrink-0" aria-hidden="true" />{contact.email}</a></li>}
                  {contact.address && <li className="flex gap-2 py-2.5 text-deep-foreground/80"><MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" /><span className="whitespace-pre-line">{contact.address}</span></li>}
                </ul>
              </div>
            )}
          </div>
        </div>
        {navigation.copyright && (
          <div className="border-t border-deep-foreground/15">
            <p className="wrap py-5 text-sm text-deep-foreground/75">© {navigation.copyright}</p>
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
