"use client";

import Link from "next/link";
import { useState } from "react";
import { DayMark, EventRow, EventSheet } from "@/components/events/bits";
import { groupByDay } from "@/lib/series";
import type { MuslimEvent } from "@/lib/types";

export function ComingUp({ events }: { events: MuslimEvent[] }) {
  const [selected, setSelected] = useState<MuslimEvent | null>(null);
  return (
    <section aria-labelledby="events-title">
      <div className="flex items-end justify-between gap-4">
        <h2 id="events-title" className="title-section">
          Upcoming events
        </h2>
        <Link
          href="/events"
          className="press -mr-3 flex h-11 shrink-0 items-center rounded-full px-3 text-[15px] font-medium text-primary hover:bg-accent"
        >
          All events
        </Link>
      </div>
      {events.length > 0 ? (
        <ol className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-16 border-t md:grid-cols-2">
          {groupByDay(events).map(([key, list]) => (
            <li key={key} className="flex gap-5 border-b py-4">
              <DayMark iso={list[0].start} className="pt-3" />
              <div className="min-w-0 flex-1">
                {list.map((e) => (
                  <EventRow key={e.id} event={e} onSelect={setSelected} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-[17px] text-muted-foreground">
          Nothing is on the calendar yet. New events from DukeGroups show up here.
        </p>
      )}
      <EventSheet event={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
