"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { saveContent } from "@/actions/admin/content";
import { ListField, NumberField, SelectField, SwitchField, TextareaField, TextField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import type { ContentKind } from "@/lib/content-registry";
import {
  blogPostSchema, bookSchema, categorySchema, courseSchema, CURRENCIES, faqSchema, galleryItemSchema, LANGUAGES, LEVELS, MODES, SERVICE_ICONS, serviceSchema, testimonialSchema,
} from "@/lib/validations/content";
import { DateTimeField, FaqRepeat, SeoSection, TagsField, TitleAndSlug } from "./common-fields";
import { CurriculumField } from "./curriculum-field";
import { EditorShell, FormSection } from "./editor-shell";
import { MediaField } from "./media-field";
import { MonthlyPayment } from "./month-plan-fields";
import { RichTextField } from "./rich-text-field";

type FieldsProps = { choices: Option[]; isNew: boolean };
const wide = "sm:col-span-2";
const STATUS: Option[] = [{ value: "draft", label: "Draft, hidden from the website" }, { value: "published", label: "Published" }];
const ICON_NAMES: Record<(typeof SERVICE_ICONS)[number], string> = {
  chart: "Chart", rings: "Match", home: "Home", numbers: "Numbers", gem: "Gemstone", calendar: "Calendar", star: "Star", sun: "Sun", moon: "Moon", compass: "Compass", hand: "Palm", briefcase: "Career", heart: "Health", book: "Book",
};

function CourseFields({ choices, isNew }: FieldsProps) {
  return (
    <>
      <FormSection title="Basics">
        <TitleAndSlug prefix="/courses/" isNew={isNew} />
        <TextareaField name="shortDescription" label="Short description" hint="One or two sentences for cards and search results." rows={3} className={wide} />
        <RichTextField name="description" label="Full description" className={wide} />
      </FormSection>
      <FormSection title="Images">
        <MediaField name="thumbnail" label="Thumbnail" aspect={1.6} />
        <MediaField name="banner" label="Banner (optional)" aspect={1.6} />
      </FormSection>
      <FormSection title="Price and details">
        <NumberField name="price" label="Full price" hint="0 makes the course free." required />
        <NumberField name="discountPrice" label="Discounted price (optional)" nullable />
        <SelectField name="currency" label="Currency" options={CURRENCIES} />
        <TextField name="duration" label="Duration" placeholder="6 weeks" />
        <SelectField name="level" label="Level" options={LEVELS} />
        <SelectField name="language" label="Language" options={LANGUAGES} />
        <SelectField name="mode" label="Mode" options={MODES} />
        <SelectField name="category" label="Category" options={choices} emptyLabel="No category" />
        <TagsField />
      </FormSection>
      <MonthlyPayment />
      <FormSection title="Curriculum"><div className={wide}><CurriculumField /></div></FormSection>
      <FormSection title="What students should know">
        <ListField name="outcomes" label="What they will learn" addLabel="Add outcome" />
        <ListField name="requirements" label="Requirements" addLabel="Add requirement" />
        <FaqRepeat />
      </FormSection>
      <FormSection title="Teacher">
        <TextField name="instructor.name" label="Name" />
        <TextField name="instructor.title" label="Title" placeholder="Vedic astrologer" />
        <TextareaField name="instructor.bio" label="Short introduction" className={wide} />
        <MediaField name="instructor.photo" label="Photo" aspect={1} className={wide} />
      </FormSection>
      <FormSection title="Publishing">
        <SelectField name="status" label="Status" options={STATUS} />
        <SwitchField name="featured" label="Featured" hint="Featured courses come first on the website." />
      </FormSection>
      <SeoSection />
    </>
  );
}

function ServiceFields({ isNew }: FieldsProps) {
  return (
    <>
      <FormSection title="Basics">
        <TitleAndSlug prefix="/services/" isNew={isNew} />
        <TextareaField name="shortDescription" label="Short description" rows={3} className={wide} />
        <RichTextField name="description" label="Full description" className={wide} />
        <ListField name="benefits" label="What the client gets" addLabel="Add a point" className={wide} />
      </FormSection>
      <FormSection title="Price and look">
        <NumberField name="price" label="Price (optional)" nullable hint="Leave empty to hide the price. Visitors then send an enquiry instead of booking." />
        <SelectField name="currency" label="Currency" options={CURRENCIES} />
        <TextField name="duration" label="Duration" placeholder="60 minutes" />
        <SelectField name="icon" label="Icon" options={SERVICE_ICONS.map((v) => ({ value: v, label: ICON_NAMES[v] }))} />
        <MediaField name="image" label="Image (optional)" className={wide} />
      </FormSection>
      <FormSection title="Questions"><FaqRepeat /></FormSection>
      <FormSection title="Publishing">
        <SelectField name="status" label="Status" options={STATUS} />
        <SwitchField name="featured" label="Featured" hint="Featured services come first on the homepage." />
      </FormSection>
      <SeoSection />
    </>
  );
}

function PostFields({ choices, isNew }: FieldsProps) {
  return (
    <>
      <FormSection title="Article">
        <TitleAndSlug prefix="/blog/" isNew={isNew} />
        <TextareaField name="excerpt" label="Summary" hint="Shown on cards and in search results." rows={3} className={wide} />
        <RichTextField name="content" label="Content" className={wide} />
        <MediaField name="cover" label="Cover image" aspect={1.6} className={wide} />
      </FormSection>
      <FormSection title="Publishing">
        <SelectField name="status" label="Status" options={STATUS} />
        <DateTimeField name="publishedAt" label="Publish date" hint="Choose a future time to schedule. Empty means now." />
        <TextField name="author" label="Author" />
        <SelectField name="category" label="Category" options={choices} emptyLabel="No category" />
        <TagsField />
      </FormSection>
      <SeoSection />
    </>
  );
}

function CategoryFields({ isNew }: FieldsProps) {
  return (
    <FormSection title="Category">
      <TitleAndSlug title="name" label="Name" prefix="?category=" isNew={isNew} />
      <SelectField name="type" label="Used for" options={[{ value: "course", label: "Courses" }, { value: "blog", label: "Blog" }]} />
      <TextareaField name="description" label="Note for yourself (optional)" rows={2} className={wide} />
    </FormSection>
  );
}

function TestimonialFields({ choices }: FieldsProps) {
  const kind = useWatch({ name: "kind" });
  return (
    <FormSection title="Testimonial" hint="Ask permission before you publish a name, photo or video.">
      <TextField name="name" label="Name" required />
      <TextField name="role" label="Description" placeholder="Student, Delhi" />
      <SelectField name="kind" label="Type" options={[{ value: "text", label: "Written" }, { value: "video", label: "Video" }]} />
      <SelectField name="course" label="About a course" options={choices} emptyLabel="Not about a course" hint="Also shown as a review on that course page." />
      {kind === "video" && <TextField name="videoUrl" label="YouTube or Vimeo link" className={wide} />}
      {kind === "video" && <MediaField name="video" label="Or upload a video" kind="video" className={wide} />}
      <TextareaField name="quote" label={kind === "video" ? "Caption (optional)" : "What they said"} className={wide} />
      <NumberField name="rating" label="Rating out of 5" min={1} step={1} />
      <MediaField name="photo" label="Photo (optional)" aspect={1} />
      <SwitchField name="visible" label="Visible on the website" className={wide} />
    </FormSection>
  );
}

const FaqFields = () => (
  <FormSection title="Question">
    <TextField name="question" label="Question" required className={wide} />
    <TextareaField name="answer" label="Answer" required className={wide} />
    <SwitchField name="visible" label="Visible on the website" className={wide} />
  </FormSection>
);

const GalleryFields = () => (
  <FormSection title="Photo">
    <MediaField name="image" label="Photo" aspect={1} required className={wide} />
    <TextField name="title" label="Caption" required />
    <TextField name="album" label="Album" placeholder="Workshops" hint="Photos with the same album name are grouped." />
    <SwitchField name="visible" label="Visible on the website" className={wide} />
  </FormSection>
);

const BookFields = () => (
  <FormSection title="Book">
    <TextField name="title" label="Title" required className={wide} />
    <TextField name="author" label="Author" />
    <TextField name="language" label="Language" placeholder="Hindi" />
    <TextareaField name="description" label="Short description" hint="One or two sentences about the book." rows={3} className={wide} />
    <NumberField name="price" label="Price" hint="Leave empty to show no price." nullable />
    <SelectField name="currency" label="Currency" options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
    <TextField name="buyUrl" label="Link to buy" placeholder="https://www.amazon.in/..." hint="Leave empty to take orders on WhatsApp." className={wide} />
    <MediaField name="cover" label="Cover" aspect={2 / 3} className={wide} />
    <SwitchField name="visible" label="Visible on the website" className={wide} />
  </FormSection>
);

const forms: Record<ContentKind, { schema: ZodType<object>; Fields: (props: FieldsProps) => ReactNode }> = {
  course: { schema: courseSchema, Fields: CourseFields },
  service: { schema: serviceSchema, Fields: ServiceFields },
  post: { schema: blogPostSchema, Fields: PostFields },
  category: { schema: categorySchema, Fields: CategoryFields },
  testimonial: { schema: testimonialSchema, Fields: TestimonialFields },
  faq: { schema: faqSchema, Fields: FaqFields },
  gallery: { schema: galleryItemSchema, Fields: GalleryFields },
  book: { schema: bookSchema, Fields: BookFields },
};

export function ContentForm({ kind, section, id, values, choices }: { kind: ContentKind; section: string; id: string | null; values: object; choices: Option[] }) {
  const router = useRouter();
  const { schema, Fields } = forms[kind];
  const { form, submit, busy } = useActionForm({
    schema: schema as ZodType<Record<string, unknown>>,
    defaults: values as Record<string, unknown>,
    action: (data) => saveContent(kind, id, data),
    onDone: (data, message) => {
      toast.success(message);
      form.reset(form.getValues());
      if (id) router.refresh();
      else router.replace(`/jyotish-admin/${section}/${data.id}`);
    },
  });
  return (
    <EditorShell form={form} onSubmit={submit} busy={busy}>
      <Fields choices={choices} isNew={!id} />
    </EditorShell>
  );
}
