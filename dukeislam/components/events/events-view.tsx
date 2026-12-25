"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  CalendarX2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DateLeaf, eventAnchor } from "@/components/event-row";
import { cn } from "@/lib/utils";
import {
  dateKeyOf,
  etDateKey,
  etDayHeading,
  etTime,
  etYear,
  monthGrid,
  monthLabel,
} from "@/lib/dates";
import type { MuslimEvent } from "@/lib/types";
import type { EventsPayload } from "@/lib/events";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

interface Props {
  payload: EventsPayload;
}

export function EventsView({ payload }: Props) {
  // The upcoming/past split and "now" are computed on the server when the page
  // regenerates (every 30 min), which keeps server and client HTML identical.
  const { events, upcoming, past, asOf } = payload;
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const match = (e: MuslimEvent) =>
    !q ||
    e.title.toLowerCase().includes(q) ||
    e.location.toLowerCase().includes(q) ||
    e.description.toLowerCase().includes(q);

  const filteredUpcoming = upcoming.filter(match);
  const filteredPast = past.filter(match);
  const filteredEvents = events.filter(match);

  if (events.length === 0) {
    return (
      <div className="panel px-6 py-16 text-center">
        <CalendarX2 className="mx-auto size-7 text-quiet" aria-hidden />
        <p className="mt-4 text-[20px] font-medium tracking-[-0.02em]">No events right now</p>
        <p className="mt-2 text-[15px] text-quiet">New posts from DukeGroups will show up here.</p>
      </div>
    );
  }

  return (
    <Tabs defaultValue="list" className="gap-0">
      <div className="pb-3">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-quiet" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events"
              className="glass h-12 w-full rounded-full pl-11 pr-12 text-[16px] outline-none placeholder:text-quiet focus-visible:shadow-[var(--shadow-float),0_0_0_2px_var(--ink)] [&::-webkit-search-cancel-button]:hidden"
              aria-label="Search events"
              enterKeyHint="search"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-quiet hover:bg-muted hover:text-ink"
                aria-label="Clear search"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <TabsList className="glass h-12! w-full shrink-0 rounded-full bg-transparent p-1 sm:w-auto">
            <TabsTrigger
              value="list"
              className="h-10! flex-1 gap-2 rounded-full px-5 text-[14px] font-medium text-quiet data-active:bg-ink! data-active:text-ground! data-active:shadow-none dark:data-active:border-transparent"
            >
              Upcoming
              {filteredUpcoming.length > 0 && <span className="tabular-nums opacity-60">{filteredUpcoming.length}</span>}
            </TabsTrigger>
            <TabsTrigger
              value="calendar"
              className="h-10! flex-1 rounded-full px-5 text-[14px] font-medium text-quiet data-active:bg-ink! data-active:text-ground! data-active:shadow-none dark:data-active:border-transparent"
            >
              Calendar
            </TabsTrigger>
          </TabsList>
        </div>
      </div>

      <TabsContent value="list" className="mt-2">
        <UpcomingList upcoming={filteredUpcoming} past={filteredPast} searching={!!q} asOf={asOf} />
      </TabsContent>

      <TabsContent value="calendar" className="mt-2">
        <MonthCalendar events={filteredEvents} now={asOf} />
      </TabsContent>
    </Tabs>
  );
}

