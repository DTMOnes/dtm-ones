import { ListRowSkeleton, PageShell } from "@/components/page/page-frame";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageShell>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-20 w-full" />
      </div>

      <ListRowSkeleton />
    </PageShell>
  );
}
