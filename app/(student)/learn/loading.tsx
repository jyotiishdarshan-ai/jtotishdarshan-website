import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading your courses">
      <div className="h-72 bg-deep md:h-65" />
      <div className="wrap -mt-18 pb-20">
        <div className="grid overflow-hidden rounded-xl border bg-card shadow-lg md:grid-cols-[2fr_3fr]">
          <Skeleton className="aspect-[16/9] rounded-none md:aspect-auto md:min-h-72" />
          <div className="grid content-center gap-4 p-5 sm:p-7">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-2 h-2 w-full" />
            <Skeleton className="mt-2 h-12 w-full sm:w-36" />
          </div>
        </div>
      </div>
    </div>
  );
}
