"use client";

import { useNowMinute } from "@/hooks/use-now";
import { easternMinutes, formatMinutes, isServing, spotStatus } from "@/lib/hours";
import type { Spot } from "@/lib/types";

const list = (names: string[]) => new Intl.ListFormat("en-US").format(names);

/** One plain sentence: is anything open, and if not, when and where is the next meal. */
function summary(spots: Spot[], now: number): { open: boolean; text: string } {
  if (spots.length === 0)
    return {
      open: false,
      text: "Duke hasn’t posted any halal dishes for today. The map shows where halal food is usually served.",
    };

  const byItems = spots.toSorted((a, b) => b.itemCount - a.itemCount);
  const open = byItems.filter((s) => isServing(spotStatus(s.openRanges, now))).map((s) => s.name);
  if (open.length > 2)
    return {
      open: true,
      text: `${open.length} places are open now, including ${open[0]} and ${open[1]}.`,
    };
  if (open.length > 0)
    return { open: true, text: `${list(open)} ${open.length === 1 ? "is" : "are"} open now.` };

  const minutes = easternMinutes(now);
  const opensAt = (s: Spot) =>
    Math.min(...(s.openRanges ?? []).map(([start]) => start).filter((start) => start > minutes));
  const first = Math.min(...byItems.map(opensAt));
  if (Number.isFinite(first)) {
    const names = byItems.filter((s) => opensAt(s) === first).map((s) => s.name);
    const time = formatMinutes(first);
    return {
      open: false,
      text:
        names.length > 2
          ? `Everything is closed right now. ${names[0]} and ${names.length - 1} other places open at ${time}.`
          : `Everything is closed right now. ${list(names)} ${names.length === 1 ? "opens" : "open"} at ${time}.`,
    };
  }

  const unposted = byItems.filter((s) => s.openRanges === null).map((s) => s.name);
  if (unposted.length > 0) {
    const who =
      unposted.length > 2
        ? `${unposted[0]} and ${unposted.length - 1} other places`
        : list(unposted);
    const hours =
      unposted.length === 1
        ? `${who} hasn’t posted its hours.`
        : `${who} haven’t posted their hours.`;
    return {
      open: false,
      text:
        unposted.length === spots.length
          ? `There’s halal food on today’s menu, but ${hours}`
          : `Almost everything is closed for the day. ${hours}`,
    };
  }
  return {
    open: false,
    text: "Everything is closed for the rest of today. The map shows where to find halal food another day.",
  };
}

/** What the site is for, then whether you can eat right now. */
export function FoodNow({ spots }: { spots: Spot[] }) {
  const now = useNowMinute();
  const status = now === null ? null : summary(spots, now);
  return (
    <section aria-labelledby="now-title" className="lg:pt-4">
      <h1
        id="now-title"
        className="text-[clamp(42px,6.2vw,88px)] leading-[0.98] font-medium tracking-[-0.05em] text-balance"
      >
        Find halal food at Duke
      </h1>
      <p className="mt-4 min-h-[2.75em] text-[17px] leading-snug text-muted-foreground md:mt-6 md:text-[19px]">
        {status?.open && (
          <span
            className="mr-2 inline-block size-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
            aria-hidden
          />
        )}
        {status?.text}
      </p>
    </section>
  );
}
