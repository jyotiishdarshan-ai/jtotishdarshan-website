import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <EmptyState title="Not found" text="This record may have been deleted."><Button asChild><Link href="/jyotish-admin">Go to the dashboard</Link></Button></EmptyState>;
}
