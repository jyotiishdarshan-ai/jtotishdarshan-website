"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveSettings } from "@/actions/admin/settings";
import { FieldShell, ListField, NumberField, SelectField, SwitchField, TextareaField, TextField, useField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PAGE_KEYS, settingsSchemas, type HomeSection, type SettingsKey, type SiteSettings } from "@/lib/validations/settings";
import { EditorShell, FormSection } from "./editor-shell";
import { MediaField } from "./media-field";
import { RazorpayKeys, type RazorpayInfo } from "./razorpay-keys";
import { RepeatField } from "./repeat-field";
import { RichTextField } from "./rich-text-field";
import { SortableItem, SortableList } from "./sortable";

const wide = "sm:col-span-2";
/** Only the payments group needs this. */
type FieldsProps = { razorpay?: RazorpayInfo };

function ColorField({ name, label, hint }: { name: string; label: string; hint: string }) {
  const id = useId();
  const { field, error } = useField(name);
  const valid = /^#[0-9a-f]{6}$/i.test(field.value);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error?.message}>
      <div className="flex gap-2">
        <input type="color" aria-label={`${label}: choose a colour`} value={valid ? field.value : "#000000"} onChange={(e) => field.onChange(e.target.value)} className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-input bg-card p-1" />
        <Input id={id} {...field} aria-invalid={Boolean(error)} spellCheck={false} />
      </div>
    </FieldShell>
  );
}

const LinkFields = ({ path }: { path: string }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    <TextField name={`${path}.label`} label="Text" />
    <TextField name={`${path}.href`} label="Link" placeholder="/courses or https://" />
  </div>
);
const blankLink = () => ({ label: "", href: "" });

function General() {
  return (
    <FormSection title="Name and logo">
      <TextField name="siteName" label="Website name" required />
      <TextField name="siteNameHindi" label="Name in Hindi (optional)" lang="hi" />
      <TextField name="tagline" label="Tagline" className={wide} />
      <MediaField name="logo" label="Logo" hint="Without a logo, the name is shown as text." />
      <MediaField name="favicon" label="Favicon" aspect={1} hint="The small icon in the browser tab. Use a square image." />
    </FormSection>
  );
}

function ThemeFields() {
  return (
    <>
      <FormSection title="Colours" hint="Text colours adjust by themselves so everything stays readable.">
        <ColorField name="primary" label="Primary" hint="Buttons, also in the hero, and links" />
        <ColorField name="deep" label="Deep" hint="Hero, wide bands and footer" />
        <ColorField name="accent" label="Accent" hint="Small details, lines and badges" />
        <ColorField name="background" label="Background" hint="Page background in light mode" />
      </FormSection>
      <FormSection title="Fonts" hint="Every choice includes Hindi.">
        <SelectField name="headingFont" label="Headings" options={[{ value: "cormorant", label: "Cormorant, classical" }, { value: "playfair", label: "Playfair Display, strong" }, { value: "marcellus", label: "Marcellus, carved" }, { value: "tiro", label: "Tiro Devanagari, literary" }]} />
        <SelectField name="bodyFont" label="Text" options={[{ value: "inter", label: "Inter" }, { value: "poppins", label: "Poppins" }, { value: "mukta", label: "Mukta, made for Hindi" }]} />
        <SwitchField name="darkMode" label="Dark mode" hint="Lets visitors switch between light and dark." className={wide} />
      </FormSection>
    </>
  );
}

