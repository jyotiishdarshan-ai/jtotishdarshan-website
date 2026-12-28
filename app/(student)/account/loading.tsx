import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading your account">
      <div className="h-52 bg-deep md:h-60" />
      <div className="wrap grid items-start gap-6 py-10 pb-20 lg:grid-cols-[1.7fr_1fr] lg:gap-10">
        <div className="grid gap-6"><Skeleton className="h-96 rounded-xl" /><Skeleton className="h-96 rounded-xl" /></div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}
