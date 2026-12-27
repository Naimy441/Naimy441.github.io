"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Sunrise } from "lucide-react";
import { AddToCalendar } from "@/components/prayer/add-to-calendar";
import { duration, momentAt, usePrayers } from "@/hooks/use-prayers";
import { etDateKey, etTime, formatDateKey } from "@/lib/dates";
import type { PrayerDay } from "@/lib/prayer";
import type { MuslimEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SunPath } from "./sun-path";

const AHEAD = 6;

export function TodayHero({ days: raw, jumuah }: { days: PrayerDay[]; jumuah: MuslimEvent[] }) {
  const { now, days, todayKey, moment } = usePrayers(raw);
  const [offset, setOffset] = useState(0);

  const todayIndex = Math.max(
    0,
    days.findIndex((d) => d.date === todayKey),
  );
  const index = Math.min(todayIndex + offset, days.length - 1);
  const day = days[index];
  const isToday = offset === 0;
  const isStale = todayKey !== null && days[todayIndex].date !== todayKey;
  const maxOffset = Math.min(AHEAD, days.length - 1 - todayIndex);

  const nextToday = isToday && moment && !moment.tomorrow ? moment.next.name : null;
  const jumuahs = jumuah.filter(
    (e) =>
      etDateKey(e.start) === day.date && (!isToday || (now !== null && Date.parse(e.end) > now)),
  );

  const [weekday, ...rest] = formatDateKey(day.date).split(", ");
  const fajr = day.entries[0];
  const isha = day.entries[day.entries.length - 1];
  const sunrise = day.entries.find((e) => e.kind === "sunrise");

  let headline: string | null = null;
  let detail = "";
  if (!isToday) {
    headline = index === todayIndex + 1 ? "Tomorrow" : weekday;
    detail = `Fajr at ${fajr.display}, Isha at ${isha.display}.`;
  } else if (moment && now !== null) {
    const { next, isNow, current, tomorrow } = moment;
    headline = isNow ? `Time for ${next.name}` : `${next.name} in ${duration(next.utcMs - now)}`;
    if (isNow) detail = `${next.name} started at ${next.display}.`;
    else if (tomorrow) detail = `You can pray Isha now. Fajr is at ${next.display} tomorrow.`;
    else if (current?.name === "Fajr" && sunrise)
      detail = `Fajr ends at sunrise, ${sunrise.display}. ${next.name} is at ${next.display}.`;
    else if (current) detail = `You can pray ${current.name} until ${next.display}.`;
    else detail = `${next.name} starts at ${next.display}.`;
  } else if (todayKey !== null) {
    // A copy saved long ago and opened offline: never pass old times off as today's
    headline = "You’re offline";
    detail = `These times are for ${formatDateKey(day.date)}. Connect to see today’s.`;
  }

  const describe = (ms: number) => {
    const m = momentAt(days, day.date, ms);
    if (!m) return "After Isha";
    return m.isNow ? `Time for ${m.next.name}` : `${m.next.name} in ${duration(m.next.utcMs - ms)}`;
  };

  return (
    <section
      aria-labelledby="today-title"
      className="[--down:112px] [--up:clamp(150px,24svh,230px)] md:[--down:140px] md:[--up:clamp(200px,34svh,340px)]"
    >
      <div className="on-sky pt-24 pb-(--up) md:pt-28">
        <div className="wrap">
          <h1 id="today-title" className="text-[17px] text-sky-quiet">
            Prayer times at Duke
          </h1>

          <div className="mt-5 min-h-[112px] md:mt-6 md:min-h-[150px]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {headline && (
                <motion.div
                  key={isToday ? (moment?.next.name ?? "today") : day.date}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.9, 0.2, 1] }}
                >
                  <p className="text-[clamp(50px,8.4vw,116px)] leading-[0.95] font-medium tracking-[-0.055em] text-balance">
                    {headline}
                  </p>
                  <p className="mt-4 max-w-[34em] text-[17px] leading-snug text-sky-quiet md:text-[19px]">
                    {detail}
                    {jumuahs.length > 0 &&
                      ` Jumu’ah is at ${jumuahs
                        .map((e) => etTime(e.start) + (e.location ? ` (${e.location})` : ""))
                        .join(" and ")}.`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <div className="flex h-12 items-center rounded-full bg-sky-ink/8 p-1">
              <StepButton
                label="Previous day"
                disabled={offset === 0}
                onClick={() => setOffset((o) => o - 1)}
              >
                <ChevronLeft className="size-5" aria-hidden />
              </StepButton>
              <button
                type="button"
                onClick={() => setOffset(0)}
                aria-label={isToday ? undefined : "Back to today"}
                className="min-w-[9.5rem] px-1 text-center text-[15px] font-medium tabular-nums"
              >
                {weekday.slice(0, 3)}, {rest.join(", ")}
              </button>
              <StepButton
                label="Next day"
                disabled={offset >= maxOffset}
                onClick={() => setOffset((o) => o + 1)}
              >
                <ChevronRight className="size-5" aria-hidden />
              </StepButton>
            </div>
            {day.hijri && <p className="text-[15px] text-sky-quiet md:px-2">{day.hijri}</p>}
          </div>
        </div>
      </div>

      <div className="mt-[calc(var(--up)*-1)]">
        <SunPath
          day={day}
          now={isToday && !isStale ? now : null}
          nextName={nextToday}
          describe={describe}
        />
      </div>

      <div className="wrap">
        {/* On wide screens the path carries these labels */}
        <ul className="mt-2 grid grid-cols-3 gap-y-4 md:sr-only">
          {day.entries.map((e) => (
            <li
              key={e.name}
              className={cn(
                "relative pl-3.5",
                "before:absolute before:inset-y-0.5 before:left-0 before:w-[3px] before:rounded-full",
                e.name === nextToday ? "before:bg-sun" : "before:bg-border",
              )}
            >
              <span className="flex items-center gap-1.5 text-[15px] text-muted-foreground">
                {e.name}
                {e.kind === "sunrise" && <Sunrise className="size-3.5" aria-hidden />}
              </span>
              <span
                className={cn(
                  "block text-[19px] tracking-tight",
                  e.name === nextToday ? "font-semibold" : "font-medium",
                )}
              >
                {e.display}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-2.5 md:mt-4 md:justify-between">
          <div className="flex w-full gap-2.5 md:w-auto">
            <AddToCalendar className="flex-1 md:flex-none" />
          </div>
        </div>
      </div>
    </section>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="press flex size-10 items-center justify-center rounded-full hover:bg-sky-ink/10 disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}
