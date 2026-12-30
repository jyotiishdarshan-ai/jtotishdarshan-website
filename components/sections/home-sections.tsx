import Link from "next/link";
import { ArrowRight, BookMarked, Check, GraduationCap, MonitorPlay, Sparkles, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { BookCard } from "@/components/shared/book-card";
import { CourseCard } from "@/components/shared/course-card";
import { FaqList, faqJsonLd } from "@/components/shared/faq-list";
import { JsonLd } from "@/components/shared/json-ld";
import { KundliChart } from "@/components/shared/kundli-chart";
import { MediaImage } from "@/components/shared/media-image";
import { PostCard } from "@/components/shared/post-card";
import { ServiceCard } from "@/components/shared/service-card";
import { KundliDial, Stars } from "@/components/shared/sky";
import { Button } from "@/components/ui/button";
import { getBookSelling } from "@/lib/book-selling";
import { getBooks, getCourses, getFaqs, getPosts, getService, getServices, getSettings, getTestimonials } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HomeSection } from "@/lib/validations/settings";
import { TestimonialSlider } from "./testimonial-slider";

type Props = { section: HomeSection };

/** The service a link such as /services/1-to-1-mentorship opens. */
const serviceSlug = (href: string) => href.match(/^\/services\/([^/?#]+)/)?.[1] ?? null;

/** Featured services first, without the programme that the mentorship section already shows. */
async function getConsultations() {
  const [services, { homepage }] = await Promise.all([getServices(), getSettings()]);
  const mentorship = homepage.sections.find((s) => s.type === "mentorship" && s.visible);
  const taken = mentorship && serviceSlug(mentorship.ctaHref);
  return services.filter((s) => s.slug !== taken).sort((a, b) => Number(b.featured) - Number(a.featured));
}

type Topic = { type: HomeSection["type"]; id: string; label: string; text: string; Icon: LucideIcon };
const TOPICS: Topic[] = [
  { type: "services", id: "consultation", label: "Consultation", text: "One-to-one chart reading", Icon: Sparkles },
  { type: "books", id: "books", label: "Books", text: "Study at home", Icon: BookMarked },
  { type: "mentorship", id: "mentorship", label: "Mentorship", text: "Personal education in Jyotish", Icon: GraduationCap },
  { type: "courses", id: "courses", label: "Courses", text: "Step-by-step lessons", Icon: MonitorPlay },
];

/** Links from the hero to the offers below it, in the order they appear. */
async function TopicLinks() {
  const [{ homepage }, consultations, courses] = await Promise.all([getSettings(), getConsultations(), getCourses()]);
  const mentorship = serviceSlug(homepage.sections.find((s) => s.type === "mentorship")?.ctaHref ?? "");
  const empty: Partial<Record<HomeSection["type"], boolean>> = {
    services: !consultations.length, courses: !courses.length, mentorship: mentorship !== null && !(await getService(mentorship)),
  };
  const topics = homepage.sections.filter((s) => s.visible && !empty[s.type]).flatMap((s) => TOPICS.filter((t) => t.type === s.type));
  if (!topics.length) return null;
  return (
    <nav aria-label="What we offer" className="enter wrap pb-10 [animation-delay:450ms] md:pb-14">
      <ul className="grid grid-cols-2 gap-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {topics.map(({ id, label, text, Icon }) => (
          <li key={id}>
            <a href={`#${id}`} className="group flex h-full flex-col gap-3 rounded-xl border border-deep-gold/40 bg-deep/70 p-4 outline-none transition duration-300 motion-safe:hover:-translate-y-1 hover:border-deep-gold hover:bg-deep-foreground/10 focus-visible:ring-3 focus-visible:ring-deep-gold/60 sm:flex-row sm:items-center">
              <Icon className="size-7 shrink-0 text-deep-gold transition-transform duration-300 motion-safe:group-hover:scale-110" strokeWidth={1.5} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block font-heading text-xl leading-tight font-semibold sm:text-2xl">{label}</span>
                <span className="mt-0.5 block text-sm text-deep-foreground/75">{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function MoreLink({ section, className }: Props & { className?: string }) {
  if (!section.ctaLabel || !section.ctaHref) return null;
  return (
    <Link href={section.ctaHref} className={cn("group inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline", className)}>
      {section.ctaLabel} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

function Heading({ section, children }: Props & { children?: ReactNode }) {
  return (
    <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 md:mb-12">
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
      <Stars />
      <div className="wrap grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-16">
        <div>
          <h1 className="enter text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4.25rem]">{section.title}</h1>
          {section.subtitle && <p className="enter mt-5 max-w-xl text-lg text-deep-foreground/85 [animation-delay:150ms]">{section.subtitle}</p>}
          <div className="enter mt-8 flex flex-wrap gap-3 [animation-delay:300ms]">
            {section.ctaLabel && <Button asChild size="lg" variant="cta"><Link href={section.ctaHref || "/book"}>{section.ctaLabel}</Link></Button>}
            {section.cta2Label && <Button asChild size="lg" variant="onDeep"><Link href={section.cta2Href || "/courses"}>{section.cta2Label}</Link></Button>}
          </div>
        </div>
        <KundliDial className="dial-in mx-auto hidden w-full max-w-[30rem] text-deep-gold md:block" />
      </div>
      <TopicLinks />
    </section>
  );
}

async function About({ section }: Props) {
  const { about } = await getSettings();
  return (
    <section className="section">
      <div className="wrap grid items-center gap-10 md:grid-cols-[1fr_1.2fr] md:gap-16">
        {(section.image ?? about.photo) && (
          <div className="reveal relative aspect-[4/5] max-h-[34rem] w-full overflow-hidden rounded-xl bg-deep">
            <MediaImage media={(section.image ?? about.photo)!} alt={about.photo?.alt || about.name} fill sizes="(min-width: 768px) 480px, 100vw" className="object-cover" />
          </div>
        )}
        <div className="reveal">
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
        </div>
      </div>
    </section>
  );
}

async function Consultation({ section }: Props) {
  const [services, { labels }] = await Promise.all([getConsultations(), getSettings()]);
  const shown = services.slice(0, section.limit);
  if (!shown.length) return null;
  return (
    <section id="consultation" className="section bg-secondary/60">
      <div className="wrap">
        <Heading section={section}><MoreLink section={section} /></Heading>
        <ul className={cn("reveal-items grid gap-6 md:grid-cols-2", shown.length > 2 && shown.length !== 4 && "lg:grid-cols-3")}>
          {shown.map((s) => <li key={s._id}><ServiceCard service={s} bookLabel={labels.book} headingLevel="h3" /></li>)}
        </ul>
      </div>
    </section>
  );
}

async function Books({ section }: Props) {
  const [all, { contact, labels }, selling] = await Promise.all([getBooks(), getSettings(), getBookSelling()]);
  const books = all.slice(0, section.limit);
  const ask = whatsappLink(contact.whatsappNumber, "Namaste, I would like to know about your books.");
  return (
    <section id="books" className="section">
      <div className="wrap">
        <Heading section={section} />
        {books.length ? (
          <ul className={cn("reveal-items grid gap-6", books.length > 1 && "sm:grid-cols-2", books.length > 2 && "lg:grid-cols-3", books.length > 3 && books.length !== 6 && "xl:grid-cols-4")}>
            {books.map((b) => <li key={b._id}><BookCard book={b} selling={selling} wide={books.length === 1} /></li>)}
          </ul>
        ) : (
          <div className="flex flex-col items-start justify-between gap-5 rounded-xl border border-dashed p-6 sm:p-8 md:flex-row md:items-center">
            <div>
              <h3 className="text-2xl">Books are being added</h3>
              <p className="mt-1 text-muted-foreground">Please check back soon, or ask us which book to start with.</p>
            </div>
            <Button asChild variant="outline" size="lg" className="max-md:w-full">
              {ask ? <a href={ask} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {labels.whatsapp}</a> : <Link href="/contact">Ask us</Link>}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

async function Mentorship({ section }: Props) {
  const slug = serviceSlug(section.ctaHref);
  const programme = slug ? await getService(slug) : null;
  if (slug && !programme) return null; // unpublished, so its page would not open
  return (
    <section id="mentorship" className="section bg-deep text-deep-foreground">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div className="reveal">
          <h2 className="text-3xl md:text-[2.75rem] md:leading-[1.1]">{section.title}</h2>
          {section.subtitle && <p className="mt-4 text-lg text-deep-foreground/80">{section.subtitle}</p>}
          {section.ctaLabel && section.ctaHref && <Button asChild size="lg" variant="cta" className="mt-8"><Link href={section.ctaHref}>{section.ctaLabel}</Link></Button>}
        </div>
        {programme && (
          <div>
            <h3 className="text-2xl md:text-3xl">{programme.title}</h3>
            <p className="mt-3 text-lg text-deep-foreground/80">{programme.shortDescription}</p>
            <ul className="reveal-items mt-6 grid gap-x-10 sm:grid-cols-2">
              {programme.benefits.map((b) => <li key={b} className="flex gap-3 border-t border-deep-gold/50 py-4"><Check className="mt-1 size-4 shrink-0 text-deep-gold" aria-hidden="true" />{b}</li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

async function Courses({ section }: Props) {
  const courses = (await getCourses()).slice(0, section.limit);
  if (!courses.length) return null;
  return (
    <section id="courses" className="section">
      <div className="wrap">
        <Heading section={section}><MoreLink section={section} /></Heading>
        <ul className="reveal-items grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => <li key={c._id}><CourseCard course={c} /></li>)}
        </ul>
      </div>
    </section>
  );
}

function Why({ section }: Props) {
  return (
    <section className="section bg-deep text-deep-foreground">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div className="reveal">
          <h2 className="text-3xl md:text-[2.75rem] md:leading-[1.1]">{section.title}</h2>
          {section.subtitle && <p className="mt-4 text-lg text-deep-foreground/80">{section.subtitle}</p>}
          {section.image && <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-xl"><MediaImage media={section.image} fill sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" /></div>}
        </div>
        <dl className="reveal-items grid gap-x-10 gap-y-8 sm:grid-cols-2">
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
    <section className="section overflow-clip">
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
        <div className="reveal-items grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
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
        <div className="reveal">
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
    <section className="relative isolate overflow-clip bg-primary text-primary-foreground">
      <KundliChart animate={false} className="absolute -top-24 -right-24 -z-10 hidden size-[34rem] opacity-15 md:block" />
      <div className="reveal wrap py-16 md:py-24">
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
  hero: Hero, about: About, services: Consultation, books: Books, mentorship: Mentorship, courses: Courses, why: Why, testimonials: Testimonials, blog: Blog, faq: Faq, cta: Cta,
};
