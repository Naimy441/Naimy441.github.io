"use client";

import { useMounted } from "@/hooks/use-mounted";
import { useNowMinute } from "@/hooks/use-now";
import { openStatus } from "@/lib/hours";
import { cn } from "@/lib/utils";

/**
 * "Open until 8 pm" / "Opens 5 pm" / "Closed", worked out on the device so it
 * is right at the moment you look.
 */
export function OpenBadge({
  ranges,
  className,
  compact = false,
}: {
  ranges: [number, number][] | null;
  className?: string;
  compact?: boolean;
}) {
  const mounted = useMounted();
  useNowMinute(); // re-render each minute
  if (!mounted) return null;
  const status = openStatus(ranges);
  if (!status) return null;

  const open = status.state === "open";
  const label =
    status.state === "open"
      ? status.soon
        ? `Closes ${status.until}`
        : compact
          ? "Open"
          : `Open till ${status.until}`
      : status.state === "later"
        ? `Opens ${status.opens}`
        : "Closed";

  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold",
        open && !(status.state === "open" && status.soon) && "bg-open-soft text-open",
        status.state === "open" && status.soon && "bg-[#fbeee5] text-soon dark:bg-[#2b1a0e]",
        !open && "bg-muted text-quiet",
        className
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          open ? (status.soon ? "bg-soon" : "breathe bg-open-dot") : "bg-quiet/60"
        )}
      />
      {label}
    </span>
  );
}
