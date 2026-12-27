"use client";

import Link from "next/link";
import { ChevronRight, Heart } from "lucide-react";
import { SpotIcon, StatusText } from "@/components/food/bits";
import { useNowMinute } from "@/hooks/use-now";
import { spotStatus, STATUS_ORDER } from "@/lib/hours";
import { dishKey, useSaved } from "@/lib/prefs";
import type { Spot } from "@/lib/types";

const SHOWN = 6;

export function EatNow({ spots }: { spots: Spot[] }) {
  const now = useNowMinute();
  const saved = useSaved();

  const rows = spots
    .map((spot) => ({ spot, status: now === null ? null : spotStatus(spot.openRanges, now) }))
    .sort((a, b) =>
      a.status && b.status
        ? STATUS_ORDER[a.status.state] - STATUS_ORDER[b.status.state] ||
          b.spot.itemCount - a.spot.itemCount
        : b.spot.itemCount - a.spot.itemCount,
    );
  const favorites = spots.flatMap((s) => {
    const names = new Set(
      s.categories
        .flatMap((c) => c.items.map((i) => i.name))
        .filter((n) => saved.includes(dishKey(s.name, n))),
    );
    return [...names].map((name) => ({ name, spot: s }));
  });

  return (
    <section aria-labelledby="eat-title">
      <div className="flex items-end justify-between gap-4">
        <h2 id="eat-title" className="title-section">
          Where to eat
        </h2>
        <Link
          href="/food"
          className="press -mr-3 flex h-11 shrink-0 items-center rounded-full px-3 text-[15px] font-medium text-primary hover:bg-accent"
        >
          All halal menus
        </Link>
      </div>

      {rows.length > 0 && (
        <p className="mt-2 text-[17px] text-muted-foreground">
          Places with halal dishes on today’s menu.
        </p>
      )}

      {favorites.length > 0 && (
        <Link
          href="/food?saved=1"
          className="press mt-5 flex items-center gap-3.5 rounded-[20px] bg-card px-4 py-3.5 ring-1 ring-border"
        >
          <Heart className="size-5 shrink-0 text-sun" fill="currentColor" aria-hidden />
          <span className="min-w-0 flex-1 text-[15px] leading-snug">
            <span className="font-semibold">{favorites[0].name}</span> is on at{" "}
            {favorites[0].spot.name}
            {favorites.length > 1 && `, with ${favorites.length - 1} more you saved`}.
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
      )}

      {rows.length > 0 ? (
        <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-2">
          {rows.slice(0, SHOWN).map(({ spot, status }) => {
            const dishes = [...new Set(spot.categories.flatMap((c) => c.items.map((i) => i.name)))];
            return (
              <li key={spot.slug} className="border-b">
                <Link
                  href={`/food?spot=${spot.slug}`}
                  className="group -mx-3 flex items-center gap-4 rounded-[20px] px-3 py-3.5 transition-colors hover:bg-accent/60 active:bg-accent"
                >
                  <SpotIcon src={spot.iconUrl} size={52} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-[17px] font-medium tracking-tight">
                        {spot.name}
                      </span>
                      <StatusText status={status} className="shrink-0 text-[15px]" />
                    </span>
                    <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">
                      {dishes.slice(0, 3).join(", ")}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted-foreground">
          Dining posts menus through the day, and they show up here as soon as they do. The map has
          every place that usually serves halal food.
        </p>
      )}
      {rows.length > SHOWN && (
        <Link href="/food" className="btn btn-quiet mt-4 w-full">
          {rows.length - SHOWN} more {rows.length - SHOWN === 1 ? "place" : "places"}
        </Link>
      )}
    </section>
  );
}
