import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="mt-2 mb-6 h-5 w-48" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <div className="grid gap-6"><Skeleton className="h-36 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