function Contact() {
  return (
    <>
      <FormSection title="Contact details" hint="Empty fields are hidden on the website.">
        <TextField name="phone" label="Phone" type="tel" />
        <TextField name="email" label="Email" type="email" />
        <TextareaField name="address" label="Address" rows={3} />
        <TextareaField name="hours" label="Opening hours" rows={3} />
        <TextField name="mapUrl" label="Google Maps embed link" className={wide} hint="In Google Maps choose Share, then Embed a map, and copy the link inside src." />
      </FormSection>
      <FormSection title="WhatsApp" hint="The WhatsApp button appears once a number is added.">
        <TextField name="whatsappNumber" label="WhatsApp number" inputMode="numeric" placeholder="919876543210" hint="Country code first, digits only." />
        <TextField name="whatsappMessage" label="Message already typed for the visitor" />
      </FormSection>
      <FormSection title="Social media">
        {[["facebook", "Facebook"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["x", "X"], ["telegram", "Telegram"], ["linkedin", "LinkedIn"]].map(([key, label]) => (
          <TextField key={key} name={`social.${key}`} label={label} type="url" placeholder="https://" />
        ))}
      </FormSection>
    </>
  );
}

function Navigation() {
  return (
    <>
      <FormSection title="Header menu">
        <RepeatField name="headerMenu" label="Links" item="link" addLabel="Add link" blank={blankLink} max={10} className={wide}>{(path) => <LinkFields path={path} />}</RepeatField>
      </FormSection>
      <FormSection title="Footer">
        <RepeatField name="footerColumns" label="Columns" item="column" addLabel="Add column" blank={() => ({ title: "", links: [] })} max={4} className={wide}>
          {(path) => (
            <>
              <TextField name={`${path}.title`} label="Column heading" />
              <RepeatField name={`${path}.links`} label="Links" item="link" addLabel="Add link" blank={blankLink} max={12}>{(link) => <LinkFields path={link} />}</RepeatField>
            </>
          )}
        </RepeatField>
        <TextareaField name="footerText" label="Footer text" rows={3} className={wide} />
        <TextField name="copyright" label="Copyright line" className={wide} />
      </FormSection>
    </>
  );
}

const Announcement = () => (
  <FormSection title="Announcement bar" hint="A thin line above the header, for a new batch or a holiday notice.">
    <SwitchField name="enabled" label="Show the bar" className={wide} />
    <TextField name="text" label="Text" className={wide} />
    <TextField name="linkLabel" label="Link text (optional)" />
    <TextField name="href" label="Link" placeholder="/courses" />
  </FormSection>
);

const Seo = () => (
  <FormSection title="Default search settings" hint="Used on the homepage, and wherever a page has no settings of its own.">
    <TextField name="title" label="Homepage title" className={wide} hint="Around 60 characters shows in full on Google." />
    <TextareaField name="description" label="Description" rows={3} className={wide} hint="Around 155 characters shows in full." />
    <ListField name="keywords" label="Keywords" addLabel="Add keyword" className={wide} />
    <MediaField name="ogImage" label="Default sharing image" aspect={1.9} className={wide} />
  </FormSection>
);

const PAYMENT_CHOICES = [{ value: "whatsapp", label: "WhatsApp message" }, { value: "upi", label: "QR code or UPI, with a screenshot" }, { value: "razorpay", label: "Razorpay: card, UPI, net banking" }];

function Payments({ razorpay }: FieldsProps) {
  const chosen = useWatch({ name: ["mode", "bookMode"] }) as SiteSettings["payments"]["mode"][];
  return (
  <>
    <FormSection title="How people pay" hint="Choose a way for each. The website shows the matching page as soon as you save.">
      <SelectField name="mode" label="Courses" options={PAYMENT_CHOICES} hint="Consultations are also paid online when this is Razorpay." />
      <SelectField name="bookMode" label="Books" options={PAYMENT_CHOICES} hint="Orders arrive under Book orders. A book with a shop link still opens the shop." />
      <TextareaField name="note" label="Text shown when payment is arranged by message" rows={3} className={wide} hint="On the enroll page in WhatsApp mode, and on booking forms unless Razorpay is on." />
    </FormSection>
    {chosen.includes("razorpay") && razorpay && (
      <FormSection title="Razorpay"><RazorpayKeys status={razorpay} /></FormSection>
    )}
    {chosen.includes("upi") && (
      <FormSection title="QR code and UPI" hint="People scan this, pay, and send you a screenshot. Check courses under Payments and books under Book orders.">
        <MediaField name="upiQr" label="QR code" className={wide} hint="Save it from your UPI app and crop away everything around the code. Then scan it once yourself to test it." />
        <TextField name="upiId" label="UPI ID" placeholder="name@okhdfcbank" spellCheck={false} autoCapitalize="none" hint="For people on a phone, who cannot scan their own screen." />
        <TextField name="upiName" label="Name on the account" hint="Buyers compare this with the name their app shows." />
      </FormSection>
    )}
  </>
  );
}

const Labels = () => (
  <FormSection title="Button text" hint="Used for the main buttons across the website.">
    <TextField name="book" label="Book a consultation" />
    <TextField name="enroll" label="Enroll in a course" />
    <TextField name="whatsapp" label="WhatsApp" />
  </FormSection>
);

function About() {
  return (
    <>
      <FormSection title="Profile">
        <TextField name="name" label="Name" />
        <TextField name="title" label="Title" />
        <MediaField name="photo" label="Photo" aspect={0.8} className={wide} />
        <TextareaField name="intro" label="Short introduction" rows={3} className={wide} />
        <RichTextField name="bio" label="Full story" className={wide} />
      </FormSection>
      <FormSection title="Facts and milestones" hint="Only add numbers and awards that are true and that you can show.">
        <RepeatField name="facts" label="Key facts" item="fact" addLabel="Add fact" blank={() => ({ value: "", label: "" })} max={8} className={wide}>
          {(path) => <div className="grid gap-3 sm:grid-cols-2"><TextField name={`${path}.value`} label="Number or word" placeholder="15 years" /><TextField name={`${path}.label`} label="Meaning" placeholder="of practice" /></div>}
        </RepeatField>
        <RepeatField name="experience" label="Experience" item="entry" addLabel="Add experience" blank={() => ({ period: "", title: "", text: "" })} max={30} className={wide}>
          {(path) => (<><div className="grid gap-3 sm:grid-cols-2"><TextField name={`${path}.period`} label="Years" placeholder="2015 to today" /><TextField name={`${path}.title`} label="Role or training" /></div><TextareaField name={`${path}.text`} label="Details" rows={2} /></>)}
        </RepeatField>
        <RepeatField name="achievements" label="Achievements" item="achievement" addLabel="Add achievement" blank={() => ({ title: "", text: "" })} max={30} className={wide}>
          {(path) => (<><TextField name={`${path}.title`} label="Title" /><TextareaField name={`${path}.text`} label="Details" rows={2} /></>)}
        </RepeatField>
        <TextField name="galleryTitle" label="Heading above the photos" className={wide} />
      </FormSection>
    </>
  );
}

const PAGE_NAMES: Record<(typeof PAGE_KEYS)[number], string> = { about: "About", services: "Services", courses: "Courses", blog: "Blog", gallery: "Gallery", testimonials: "Testimonials", contact: "Contact", booking: "Book a consultation" };
const Pages = () => (
  <>
    {PAGE_KEYS.map((key) => (
      <FormSection key={key} title={PAGE_NAMES[key]}>
        <TextField name={`${key}.title`} label="Heading" className={wide} />
        <TextareaField name={`${key}.subtitle`} label="Text under the heading" rows={2} className={wide} />
      </FormSection>
    ))}
  </>
);

const Legal = () => (
  <FormSection title="Policies" hint="Have these checked by a professional before you take payments.">
    <RichTextField name="privacy" label="Privacy Policy" className={wide} />
    <RichTextField name="terms" label="Terms of Service" className={wide} />
    <RichTextField name="refund" label="Refund Policy" className={wide} />
  </FormSection>
);

/* ---------- Homepage builder ---------- */
type Extra = "image" | "button" | "button2" | "limit" | "items";
const SECTION_INFO: Record<HomeSection["type"], { name: string; hint: string; extras: Extra[] }> = {
  hero: { name: "Hero", hint: "The first thing visitors see.", extras: ["image", "button", "button2"] },
  about: { name: "About preview", hint: "Name, photo and facts come from Pages, About.", extras: ["image", "button"] },
  services: { name: "Consultation", hint: "Your services, featured ones first. The mentorship programme has its own section.", extras: ["limit", "button"] },
  books: { name: "Books", hint: "Visible books, in your order. Add them under Content, Books.", extras: ["limit"] },
  mentorship: { name: "Education and mentorship", hint: "The text and points come from the service that the button links to.", extras: ["button"] },
  courses: { name: "Courses", hint: "Featured courses come first.", extras: ["limit", "button"] },
  why: { name: "Why choose us", hint: "Short points about how you work.", extras: ["items", "image"] },
  testimonials: { name: "Testimonials", hint: "Visible testimonials, in your order.", extras: ["limit", "button"] },
  blog: { name: "Latest articles", hint: "The newest articles.", extras: ["limit", "button"] },
  faq: { name: "FAQ", hint: "Visible questions, in your order.", extras: ["limit"] },
  cta: { name: "Closing call to action", hint: "The second button becomes WhatsApp when a number is set.", extras: ["button", "button2"] },
};

function HomeSectionCard({ path, type }: { path: string; type: HomeSection["type"] }) {
  const [open, setOpen] = useState(false);
  const { field: visible } = useField(`${path}.visible`);
  const { getFieldState, formState } = useFormContext();
  const title = useWatch({ name: `${path}.title` }) as string;
  const info = SECTION_INFO[type];
  const has = (extra: Extra) => info.extras.includes(extra);
  const invalid = getFieldState(path, formState).invalid;
  const expanded = open || invalid;
  return (
    <div>
      <div className="flex items-center gap-3">
        <button type="button" aria-expanded={expanded} onClick={() => setOpen(!open)} className={cn("flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left", !visible.value && "text-muted-foreground")}>
          <ChevronDown className={cn("size-4 shrink-0 transition-transform", !expanded && "-rotate-90")} aria-hidden="true" />
          <span className="min-w-0"><span className="block font-medium">{info.name}</span><span className="block truncate text-sm text-muted-foreground">{title}</span></span>
        </button>
        <label className="flex min-h-11 items-center gap-2 text-sm"><span className="max-sm:sr-only">Show</span><Switch checked={visible.value} onCheckedChange={visible.onChange} aria-label={`Show ${info.name}`} /></label>
      </div>
      {expanded && (
        <div className="mt-3 grid gap-5 border-t pt-5 pb-2 sm:grid-cols-2 [&>*]:min-w-0">
          <p className={cn(wide, "text-sm text-muted-foreground")}>{info.hint}</p>
          <TextField name={`${path}.title`} label="Heading" className={wide} />
          <TextareaField name={`${path}.subtitle`} label="Text" rows={3} className={wide} />
          {has("button") && <><TextField name={`${path}.ctaLabel`} label="Button text" /><TextField name={`${path}.ctaHref`} label="Button link" placeholder="/book" /></>}
          {has("button2") && <><TextField name={`${path}.cta2Label`} label="Second button text" /><TextField name={`${path}.cta2Href`} label="Second button link" /></>}
          {has("limit") && <NumberField name={`${path}.limit`} label="How many to show" min={1} step={1} />}
          {has("image") && <MediaField name={`${path}.image`} label="Image" className={wide} />}
          {has("items") && (
            <RepeatField name={`${path}.items`} label="Points" item="point" addLabel="Add point" blank={() => ({ title: "", text: "" })} max={12} className={wide}>
              {(item) => (<><TextField name={`${item}.title`} label="Title" /><TextareaField name={`${item}.text`} label="Text" rows={2} /></>)}
            </RepeatField>
          )}
        </div>
      )}
    </div>
  );
}

function Homepage() {
  const { control } = useFormContext<SiteSettings["homepage"]>();
  const { fields, move } = useFieldArray({ control, name: "sections", keyName: "_row" });
  return (
    <div className="grid gap-3">
      <SortableList ids={fields.map((f) => f._row)} onMove={move}>
        {fields.map((f, i) => (
          <SortableItem key={f._row} id={f._row} label={SECTION_INFO[f.type].name} className="rounded-xl border bg-card p-3">
            <HomeSectionCard path={`sections.${i}`} type={f.type} />
          </SortableItem>
        ))}
      </SortableList>
    </div>
  );
}

const groups: Record<SettingsKey, (props: FieldsProps) => ReactNode> = {
  general: General, theme: ThemeFields, contact: Contact, navigation: Navigation, announcement: Announcement, seo: Seo, payments: Payments,
  labels: Labels, about: About, pages: Pages, legal: Legal, homepage: Homepage,
};

export function SettingsForm<K extends SettingsKey>({ group, values, razorpay }: { group: K; values: SiteSettings[K] } & FieldsProps) {
  const router = useRouter();
  const Fields: (props: FieldsProps) => ReactNode = groups[group];
  const { form, submit, busy } = useActionForm({
    schema: settingsSchemas[group] as unknown as ZodType<Record<string, unknown>>,
    defaults: values as Record<string, unknown>,
    action: (data) => saveSettings(group, data),
    onDone: (_, message) => {
      toast.success(message);
      form.reset(form.getValues());
      router.refresh();
    },
  });
  return (
    <EditorShell form={form} onSubmit={submit} busy={busy} extra={<Button asChild variant="outline" className="max-sm:hidden"><a href="/" target="_blank">View website</a></Button>}>
      <Fields razorpay={razorpay} />
    </EditorShell>
  );
}
