import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-3 mb-6 h-5 w-full max-w-md" />
      <Skeleton className="mb-8 h-11 w-full" />
      <Skeleton className="mb-5 h-11 w-full max-w-md" />
      <div className="grid gap-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}</div>
    </div>
  );
}
