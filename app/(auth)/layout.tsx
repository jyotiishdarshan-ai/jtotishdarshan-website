import { BookOpen, CircleCheck, ShieldCheck } from "lucide-react";
import { SiteShell } from "@/components/sections/site-shell";
import { KundliChart } from "@/components/shared/kundli-chart";

const POINTS = [
  { icon: BookOpen, text: "All your courses and lessons in one place" },
  { icon: CircleCheck, text: "Your progress saved lesson by lesson" },
  { icon: ShieldCheck, text: "Your email confirmed with a code" },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteShell>
      <div className="wrap py-8 sm:py-12 lg:py-16">
        <div className="mx-auto grid max-w-lg overflow-hidden rounded-2xl border bg-card shadow-sm lg:max-w-none lg:grid-cols-[1fr_1.15fr]">
          <aside aria-label="Your student account" className="hidden flex-col justify-between gap-10 bg-deep p-10 text-deep-foreground lg:flex xl:p-12">
            <p className="font-heading text-4xl leading-tight font-semibold text-balance">Learn Jyotish at the pace that suits you</p>
            <KundliChart animate={false} className="mx-auto w-full max-w-60 text-deep-gold opacity-80" />
            <ul className="grid gap-4">
              {POINTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-deep-gold" aria-hidden="true" />
                  <span className="text-deep-foreground/90">{text}</span>
                </li>
              ))}
            </ul>
          </aside>
          <div className="flex min-w-0 flex-col justify-center p-5 sm:p-10 xl:px-16 xl:py-14">{children}</div>
        </div>
      </div>
    </SiteShell>
  );
}
