import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-2 mb-6 h-5 w-72 max-w-full" />
      <div className="rounded-xl border bg-card">
        <div className="flex items-center gap-4 p-5 sm:p-6">
          <Skeleton className="size-14 shrink-0 rounded-full sm:size-16" />
          <div className="grid flex-1 gap-2"><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-56 max-w-full" /></div>
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="grid gap-x-10 gap-y-5 border-t p-5 sm:p-6 xl:grid-cols-[1fr_2fr]">
            <div className="grid content-start gap-2"><Skeleton className="h-6 w-28" /><Skeleton className="h-4 w-full max-w-60" /></div>
            <div className="grid gap-5 sm:grid-cols-2"><Skeleton className="h-18" /><Skeleton className="h-18" /><Skeleton className="h-11 sm:w-36" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
