import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { EnrollButton } from "@/components/forms/enroll-button";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Price } from "@/components/shared/price";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { getCourse, getSettings } from "@/lib/data";
import { finalPrice, whatsappLink } from "@/lib/format";
import { onlinePaymentReady } from "@/lib/razorpay";
import { getCurrentStudent } from "@/lib/session";
import { Enrollment } from "@/models";

type Props = PageProps<"/courses/[slug]/enroll">;

export const metadata: Metadata = { title: "Enroll", robots: { index: false } };

export default function EnrollPage({ params }: Props) {
  return <Suspense fallback={<DetailSkeleton />}>{params.then(({ slug }) => <Enroll slug={slug} />)}</Suspense>;
}

async function Enroll({ slug }: { slug: string }) {
  const [course, settings, user] = await Promise.all([getCourse(slug), getSettings(), getCurrentStudent()]);
  if (!course) notFound();
  const enrolled = user ? await Enrollment.exists({ user: user.id, course: course._id, status: "active" }) : null;
  const free = finalPrice(course) === 0;
  const selfServe = free || onlinePaymentReady(settings.payments.mode);
  const here = `/courses/${slug}/enroll`;
  const whatsapp = whatsappLink(settings.contact.whatsappNumber, `Namaste, I would like to enroll in: ${course.title}.`);

  return (
    <div className="wrap max-w-3xl! py-10 md:py-14">
      <Link href={`/courses/${slug}`} className="inline-flex min-h-11 items-center gap-2 text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Back to course</Link>
      <h1 className="mt-2 text-4xl md:text-5xl">{course.title}</h1>
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4 border-y py-5">
        <p className="text-muted-foreground">{[course.level, course.language, course.mode, course.duration].filter(Boolean).join(", ")}</p>
        <Price course={course} className="font-heading text-3xl" />
      </div>
      <div className="mt-8">
        {enrolled ? (
          <>
            <p className="text-lg">You are already enrolled in this course.</p>
            <Button asChild size="lg" className="mt-5"><Link href={`/learn/${slug}`}>Go to lessons</Link></Button>
          </>
        ) : selfServe && !user ? (
          <>
            <p className="text-lg">Log in or create an account first, so your lessons and progress are saved.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href={`/register?next=${encodeURIComponent(here)}`}>Create account</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href={`/login?next=${encodeURIComponent(here)}`}>Log in</Link></Button>
            </div>
          </>
        ) : selfServe ? (
          <>
            <p className="text-lg">{free ? "This course is free. Start whenever you like." : "Pay securely with UPI, card or net banking. Your lessons open as soon as the payment goes through."}</p>
            <EnrollButton courseId={course._id} slug={slug} label={free ? "Start learning" : "Pay and enroll"} />
          </>
        ) : (
          <>
            <p className="max-w-prose text-lg">{settings.payments.note}</p>
            {whatsapp && <Button asChild size="lg" className="mt-5"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {settings.labels.whatsapp}</a></Button>}
            <h2 className="mt-10 mb-5 text-2xl">{whatsapp ? "Or send us your details" : "Send us your details"}</h2>
            <EnquiryForm source="course" reference={course.title} subject={`Enrollment: ${course.title}`} whatsapp={whatsapp} whatsappLabel={settings.labels.whatsapp} user={user ?? undefined} />
            {!user && <p className="mt-6 text-sm text-muted-foreground">Once we confirm your place, you will need an account to open the lessons. <Link href={`/register?next=/learn`} className="text-primary underline underline-offset-4">Create one now</Link>.</p>}
          </>
        )}
      </div>
    </div>
  );
}
