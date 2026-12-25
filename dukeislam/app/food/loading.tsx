import { Skeleton } from "@/components/ui/skeleton";

export default function FoodLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="space-y-3 pb-6 pt-4 md:pb-10 md:pt-10">
        <Skeleton className="h-4 w-40 rounded-full" />
        <Skeleton className="h-12 w-64 rounded-2xl md:h-16 md:w-96" />
        <Skeleton className="h-5 w-full max-w-md rounded-full" />
      </div>
      <Skeleton className="mb-3 h-12 w-full rounded-full" />
      <div className="mb-6 flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-[28px]" />
        ))}
      </div>
    </div>
  );
}
