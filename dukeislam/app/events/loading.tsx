import { Skeleton } from "@/components/ui/skeleton";

export default function EventsLoading() {
  return (
    <div className="wrap pt-28 md:pt-36" aria-busy>
      <Skeleton className="h-14 w-72 rounded-2xl" />
      <Skeleton className="mt-5 h-6 w-full max-w-md rounded-full" />
      <Skeleton className="mt-12 h-12 w-full rounded-full" />
      <div className="mt-10 space-y-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-[20px]" />
        ))}
      </div>
    </div>
  );
}
