import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CircleAlert, CircleCheck, Clock, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { EnrollButton } from "@/components/forms/enroll-button";
import { UpiPayment } from "@/components/forms/upi-payment";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { KundliChart } from "@/components/shared/kundli-chart";
import { MediaImage } from "@/components/shared/media-image";
import { Price } from "@/components/shared/price";
import { DetailSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { getCourse, getSettings } from "@/lib/data";
import { finalPrice, formatDate, formatPrice, percentOff, plural, whatsappLink } from "@/lib/format";
import { onlinePaymentReady } from "@/lib/razorpay";
import { getCurrentStudent } from "@/lib/session";
import { typedUtr, upiReady } from "@/lib/upi";
import { Enrollment, PaymentProof } from "@/models";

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
  // The last payment this student sent, so they see where it stands when they come back
  const proof = user && !enrolled ? await PaymentProof.findOne({ user: user.id, course: course._id }).sort({ createdAt: -1 }).lean() : null;
  const pending = proof?.status === "pending" ? proof : null;
  const upi = !free && upiReady(settings.payments, course.currency);
  const selfServe = free || upi || onlinePaymentReady(settings.payments.mode);
  const here = `/courses/${slug}/enroll`;
  const whatsapp = whatsappLink(settings.contact.whatsappNumber, `Namaste, I would like to enroll in: ${course.title}.`);

  const image = course.thumbnail ?? course.banner;
  const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const saving = percentOff(course);
  const facts = [["Level", course.level], ["Language", course.language], ["Mode", course.mode], ["Duration", course.duration], ["Lessons", lessonCount ? plural(lessonCount, "lesson") : ""]].filter(([, v]) => v);

  return (
    <div className="wrap max-w-5xl! py-8 md:py-12">
      <Link href={`/courses/${slug}`} className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline dark:text-gold-text"><ArrowLeft className="size-4" aria-hidden="true" />Back to course</Link>
      <h1 className="mt-2 text-4xl md:text-5xl">{enrolled ? "You are enrolled" : pending ? "Payment sent" : "Enroll in this course"}</h1>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
        <aside aria-label="Your course" className="overflow-hidden rounded-xl border bg-card lg:sticky lg:top-24 lg:order-last">
          <div className="flex items-center gap-4 p-4 lg:block lg:p-0">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-deep lg:aspect-[16/9] lg:size-auto lg:rounded-none">
              {image ? <MediaImage media={image} alt="" fill sizes="(min-width: 1024px) 380px, 80px" className="object-cover" /> : <KundliChart animate={false} className="absolute inset-0 m-auto h-3/4 text-deep-gold opacity-50" />}
            </div>
            <div className="min-w-0 lg:px-6 lg:pt-5">
              <h2 className="text-xl leading-tight lg:text-2xl">{course.title}</h2>
              {!enrolled && <Price course={course} className="mt-1 text-lg lg:hidden" />}
            </div>
          </div>
          <dl className={`hidden px-6 pt-3 text-sm lg:block ${enrolled ? "pb-5" : ""}`}>
            {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
          </dl>
          {!enrolled && (
            <div className="mx-6 mt-3 hidden border-t py-5 lg:block">
              <div className="flex items-baseline justify-between gap-4"><span className="font-semibold">Total</span><Price course={course} className="justify-end font-heading text-3xl" /></div>
              {saving > 0 && <p className="mt-1 text-right text-sm font-medium text-gold-text">You save {formatPrice(course.price - finalPrice(course), course.currency)} ({saving}%)</p>}
            </div>
          )}
        </aside>

        <div className="min-w-0 rounded-xl border bg-card p-5 sm:p-8">
          {enrolled ? (
            <>
              <CircleCheck className="size-10 text-gold-text" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="mt-3 text-2xl">Your lessons are ready</h2>
              <p className="mt-2 text-muted-foreground">You already have this course. Carry on from where you stopped.</p>
              <Button asChild variant="cta" size="lg" className="mt-6 max-sm:w-full"><Link href={`/learn/${slug}`}>Go to lessons</Link></Button>
            </>
          ) : pending ? (
            <>
              <Clock className="size-10 text-gold-text" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="mt-3 text-2xl">We are checking your payment</h2>
              <p className="mt-2 text-muted-foreground">Once we find it in our account, the course opens in My Courses. You do not need to pay again.</p>
              <dl className="mt-6 divide-y rounded-lg border px-4">
                {[...(typedUtr(pending.utr) ? [["UTR", pending.utr]] : []), ["Amount", formatPrice(pending.amount, pending.currency)], ["Sent", formatDate(pending.createdAt.toISOString(), true)], ...(pending.screenshot ? [["Screenshot", "Attached"]] : [])].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 text-right font-medium break-all">{v}</dd></div>)}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="cta" size="lg" className="max-sm:w-full"><Link href="/learn">Go to My Courses</Link></Button>
                {whatsapp && <Button asChild size="lg" variant="outline" className="max-sm:w-full"><a href={whatsappLink(settings.contact.whatsappNumber, `Namaste, I have paid for ${course.title}.${typedUtr(pending.utr) && ` UTR: ${pending.utr}`}`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> Ask about it</a></Button>}
              </div>
            </>
          ) : selfServe && !user ? (
            <>
              <h2 className="text-2xl">First, your account</h2>
              <p className="mt-2 text-muted-foreground">Your lessons and progress are saved in it. You will come straight back here.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Button asChild variant="cta" size="lg"><Link href={`/register?next=${encodeURIComponent(here)}`}>Create account</Link></Button>
                <Button asChild size="lg" variant="outline"><Link href={`/login?next=${encodeURIComponent(here)}`}>I have an account</Link></Button>
              </div>
            </>
          ) : upi ? (
            <>
              {proof?.status === "rejected" && (
                <div role="alert" className="mb-7 flex gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
                  <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
                  <div className="min-w-0"><p className="font-semibold">We could not confirm {typedUtr(proof.utr) ? `UTR ${proof.utr}` : "your payment"}</p><p className="mt-1 break-words">{proof.reason}</p><p className="mt-1 text-sm text-muted-foreground">If you have already paid, do not pay again. Send the correct details below.</p></div>
                </div>
              )}
              <UpiPayment courseId={course._id} price={formatPrice(finalPrice(course), course.currency)} qr={settings.payments.upiQr} upiId={settings.payments.upiId} upiName={settings.payments.upiName} canAttach={isCloudinaryConfigured()} />
              <p className="mt-6 flex items-start gap-2 border-t pt-5 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-text" aria-hidden="true" /><span>We check every payment ourselves, then open your course.{whatsapp && <> Trouble paying? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4 dark:text-gold-text">Message us on WhatsApp</a>.</>}</span></p>
            </>
          ) : selfServe ? (
            <>
              <h2 className="text-2xl">{free ? "This course is free" : "Payment"}</h2>
              <p className="mt-2 mb-6 text-muted-foreground">{free ? "Start whenever you like. Your progress is saved in your account." : "Pay with UPI, card or net banking. Your lessons open as soon as the payment goes through."}</p>
              <EnrollButton courseId={course._id} slug={slug} label={free ? "Start learning" : `Pay ${formatPrice(finalPrice(course), course.currency)}`} />
              {!free && <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-gold-text" aria-hidden="true" />Secure payment by Razorpay</p>}
            </>
          ) : (
            <>
              <h2 className="text-2xl">How to enroll</h2>
              {settings.payments.note && <p className="mt-2 text-muted-foreground">{settings.payments.note}</p>}
              {whatsapp && (
                <>
                  <Button asChild size="lg" className="mt-6 w-full bg-[#0b7a3e] text-white hover:bg-[#096633]"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {settings.labels.whatsapp}</a></Button>
                  <p className="mt-2 text-center text-sm text-muted-foreground">Opens WhatsApp with the course name already written.</p>
                </>
              )}
              <h3 className="mt-8 mb-5 border-t pt-7 text-xl">{whatsapp ? "Or send us your details" : "Send us your details"}</h3>
              <EnquiryForm
                source="course" reference={course.title} subject={`Enrollment: ${course.title}`} message={`I would like to enroll in ${course.title}.`}
                whatsapp={whatsapp} whatsappLabel={settings.labels.whatsapp} user={user ?? undefined}
              />
              {!user && <p className="mt-7 border-t pt-5 text-sm text-muted-foreground">Once we confirm your place, you will need an account to open the lessons. <Link href="/register?next=/learn" className="font-medium text-primary underline underline-offset-4 dark:text-gold-text">Create one now</Link>.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
