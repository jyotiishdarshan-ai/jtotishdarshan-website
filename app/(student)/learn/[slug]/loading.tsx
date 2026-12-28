import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading lesson">
      <div className="h-32 bg-deep sm:h-19" />
      <div className="wrap grid gap-8 py-6 pb-20 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10 lg:py-10 lg:pb-20">
        <div className="grid content-start gap-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="mt-2 aspect-video w-full rounded-xl" />
        </div>
        <Skeleton className="hidden h-96 rounded-xl lg:block" />
      </div>
    </div>
  );
}
