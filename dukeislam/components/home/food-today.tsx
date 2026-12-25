"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { OpenBadge } from "@/components/open-badge";
import { useMounted } from "@/hooks/use-mounted";
import { isOpenNow } from "@/lib/hours";
import { slugify } from "@/lib/utils";
import type { Restaurant } from "@/lib/types";

function dishPreview(r: Restaurant, count = 3): { names: string[]; more: number } {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const c of r.categories) {
    for (const i of c.items) {
      const key = i.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      if (names.length < count) names.push(i.name);
    }
  }
  return { names, more: Math.max(0, seen.size - names.length) };
}

/** Every spot serving halal food today, open ones first, with what's on. */
export function FoodToday({ restaurants, limit = 6 }: { restaurants: Restaurant[]; limit?: number }) {
  const mounted = useMounted();
  const rows = [...restaurants].sort((a, b) => {
    if (mounted) {
      const diff = (isOpenNow(a.openRanges) ? 0 : 1) - (isOpenNow(b.openRanges) ? 0 : 1);
      if (diff !== 0) return diff;
    }
    return b.itemCount - a.itemCount;
  });
  const shown = rows.slice(0, limit);
  const rest = rows.length - shown.length;

  return (
    <div className="space-y-2.5">
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {shown.map((r) => {
          const { names, more } = dishPreview(r);
          return (
            <li key={r.name}>
              <Link
                href={`/food#${slugify(r.name)}`}
                className="panel group flex h-full flex-col gap-2 rounded-[22px] p-4 transition-shadow duration-200 hover:shadow-[0_0_0_1px_var(--royal),0_14px_32px_-22px_#01216966] sm:p-5"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="text-[17px] font-semibold leading-snug tracking-[-0.01em] text-heading">
                    {r.name}
                  </span>
                  <OpenBadge ranges={r.openRanges} className="-mr-1 -mt-0.5" />
                </span>
                <span className="text-[14px] leading-relaxed text-quiet">
                  {names.join(" · ")}
                  {more > 0 && <span className="text-quiet/80"> · +{more} more</span>}
                </span>
                <span className="mt-auto flex items-center justify-between pt-1 text-[13px] text-quiet">
                  <span>{r.hours || "Hours not posted"}</span>
                  <ChevronRight className="size-4 text-royal transition-transform group-hover:translate-x-0.5 dark:text-brand" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {rest > 0 && (
        <Link
          href="/food"
          className="panel flex min-h-12 items-center justify-between rounded-[22px] px-5 text-[15px] font-medium text-royal dark:text-brand"
        >
          {rest} more {rest === 1 ? "spot" : "spots"} serving halal today
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
