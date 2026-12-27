"use client";

import { useState } from "react";
import { ChevronRight, Footprints } from "lucide-react";
import { EventPlace, EventSheet } from "@/components/events/bits";
import { useNowMinute } from "@/hooks/use-now";
import { etDateKey, etDayHeading, etTime } from "@/lib/dates";
import { prayerPlaceFor } from "@/lib/places";
import { seriesKey } from "@/lib/series";
import type { MuslimEvent } from "@/lib/types";

/** The next prayer at each place that holds Jumu'ah. */
export function Jumuah({ events }: { events: MuslimEvent[] }) {
  const now = useNowMinute();
  const [open, setOpen] = useState<MuslimEvent | null>(null);

  const places = new Map<string, MuslimEvent>();
  for (const e of events) {
    if (now !== null && Date.parse(e.end) <= now) continue;
    if (!places.has(seriesKey(e))) places.set(seriesKey(e), e);
  }
  const next = [...places.values()].sort(
    (a, b) =>
      etDateKey(a.start).localeCompare(etDateKey(b.start)) || a.start.localeCompare(b.start),
  );
  if (next.length === 0) return null;

  return (
    <section aria-labelledby="jumuah-title">
      <h2 id="jumuah-title" className="text-[22px] font-medium tracking-[-0.03em]">
        Jumu’ah
      </h2>
      <ul className="mt-4 divide-y overflow-hidden rounded-[24px] bg-card ring-1 ring-border">
        {next.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => setOpen(e)}
              className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-accent"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[26px] leading-tight font-medium tracking-[-0.035em]">
                  {etTime(e.start)}
                </span>
                <EventPlace event={e} className="mt-1.5 max-w-full text-[15px]" />
                <span className="mt-0.5 block text-[15px] text-muted-foreground">
                  {now !== null && etDateKey(now) === etDateKey(e.start)
                    ? "Today"
                    : `Next on ${etDayHeading(e.start)}`}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </button>
            <WalkLink location={e.location} />
          </li>
        ))}
      </ul>
      <EventSheet event={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function WalkLink({ location }: { location: string }) {
  const place = prayerPlaceFor(location);
  if (!place) return null;
  return (
    <a
      href={place.links.walk}
      target="_blank"
      rel="noopener noreferrer"
      className="btn btn-quiet btn-small mx-5 mb-5"
      aria-label={`Walking directions to ${place.name}`}
    >
      <Footprints className="size-[18px]" aria-hidden />
      Walk there
    </a>
  );
}
