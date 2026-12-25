"use client";

import Link from "next/link";
import { useNowMinute } from "@/hooks/use-now";
import { nextPrayerIndex, countdown, type PrayerEntry } from "@/lib/prayer-entries";
import { cn } from "@/lib/utils";

/** The next athan, one tap from every page. */
export function NextPrayerChip({ prayers, className }: { prayers: PrayerEntry[]; className?: string }) {
  const now = useNowMinute();
  const i = nextPrayerIndex(prayers, now);
  const next = i >= 0 ? prayers[i] : null;

  return (
    <Link
      href="/#prayer"
      aria-label={next ? `Next prayer: ${next.name} at ${next.display}` : "Today's prayer times"}
      className={cn(
        "glass inline-flex h-11 items-center gap-2 rounded-full pl-3 pr-4 text-[14px] transition-opacity duration-500",
        now === null && "opacity-0",
        className
      )}
    >
      <span className="relative flex size-2">
        <span className="signature absolute inset-0 rounded-full" />
      </span>
      {next ? (
        <>
          <span className="font-medium">{next.name}</span>
          <span className="tabular-nums text-quiet">{next.display.replace(" ", "\u202f")}</span>
          <span className="hidden tabular-nums text-quiet lg:inline">· {countdown(next.utcMs, now!)}</span>
        </>
      ) : (
        <span className="font-medium">Prayer times</span>
      )}
    </Link>
  );
}
