"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Chip, SearchField } from "@/components/shell/search-field";
import { OnSearchParams } from "@/components/shell/search-params";
import { useNowMinute } from "@/hooks/use-now";
import { dateKeyOf, etDateKey, formatDateKey, monthGrid, monthLabel } from "@/lib/dates";
import type { EventsPayload } from "@/lib/events";
import { buzz } from "@/lib/prefs";
import { findSeries, groupByDay, seriesKey, type EventSeries } from "@/lib/series";
import type { MuslimEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DayMark, EventPlace, EventRow, EventSheet } from "./bits";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Days shown before "Show more" */
const PAGE = 12;

type Filter = "all" | "once" | string;

export function EventsView({ payload }: { payload: EventsPayload }) {
  const clock = useNowMinute();
  // The page is cached, so the browser re-checks what has already ended
  const now = clock ?? payload.asOf;
  const { events } = payload;
  const upcoming = useMemo(() => events.filter((e) => Date.parse(e.end) >= now), [events, now]);
  const past = useMemo(
    () => events.filter((e) => Date.parse(e.end) < now).reverse(),
    [events, now]
  );
  const series = useMemo(() => findSeries(upcoming), [upcoming]);
  const weekly = useMemo(() => new Set(series.map((s) => s.key)), [series]);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [day, setDay] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [showPast, setShowPast] = useState(false);
  const [selected, setSelected] = useState<MuslimEvent | null>(null);

  const matches = (e: MuslimEvent) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const text = `${e.title} ${e.location} ${e.host ?? ""} ${e.description}`.toLowerCase();
    if (!words.every((w) => text.includes(w))) return false;
    if (filter === "all") return true;
    if (filter === "once") return !weekly.has(seriesKey(e));
    return seriesKey(e) === filter;
  };

  const listed = upcoming.filter(matches);
  const days = groupByDay(day ? events.filter(matches).filter((e) => etDateKey(e.start) === day) : listed);
  const shownDays = day ? days : days.slice(0, limit);
  const listedPast = past.filter(matches);

  const pick = (f: Filter) => {
    setFilter(f);
    setDay(null);
    setLimit(PAGE);
    buzz();
  };

  if (events.length === 0) {
    return (
      <p className="mt-8 max-w-lg text-[19px] leading-relaxed text-muted-foreground">
        Nothing is on the calendar right now. When a group posts an event on DukeGroups, it shows up
        here.
      </p>
    );
  }

  return (
    <>
      <OnSearchParams
        onChange={(params) => {
          const e = events.find((x) => x.id === params.get("event"));
          if (e) setSelected(e);
        }}
      />

      {series.length > 0 && (
        <section aria-labelledby="weekly-title" className="mt-10 md:mt-14">
          <h2 id="weekly-title" className="text-[22px] font-medium tracking-[-0.03em]">
            Every week
          </h2>
          <ul className="no-bar -mx-5 mt-3 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 py-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:overflow-visible md:px-0">
            {series.map((s) => (
              <li key={s.key} className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                <SeriesCard series={s} onSelect={() => setSelected(s.next)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-10 md:mt-20 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20">
        <aside className="lg:order-2">
          <div className="lg:sticky lg:top-24">
            <MonthCalendar
              events={events}
              now={now}
              selected={day}
              onSelect={(d) => {
                setDay(d);
                buzz();
              }}
            />
          </div>
        </aside>

        <section aria-label="Events" className="lg:order-1">
          <SearchField value={query} onChange={(v) => {
            setQuery(v);
            setDay(null);
          }} label="Search events" />
          <div className="no-bar -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
            <Chip active={filter === "all"} onClick={() => pick("all")}>
              All
            </Chip>
            {series.length > 0 && (
              <Chip active={filter === "once"} onClick={() => pick("once")}>
                One-time
              </Chip>
            )}
            {series.map((s) => (
              <Chip key={s.key} active={filter === s.key} onClick={() => pick(s.key)}>
                {s.title}
              </Chip>
            ))}
          </div>

          {day && (
            <div className="mt-8 flex items-center justify-between gap-4">
              <h2 className="text-[22px] font-medium tracking-[-0.03em]">{formatDateKey(day)}</h2>
              <button
                type="button"
                onClick={() => setDay(null)}
                className="btn btn-quiet btn-small"
              >
                All days
              </button>
            </div>
          )}

          {shownDays.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-[22px] font-medium tracking-[-0.03em]">
                {query ? `No events match “${query.trim()}”` : "Nothing coming up here"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  pick("all");
                }}
                className="btn btn-quiet mt-5"
              >
                Show all events
              </button>
            </div>
          ) : (
            <ol className="mt-4">
              {shownDays.map(([key, list]) => (
                <li key={key} className="flex gap-5 border-b py-4 last:border-0 md:gap-8">
                  <DayMark iso={list[0].start} className="pt-3" />
                  <div className="min-w-0 flex-1">
                    {list.map((e) => (
                      <EventRow key={e.id} event={e} onSelect={setSelected} />
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {!day && days.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE)}
              className="btn btn-quiet mt-4 w-full"
            >
              Show more
            </button>
          )}

          {!day && listedPast.length > 0 && (
            <div className="mt-12 border-t pt-5">
              <button
                type="button"
                aria-expanded={showPast}
                onClick={() => setShowPast((v) => !v)}
                className="press -ml-3 flex h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-primary hover:bg-accent"
              >
                <ChevronDown
                  className={cn("size-[18px] transition-transform", showPast && "rotate-180")}
                  aria-hidden
                />
                {showPast ? "Hide" : "Show"} {listedPast.length} past{" "}
                {listedPast.length === 1 ? "event" : "events"}
              </button>
              {showPast && (
                <ol className="mt-2">
                  {groupByDay(listedPast).map(([key, list]) => (
                    <li key={key} className="flex gap-5 border-b py-4 last:border-0 md:gap-8">
                      <DayMark iso={list[0].start} className="pt-3 opacity-65" />
                      <div className="min-w-0 flex-1">
                        {list.map((e) => (
                          <EventRow key={e.id} event={e} onSelect={setSelected} muted />
                        ))}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </section>
      </div>

      <EventSheet event={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function SeriesCard({ series, onSelect }: { series: EventSeries; onSelect: () => void }) {
  const next = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
  }).format(new Date(series.next.start));
  return (
    <button
      type="button"
      onClick={onSelect}
      className="press flex h-full w-full flex-col rounded-[24px] bg-card p-5 text-left ring-1 ring-border hover:bg-accent/50"
    >
      <span className="text-[26px] leading-[1.1] font-medium tracking-[-0.035em]">
        {series.day}, {series.time}
      </span>
      <span className="mt-2 text-[17px] leading-snug">{series.title}</span>
      <span className="mt-auto flex flex-wrap gap-x-4 pt-5 text-[15px] text-muted-foreground">
        <span>Next on {next}</span>
        <EventPlace event={series.next} />
      </span>
    </button>
  );
}

function MonthCalendar({
  events,
  now,
  selected,
  onSelect,
}: {
  events: MuslimEvent[];
  now: number;
  selected: string | null;
  onSelect: (day: string | null) => void;
}) {
  const byDay = useMemo(() => new Map(groupByDay(events)), [events]);
  const todayKey = etDateKey(now);

  // Open on the month of the next event
  const firstKey = etDateKey(events.find((e) => Date.parse(e.end) >= now)?.start ?? now);
  const [offset, setOffset] = useState(0);
  const [direction, setDirection] = useState(0);
  const index = parseInt(firstKey.slice(0, 4), 10) * 12 + parseInt(firstKey.slice(5, 7), 10) - 1 + offset;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;

  const go = (delta: number) => {
    setDirection(delta);
    setOffset((o) => o + delta);
    buzz();
  };

  return (
    <section aria-label="Calendar" className="rounded-[28px] bg-card p-5 ring-1 ring-border">
      <div className="flex items-center justify-between pl-2">
        <h2 className="text-[19px] font-medium tracking-[-0.02em]" aria-live="polite">
          {monthLabel(year, month)}
        </h2>
        <div className="flex">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous month"
            className="press flex size-11 items-center justify-center rounded-full hover:bg-accent"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next month"
            className="press flex size-11 items-center justify-center rounded-full hover:bg-accent"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-7 text-center text-[13px] text-muted-foreground">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1.5">
            {d}
          </span>
        ))}
      </div>

      <div className="overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={index}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            className="grid grid-cols-7"
          >
            {monthGrid(year, month).map((d, i) => {
              if (d === null) return <span key={`empty-${i}`} />;
              const key = dateKeyOf(year, month, d);
              const count = byDay.get(key)?.length ?? 0;
              const isSelected = key === selected;
              const isToday = key === todayKey;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={count === 0}
                  aria-pressed={isSelected}
                  aria-label={`${formatDateKey(key)}${count ? `, ${count} ${count === 1 ? "event" : "events"}` : ""}`}
                  onClick={() => onSelect(isSelected ? null : key)}
                  className={cn(
                    "press relative mx-auto flex aspect-square w-full max-w-12 items-center justify-center rounded-full text-[15px] tabular-nums",
                    count > 0 ? "font-semibold hover:bg-accent" : "text-muted-foreground",
                    isToday && !isSelected && "ring-2 ring-sun ring-inset",
                    isSelected && "bg-primary text-primary-foreground hover:bg-primary"
                  )}
                >
                  {d}
                  {count > 0 && (
                    <span className="absolute bottom-[14%] flex gap-0.5" aria-hidden>
                      {Array.from({ length: Math.min(count, 3) }, (_, j) => (
                        <span
                          key={j}
                          className={cn(
                            "size-1 rounded-full",
                            isSelected ? "bg-primary-foreground" : "bg-primary"
                          )}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
