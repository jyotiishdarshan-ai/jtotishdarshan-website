import type { Metadata } from "next";
import { Clock } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { MediaImage } from "@/components/shared/media-image";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/session";
import { getMyCourses, getPendingPayments } from "@/lib/student";

export const metadata: Metadata = { title: "My Courses" };

export default async function MyCoursesPage() {
  const user = await requireUser("/learn");
  const [courses, pending] = await Promise.all([getMyCourses(user.id), getPendingPayments(user.id)]);
  return (
    <div className="wrap py-12 md:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">My courses</h1>
          <p className="mt-2 text-muted-foreground">Namaste, {user.name}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline"><Link href="/account">Account</Link></Button>
        </div>
      </div>
      {pending.length > 0 && (
        <ul className="mb-8 grid gap-3">
          {pending.map((p) => (
            <li key={p.id} className="flex items-start gap-3 rounded-xl border border-gold bg-card p-4">
              <Clock className="mt-0.5 size-5 shrink-0 text-gold-text" aria-hidden="true" />
              <div className="min-w-0"><p className="font-medium">{p.title}: we are checking your payment</p><p className="text-sm break-all text-muted-foreground">UTR {p.utr}. The course appears here once it is confirmed.</p></div>
            </li>
          ))}
        </ul>
      )}
      {courses.length ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <li key={c._id} className="relative flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg">
              <div className="relative aspect-[16/9] bg-deep">{c.thumbnail && <MediaImage media={c.thumbnail} alt="" fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover" />}</div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-2xl leading-tight"><Link href={`/learn/${c.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring">{c.title}</Link></h2>
                <div className="mt-auto pt-5">
                  <Progress value={c.percent} aria-label={`${c.title}: ${c.percent}% complete`} className="h-2" />
                  <p className="mt-2 text-sm text-muted-foreground">{c.done} of {c.total} lessons done</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : pending.length > 0 ? null : (
        <EmptyState title="You have no courses yet" text="When you enroll, your lessons appear here."><Button asChild><Link href="/courses">Browse courses</Link></Button></EmptyState>
      )}
    </div>
  );
}
