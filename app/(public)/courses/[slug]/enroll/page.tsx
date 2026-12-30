import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CircleAlert, CircleCheck, Clock, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlanChoice } from "@/components/sections/plan-choice";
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
import { monthPlan, monthsLabel, monthsLeft, quote } from "@/lib/month-plan";
import { onlinePaymentReady } from "@/lib/razorpay";
import { getCurrentStudent } from "@/lib/session";
import { getPaidMonths } from "@/lib/student";
import { typedUtr, upiReady } from "@/lib/upi";
import { PaymentProof } from "@/models";

type Props = PageProps<"/courses/[slug]/enroll">;

export const metadata: Metadata = { title: "Enroll", robots: { index: false } };

export default function EnrollPage({ params, searchParams }: Props) {
  return <Suspense fallback={<DetailSkeleton />}>{Promise.all([params, searchParams]).then(([{ slug }, { months }]) => <Enroll slug={slug} wanted={Number(months) || null} />)}</Suspense>;
}

async function Enroll({ slug, wanted }: { slug: string; /** Months chosen in the address. Null for the whole course. */ wanted: number | null }) {
  const [course, settings, user] = await Promise.all([getCourse(slug), getSettings(), getCurrentStudent()]);
  if (!course) notFound();
  const open = user ? await getPaidMonths(user.id, course._id) : undefined;
  // Months this student has already, when there are more to pay for
  const paid = open && monthsLeft(course, open) ? open : 0;
  const enrolled = open !== undefined && !paid;
  const plan = monthPlan(course);
  const count = plan && wanted && quote(course, paid, wanted) ? wanted : paid ? 1 : null;
  const { amount, fromMonth, toMonth } = quote(course, paid, count)!;
  const months = monthsLabel(fromMonth, toMonth);
  const price = formatPrice(amount, course.currency);
  const bought = months ? `${course.title} (${months})` : course.title;
  const free = finalPrice(course) === 0;
  // The last payment this student sent, so they see where it stands when they come back
  const proof = user && !enrolled ? await PaymentProof.findOne({ user: user.id, course: course._id }).sort({ createdAt: -1 }).lean() : null;
  const pending = proof?.status === "pending" ? proof : null;
  const upi = !free && upiReady(settings.payments, course.currency);
  const selfServe = free || upi || (await onlinePaymentReady(settings.payments.mode));
  const path = `/courses/${slug}/enroll`;
  const here = count === null ? path : `${path}?months=${count}`;
  const whatsapp = whatsappLink(settings.contact.whatsappNumber, `Namaste, I would like to ${paid ? "pay for" : "enroll in"}: ${bought}.`);

  const image = course.thumbnail ?? course.banner;
  const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const saving = percentOff(course);
  const facts = [["Level", course.level], ["Language", course.language], ["Mode", course.mode], ["Duration", course.duration], ["Lessons", lessonCount ? plural(lessonCount, "lesson") : ""]].filter(([, v]) => v);

  const choice = plan && <PlanChoice course={course} plan={plan} paid={paid} count={count} fullPrice={finalPrice(course)} path={path} />;

  return (
    <div className="wrap max-w-5xl! py-8 md:py-12">
      <Link href={`/courses/${slug}`} className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline dark:text-gold-text"><ArrowLeft className="size-4" aria-hidden="true" />Back to course</Link>
      <h1 className="mt-2 text-4xl md:text-5xl">{enrolled ? "You are enrolled" : pending ? "Payment sent" : paid ? "Open more months" : "Enroll in this course"}</h1>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
        <aside aria-label="Your course" className="overflow-hidden rounded-xl border bg-card lg:sticky lg:top-24 lg:order-last">
          <div className="flex items-center gap-4 p-4 lg:block lg:p-0">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-deep lg:aspect-video lg:size-auto lg:rounded-none">
              {image ? <MediaImage media={image} alt="" fill sizes="(min-width: 1024px) 380px, 80px" className="object-cover" /> : <KundliChart animate={false} className="absolute inset-0 m-auto h-3/4 text-deep-gold opacity-50" />}
            </div>
            <div className="min-w-0 lg:px-6 lg:pt-5">
              <h2 className="text-xl leading-tight lg:text-2xl">{course.title}</h2>
              {!enrolled && !pending && (months ? <p className="mt-1 text-lg lg:hidden"><span className="font-semibold">{price}</span> for {months.toLowerCase()}</p> : <Price course={course} className="mt-1 text-lg lg:hidden" />)}
            </div>
          </div>
          <dl className={`hidden px-6 pt-3 text-sm lg:block ${enrolled || pending ? "pb-5" : ""}`}>
            {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
          </dl>
          {!enrolled && !pending && (
            <div className="mx-6 mt-3 hidden border-t py-5 lg:block">
              <div className="flex items-baseline justify-between gap-4"><span className="font-semibold">Total</span>{months ? <p className="font-heading text-3xl font-semibold">{price}</p> : <Price course={course} className="justify-end font-heading text-3xl" />}</div>
              {months && <p className="mt-1 text-right text-sm font-medium text-gold-text">{months}</p>}
              {!months && saving > 0 && <p className="mt-1 text-right text-sm font-medium text-gold-text">You save {formatPrice(course.price - finalPrice(course), course.currency)} ({saving}%)</p>}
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
              <p className="mt-2 text-muted-foreground">Once we find it in our account, your lessons open in My Courses. You do not need to pay again.</p>
              <dl className="mt-6 divide-y rounded-lg border px-4">
                {[...(typedUtr(pending.utr) ? [["UTR", pending.utr]] : []), ...(pending.toMonth ? [["For", monthsLabel(pending.fromMonth, pending.toMonth)]] : []), ["Amount", formatPrice(pending.amount, pending.currency)], ["Sent", formatDate(pending.createdAt.toISOString(), true)], ...(pending.screenshot ? [["Screenshot", "Attached"]] : [])].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 text-right font-medium break-all">{v}</dd></div>)}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="cta" size="lg" className="max-sm:w-full"><Link href="/learn">Go to My Courses</Link></Button>
                {whatsapp && <Button asChild size="lg" variant="outline" className="max-sm:w-full"><a href={whatsappLink(settings.contact.whatsappNumber, `Namaste, I have paid for ${[course.title, monthsLabel(pending.fromMonth, pending.toMonth)].filter(Boolean).join(", ")}.${typedUtr(pending.utr) && ` UTR: ${pending.utr}`}`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> Ask about it</a></Button>}
              </div>
            </>
          ) : selfServe && !user ? (
            <>
              {choice}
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
                  <div className="min-w-0"><p className="font-semibold">We could not confirm {typedUtr(proof.utr) ? `UTR ${proof.utr}` : "your payment"}</p><p className="mt-1 wrap-break-word">{proof.reason}</p><p className="mt-1 text-sm text-muted-foreground">If you have already paid, do not pay again. Send the correct details below.</p></div>
                </div>
              )}
              {choice}
              <UpiPayment courseId={course._id} months={count} price={price} qr={settings.payments.upiQr} upiId={settings.payments.upiId} upiName={settings.payments.upiName} canAttach={isCloudinaryConfigured()} />
              <p className="mt-6 flex items-start gap-2 border-t pt-5 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-text" aria-hidden="true" /><span>We check every payment ourselves, then open your {months ? "lessons" : "course"}.{whatsapp && <> Trouble paying? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4 dark:text-gold-text">Message us on WhatsApp</a>.</>}</span></p>
            </>
          ) : selfServe ? (
            <>
              {choice}
              <h2 className="text-2xl">{free ? "This course is free" : "Payment"}</h2>
              <p className="mt-2 mb-6 text-muted-foreground">{free ? "Start whenever you like. Your progress is saved in your account." : "Pay with UPI, card or net banking. Your lessons open as soon as the payment goes through."}</p>
              <EnrollButton courseId={course._id} slug={slug} months={count} label={free ? "Start learning" : `Pay ${price}`} />
              {!free && <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-gold-text" aria-hidden="true" />Secure payment by Razorpay</p>}
            </>
          ) : (
            <>
              {choice}
              <h2 className="text-2xl">{paid ? "How to pay" : "How to enroll"}</h2>
              {settings.payments.note && <p className="mt-2 text-muted-foreground">{settings.payments.note}</p>}
              {whatsapp && (
                <>
                  <Button asChild size="lg" className="mt-6 w-full bg-[#0b7a3e] text-white hover:bg-[#096633]"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-5" /> {settings.labels.whatsapp}</a></Button>
                  <p className="mt-2 text-center text-sm text-muted-foreground">Opens WhatsApp with the course name already written.</p>
                </>
              )}
              <h3 className="mt-8 mb-5 border-t pt-7 text-xl">{whatsapp ? "Or send us your details" : "Send us your details"}</h3>
              <EnquiryForm
                key={bought} source="course" reference={course.title} subject={`Enrollment: ${bought}`} message={`I would like to ${paid ? "pay for" : "enroll in"} ${bought}.`}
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
