import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mt-3 h-5 w-24" />
      <div className="mt-4 mb-6 flex items-center gap-4">
        <Skeleton className="size-14 rounded-full" />
        <div className="grid gap-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-32" /></div>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid gap-6"><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-32 rounded-xl" /></div>
        <div className="grid gap-6 md:max-xl:grid-cols-2"><Skeleton className="h-44 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>
      </div>
    </div>
  );
}
