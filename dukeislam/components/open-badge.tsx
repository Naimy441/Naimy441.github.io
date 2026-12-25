"use client";

import { useMounted } from "@/hooks/use-mounted";
import { useNowMinute } from "@/hooks/use-now";
import { isClosingSoon, isOpenNow } from "@/lib/hours";
import { cn } from "@/lib/utils";

/** Open / Closed, worked out on the device so it is right at the moment you look. */
export function OpenBadge({
  ranges,
  className,
}: {
  ranges: [number, number][] | null;
  className?: string;
}) {
  const mounted = useMounted();
  useNowMinute(); // re-render each minute
  if (!mounted || ranges === null) return null;
  const open = isOpenNow(ranges);
  const soon = open && isClosingSoon(ranges);

  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium",
        open ? "bg-open-soft text-open" : "bg-muted text-quiet",
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", open ? "breathe bg-open" : "bg-quiet/60")} />
      {open ? (soon ? "Closing soon" : "Open") : "Closed"}
    </span>
  );
}