function UpcomingList({
  upcoming,
  past,
  searching,
  asOf,
}: {
  upcoming: MuslimEvent[];
  past: MuslimEvent[];
  searching: boolean;
  asOf: number;
}) {
  const [showPast, setShowPast] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, MuslimEvent[]>();
    for (const e of upcoming) {
      const key = etDateKey(e.start);
      (map.get(key) ?? map.set(key, []).get(key)!).push(e);
    }
    return [...map.entries()];
  }, [upcoming]);

  return (
    <div className="space-y-4 md:space-y-6">
      {grouped.length === 0 && (
        <div className="panel px-6 py-12 text-center">
          <CalendarDays className="mx-auto size-7 text-quiet" aria-hidden />
          <p className="mt-4 text-[18px] font-medium tracking-[-0.02em]">
            {searching ? "Nothing matched" : "Nothing scheduled right now"}
          </p>
          <p className="mt-1.5 text-[15px] text-quiet">
            {searching ? "Try a different search." : "New events land here when groups post them."}
          </p>
        </div>
      )}

      {grouped.map(([key, dayEvents]) => (
        <section key={key} aria-label={etDayHeading(dayEvents[0].start)} className="panel overflow-hidden">
          <div className="flex items-center gap-4 border-b border-line px-5 py-3 sm:px-6">
            <DateLeaf iso={dayEvents[0].start} className="w-12 py-1.5" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-medium tracking-[-0.02em]">{etDayHeading(dayEvents[0].start)}</h2>
              <p className="text-[13px] text-quiet tabular-nums">
                {dayEvents.length} {dayEvents.length === 1 ? "event" : "events"}
                {etYear(dayEvents[0].start) !== etYear(new Date(asOf).toISOString()) ? ` · ${etYear(dayEvents[0].start)}` : ""}
              </p>
            </div>
          </div>
          <ul className="divide-y divide-line">
            {dayEvents.map((e) => (
              <li key={e.id}>
                <EventCard event={e} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {past.length > 0 && (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            aria-expanded={showPast}
            className="pill pill-soft text-[14px] text-quiet"
          >
            <ChevronDown
              className={cn("size-4 transition-transform duration-300 ease-out-soft", showPast && "rotate-180")}
              aria-hidden
            />
            {showPast ? "Hide" : "Show"} {past.length} past {past.length === 1 ? "event" : "events"}
          </button>
          {showPast && (
            <ul className="panel rise mt-4 divide-y divide-line overflow-hidden opacity-80">
              {past.map((e) => (
                <li key={e.id}>
                  <EventCard event={e} muted showDate />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function EventCard({
  event,
  muted = false,
  showDate = false,
}: {
  event: MuslimEvent;
  muted?: boolean;
  showDate?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasLongDescription = event.description.length > 180;

  return (
    <article id={eventAnchor(event.id)} className="scroll-mt-40 px-5 py-5 target:bg-brand-soft sm:px-6">
      <p className="text-[14px] font-medium text-brand tabular-nums">
        {showDate ? `${etDayHeading(event.start)} · ` : ""}
        {etTime(event.start)} – {etTime(event.end)}
      </p>
      <h3 className="mt-1 text-[18px] font-medium leading-snug tracking-[-0.02em]">{event.title}</h3>
      {event.location && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[14px] text-quiet">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{event.location}</span>
        </p>
      )}

      {event.description && (
        <div className="mt-3">
          <p
            className={cn(
              "max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed text-quiet",
              !expanded && hasLongDescription && "line-clamp-3"
            )}
          >
            {event.description}
          </p>
          {hasLongDescription && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="mt-1 min-h-9 text-[14px] font-medium text-brand"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>
      )}

      {event.rsvpUrl && !muted && (
        <a
          href={event.rsvpUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pill pill-ink mt-4 text-[14px]"
        >
          RSVP
          <ArrowUpRight className="size-4" aria-hidden />
        </a>
      )}
    </article>
  );
}

function MonthCalendar({ events, now }: { events: MuslimEvent[]; now: number }) {
  const eventsByDay = useMemo(() => {
    const map = new Map<string, MuslimEvent[]>();
    for (const e of events) {
      const key = etDateKey(e.start);
      (map.get(key) ?? map.set(key, []).get(key)!).push(e);
    }
    return map;
  }, [events]);

  const todayKey = etDateKey(now);

  // Start on the month of the first event that hasn't ended, else today's month
  const initialKey =
    events.find((e) => new Date(e.end).getTime() >= now)?.start ?? new Date(now).toISOString();
  const initial = etDateKey(initialKey);
  const [year, setYear] = useState(() => parseInt(initial.slice(0, 4), 10));
  const [month, setMonth] = useState(() => parseInt(initial.slice(5, 7), 10));
  const [selectedDay, setSelectedDay] = useState<string | null>(() => {
    if (eventsByDay.has(todayKey)) return todayKey;
    const next = events.find((e) => new Date(e.end).getTime() >= now);
    return next ? etDateKey(next.start) : null;
  });

  const cells = monthGrid(year, month);

  const navigate = (delta: number) => {
    setSelectedDay(null);
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y--;
    }
    if (m > 12) {
      m = 1;
      y++;
    }
    setMonth(m);
    setYear(y);
  };

  const selectedEvents = selectedDay ? eventsByDay.get(selectedDay) ?? [] : [];

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-start">
      <div className="panel p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="pl-1 text-[17px] font-medium tracking-[-0.02em]">{monthLabel(year, month)}</p>
          <div className="flex gap-1">
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-full text-quiet hover:bg-muted hover:text-ink"
              onClick={() => navigate(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-full text-quiet hover:bg-muted hover:text-ink"
              onClick={() => navigate(1)}
              aria-label="Next month"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center text-[12px] font-medium text-quiet">
          {WEEKDAYS.map((d) => (
            <span key={d} className="py-1.5">
              {d}
            </span>
          ))}
        </div>

        <div key={`${year}-${month}`} className="rise grid grid-cols-7 gap-y-1">
          {cells.map((day, i) => {
            if (day === null) return <span key={`empty-${i}`} />;
            const key = dateKeyOf(year, month, day);
            const dayEvents = eventsByDay.get(key);
            const isToday = key === todayKey;
            const isSelected = key === selectedDay;
            return (
              <button
                key={key}
                type="button"
                disabled={!dayEvents}
                onClick={() => setSelectedDay(isSelected ? null : key)}
                aria-pressed={isSelected}
                aria-label={`${monthLabel(year, month).split(" ")[0]} ${day}${dayEvents ? `, ${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}` : ""}`}
                className={cn(
                  "relative mx-auto flex size-11 flex-col items-center justify-center rounded-full text-[15px] tabular-nums transition-colors",
                  dayEvents && "font-medium hover:bg-muted",
                  isSelected && "bg-ink text-ground hover:bg-ink",
                  !dayEvents && "text-quiet/60",
                  isToday && !isSelected && "ring-1 ring-inset ring-ink/40"
                )}
              >
                {day}
                {dayEvents && (
                  <span className="absolute bottom-1.5 flex gap-0.5">
                    {dayEvents.slice(0, 3).map((_, j) => (
                      <span key={j} className={cn("size-1 rounded-full", isSelected ? "bg-ground" : "bg-brand")} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-40">
        {selectedDay ? (
          <div key={selectedDay} className="panel rise overflow-hidden">
            <h2 className="border-b border-line px-5 py-4 text-[17px] font-medium tracking-[-0.02em] sm:px-6">
              {selectedEvents[0] ? etDayHeading(selectedEvents[0].start) : selectedDay}
            </h2>
            <ul className="divide-y divide-line">
              {selectedEvents.map((e) => (
                <li key={e.id}>
                  <EventCard event={e} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex h-full min-h-40 items-center justify-center rounded-[28px] border border-dashed border-line px-6 text-center text-[15px] text-quiet">
            Pick a highlighted day to see its events
          </div>
        )}
      </div>
    </div>
  );
}
