"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { OpenBadge } from "@/components/open-badge";
import { useMounted } from "@/hooks/use-mounted";
import { isOpenNow } from "@/lib/hours";
import { slugify } from "@/lib/utils";
import type { Restaurant } from "@/lib/types";

/** The spots serving halal food today, open ones first. */
export function FoodToday({ restaurants, limit = 5 }: { restaurants: Restaurant[]; limit?: number }) {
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
    <ul className="divide-y divide-line">
      {shown.map((r) => (
        <li key={r.name}>
          <Link
            href={`/food#${slugify(r.name)}`}
            className="tap-row -mx-5 flex min-h-[64px] items-center gap-3 px-5 py-3 sm:-mx-8 sm:px-8"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-medium tracking-[-0.01em]">{r.name}</span>
              <span className="block truncate text-[13px] text-quiet">
                {r.itemCount} halal {r.itemCount === 1 ? "dish" : "dishes"}
                {r.hours ? ` · ${r.hours}` : ""}
              </span>
            </span>
            <OpenBadge ranges={r.openRanges} />
            <ChevronRight className="size-4 shrink-0 text-quiet" aria-hidden />
          </Link>
        </li>
      ))}
      {rest > 0 && (
        <li>
          <Link
            href="/food"
            className="tap-row -mx-5 flex min-h-[52px] items-center justify-between px-5 text-[15px] text-quiet sm:-mx-8 sm:px-8"
          >
            {rest} more {rest === 1 ? "spot" : "spots"}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </li>
      )}
    </ul>
  );
}
