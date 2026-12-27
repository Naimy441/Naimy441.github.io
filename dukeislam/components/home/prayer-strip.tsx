"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { duration, usePrayers } from "@/hooks/use-prayers";
import { etDateKey, etTime, formatDateKey } from "@/lib/dates";
import type { PrayerDay } from "@/lib/prayer";
import type { MuslimEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Today's prayers in one card, under the sky's color. The full sun path is on the Prayer page. */
export function PrayerStrip({ days: raw, jumuah }: { days: PrayerDay[]; jumuah: MuslimEvent[] }) {
  const { now, days, todayKey, moment } = usePrayers(raw);
  const day = days.find((d) => d.date === todayKey) ?? days[0];
  const next = moment?.next;
  const today = jumuah.filter(
    (e) => etDateKey(e.start) === day.date && now !== null && Date.parse(e.end) > now,
  );

  let title = "Prayer times";
  if (moment && next && now !== null)
    title = moment.isNow
      ? `Time for ${next.name}`
      : `${next.name} in ${duration(next.utcMs - now)}`;
  // A copy saved long ago and opened offline: never pass old times off as today's
  else if (todayKey !== null) title = `Times for ${formatDateKey(day.date)}`;

  return (
    <Link
      href="/prayers"
      className="on-sky press group block self-end rounded-[28px] px-5 max-[359px]:px-3.5 pt-4 pb-5 md:px-6 md:pt-5"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-[22px] font-medium tracking-[-0.03em]">{title}</span>
        <span className="flex items-center gap-0.5 text-[15px] text-sky-quiet">
          All times
          <ChevronRight
            className="size-5 transition-transform duration-300 group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
      </span>
      <span className="mt-3 flex justify-between gap-1">
        {day.entries
          .filter((e) => e.kind === "prayer")
          .map((e) => {
            const isNext = !moment?.tomorrow && e.name === next?.name;
            return (
              <span
                key={e.name}
                className="text-[13px] leading-tight max-[359px]:text-[12px] md:text-[15px]"
              >
                <span className={cn("flex items-center gap-1.5", !isNext && "text-sky-quiet")}>
                  {e.name}
                  {isNext && <span className="size-1.5 rounded-full bg-sun" />}
                </span>
                <span
                  className={cn(
                    "mt-0.5 block text-[17px] tracking-tight whitespace-nowrap tabular-nums max-[359px]:text-[14px] md:text-[19px]",
                    isNext ? "font-semibold" : "font-medium",
                  )}
                >
                  {e.display.slice(0, -3)}
                  <span className="ml-0.5 text-[10px] max-[359px]:text-[8px] font-medium tracking-normal text-sky-quiet md:text-[12px]">
                    {e.display.slice(-2)}
                  </span>
                </span>
              </span>
            );
          })}
      </span>
      {today.length > 0 && (
        <span className="mt-3 block text-[15px] leading-snug text-sky-quiet">
          Jumu’ah today:{" "}
          {today.map((e) => etTime(e.start) + (e.location ? `, ${e.location}` : "")).join("; ")}
        </span>
      )}
    </Link>
  );
}
