import { Skeleton } from "@/components/ui/skeleton";

export default function EventsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="space-y-3 pb-6 pt-4 md:pb-10 md:pt-10">
        <Skeleton className="h-4 w-40 rounded-full" />
        <Skeleton className="h-12 w-48 rounded-2xl md:h-16 md:w-72" />
        <Skeleton className="h-5 w-full max-w-md rounded-full" />
      </div>
      <Skeleton className="mb-6 h-12 w-full rounded-full" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-48 rounded-[28px]" />
        ))}
      </div>
    </div>
  );
}
