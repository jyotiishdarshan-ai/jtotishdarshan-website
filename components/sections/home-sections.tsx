import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { CourseCard } from "@/components/shared/course-card";
import { FaqList, faqJsonLd } from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { KundliChart } from "@/components/shared/kundli-chart";
import { MediaImage } from "@/components/shared/media-image";
import { Rise } from "@/components/shared/motion";
import { PostCard } from "@/components/shared/post-card";
import { ServiceIcon } from "@/components/shared/service-icon";
import { Button } from "@/components/ui/button";
import { getCourses, getFaqs, getPosts, getServices, getSettings, getTestimonials } from "@/lib/data";
import { formatPrice, whatsappLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HomeSection } from "@/lib/validations/settings";
import { TestimonialSlider } from "./testimonial-slider";

type Props = { section: HomeSection };

function MoreLink({ section, className }: Props & { className?: string }) {
  if (!section.ctaLabel || !section.ctaHref) return null;
  return (
    <Link href={section.ctaHref} className={cn("inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline", className)}>
      {section.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

function Heading({ section, children }: Props & { children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 md:mb-12">
      <div className="max-w-2xl">
        <h2 className="text-3xl md:text-[2.75rem] md:leading-[1.1]">{section.title}</h2>
        {section.subtitle && <p className="mt-3 text-lg text-muted-foreground">{section.subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function Hero({ section }: Props) {
  return (
    <section className="relative isolate overflow-hidden bg-deep text-deep-foreground">
      {section.image && (
        <>
          <MediaImage media={section.image} alt="" fill eager sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-deep via-deep/85 to-deep/50" />
        </>
      )}
      <div className="wrap grid items-center gap-10 py-14 md:grid-cols-[1.15fr_1fr] md:py-20 lg:min-h-[38rem]">
        <div>
          <h1 className="text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4.25rem]">{section.title}</h1>
          {section.subtitle && <p className="mt-5 max-w-xl text-lg text-deep-foreground/85">{section.subtitle}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            {section.ctaLabel && <Button asChild size="lg" variant="gold"><Link href={section.ctaHref || "/book"}>{section.ctaLabel}</Link></Button>}
            {section.cta2Label && <Button asChild size="lg" variant="onDeep"><Link href={section.cta2Href || "/courses"}>{section.cta2Label}</Link></Button>}
          </div>
        </div>
        <KundliChart className="mx-auto w-full max-w-72 text-deep-gold md:max-w-md" />
      </div>
    </section>
  );
}

async function About({ section }: Props) {
  const { about } = await getSettings();
  return (
    <section className="section">
      <div className="wrap grid items-center gap-10 md:grid-cols-[1fr_1.2fr] md:gap-16">
        {(section.image ?? about.photo) && (
          <div className="relative aspect-[4/5] max-h-[34rem] w-full overflow-hidden rounded-xl bg-deep">
            <MediaImage media={(section.image ?? about.photo)!} alt={about.photo?.alt || about.name} fill sizes="(min-width: 768px) 480px, 100vw" className="object-cover" />
          </div>
        )}
        <Rise>
          <h2 className="text-3xl md:text-[2.75rem] md:leading-[1.1]">{section.title}</h2>
          <p className="mt-5 font-heading text-2xl text-primary">{about.name}</p>
          <p className="text-muted-foreground">{about.title}</p>
          <p className="mt-5 max-w-prose text-lg">{section.subtitle || about.intro}</p>
          {about.facts.length > 0 && (
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t pt-6">
              {about.facts.slice(0, 3).map((f) => (
                <div key={f.label} className="flex flex-col-reverse justify-end">
                  <dt className="text-sm text-muted-foreground">{f.label}</dt>
                  <dd className="font-heading text-4xl font-semibold text-gold-text">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <MoreLink section={section} className="mt-6" />
        </Rise>
      </div>
    </section>
  );
}

async function Services({ section }: Props) {
  const all = await getServices();
  const services = [...all].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, section.limit);
  if (!services.length) return null;
  return (
    <section className="section bg-secondary/60">
      <div className="wrap">
        <Heading section={section}><MoreLink section={section} /></Heading>
        <ul className="grid gap-x-12 border-t md:grid-cols-2">
          {services.map((s) => (
            <li key={s._id} className="border-b border-foreground/15">
              <Link href={`/services/${s.slug}`} className="group flex gap-5 rounded-lg py-6 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                <ServiceIcon name={s.icon} className="mt-1 size-8 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-4">
                    <span className="font-heading text-2xl font-semibold group-hover:text-primary">{s.title}</span>
                    {s.price !== null && <span className="shrink-0 font-medium">{formatPrice(s.price, s.currency)}</span>}
                  </span>
                  <span className="mt-1 block text-muted-foreground">{s.shortDescription}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

async function Courses({ section }: Props) {
  const courses = (await getCourses()).slice(0, section.limit);
  if (!courses.length) return null;
  return (
    <section className="section">
      <div className="wrap">
        <Heading section={section}><MoreLink section={section} /></Heading>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c, i) => <li key={c._id}><Rise className="h-full" delay={i * 0.08}><CourseCard course={c} /></Rise></li>)}
        </ul>
      </div>
    </section>
  );
}

function Why({ section }: Props) {
  return (
    <section className="section bg-deep text-deep-foreground">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <h2 className="text-3xl md:text-[2.75rem] md:leading-[1.1]">{section.title}</h2>
          {section.subtitle && <p className="mt-4 text-lg text-deep-foreground/80">{section.subtitle}</p>}
          {section.image && <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-xl"><MediaImage media={section.image} fill sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" /></div>}
        </div>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {section.items.map((item) => (
            <div key={item.title} className="border-t border-deep-gold/60 pt-5">
              <dt className="font-heading text-2xl font-semibold">{item.title}</dt>
              <dd className="mt-2 text-deep-foreground/80">{item.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

async function Testimonials({ section }: Props) {
  const items = (await getTestimonials()).slice(0, section.limit);
  if (!items.length) return null;
  return (
    <section className="section overflow-hidden">
      <div className="wrap">
        <Heading section={section}><MoreLink section={section} /></Heading>
        <TestimonialSlider items={items} />
      </div>
    </section>
  );
}

async function Blog({ section }: Props) {
  const [lead, ...rest] = (await getPosts()).slice(0, section.limit);
  if (!lead) return null;
  return (
    <section className="section border-t">
      <div className="wrap">
        <Heading section={section}><MoreLink section={section} /></Heading>
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <PostCard post={lead} headingLevel="h3" />
          {rest.length > 0 && <div className="grid content-start gap-8">{rest.map((p) => <PostCard key={p._id} post={p} headingLevel="h3" compact />)}</div>}
        </div>
      </div>
    </section>
  );
}

async function Faq({ section }: Props) {
  const items = (await getFaqs()).slice(0, section.limit);
  if (!items.length) return null;
  return (
    <section className="section bg-secondary/60">
      <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <h2 className="text-3xl md:text-[2.75rem] md:leading-[1.1]">{section.title}</h2>
          {section.subtitle && <p className="mt-3 text-lg text-muted-foreground">{section.subtitle}</p>}
        </div>
        <FaqList items={items} />
      </div>
      <JsonLd data={faqJsonLd(items)} />
    </section>
  );
}

async function Cta({ section }: Props) {
  const { contact, labels } = await getSettings();
  const whatsapp = whatsappLink(contact.whatsappNumber, contact.whatsappMessage);
  return (
    <section className="relative isolate overflow-hidden bg-primary text-primary-foreground">
      <KundliChart animate={false} className="absolute -top-24 -right-24 -z-10 hidden size-[34rem] opacity-15 md:block" />
      <div className="wrap py-16 md:py-24">
        <h2 className="max-w-2xl text-3xl md:text-5xl">{section.title}</h2>
        {section.subtitle && <p className="mt-4 max-w-xl text-lg opacity-90">{section.subtitle}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          {section.ctaLabel && <Button asChild size="lg" variant="gold"><Link href={section.ctaHref || "/book"}>{section.ctaLabel}</Link></Button>}
          {whatsapp ? (
            <Button asChild size="lg" variant="ghost" className="border-current/40 hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {labels.whatsapp}</a>
            </Button>
          ) : (
            section.cta2Label && <Button asChild size="lg" variant="ghost" className="border-current/40 hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link href={section.cta2Href || "/contact"}>{section.cta2Label}</Link></Button>
          )}
        </div>
      </div>
    </section>
  );
}

export const homeSections: Record<HomeSection["type"], (props: Props) => ReactNode | Promise<ReactNode>> = {
  hero: Hero, about: About, services: Services, courses: Courses, why: Why, testimonials: Testimonials, blog: Blog, faq: Faq, cta: Cta,
};
