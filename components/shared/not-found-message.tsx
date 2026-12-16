import Link from "next/link";
import { KundliChart } from "@/components/shared/kundli-chart";
import { Button } from "@/components/ui/button";

export function NotFoundMessage() {
  return (
    <div className="wrap flex flex-col items-center py-16 text-center md:py-24">
      <KundliChart animate={false} className="size-40 text-gold" />
      <h1 className="mt-8 text-4xl md:text-5xl">This page is not in the chart</h1>
      <p className="mt-3 max-w-md text-muted-foreground">The link may be old, or the page may have moved.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg"><Link href="/">Go home</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/services">See services</Link></Button>
      </div>
    </div>
  );
}
