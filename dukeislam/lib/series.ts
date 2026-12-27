import { etDateKey, etTime } from "./dates";
import { easternMinutes } from "./hours";
import type { MuslimEvent } from "./types";

export interface EventSeries {
  key: string;
  title: string;
  /** "Fridays" */
  day: string;
  time: string;
  next: MuslimEvent;
  count: number;
}

export const seriesKey = (e: MuslimEvent) => e.title.trim().toLowerCase();

const weekday = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "long" }).format(
    new Date(iso),
  );

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Events that repeat on the same weekday, in the order they fall in the week. */
export function findSeries(upcoming: MuslimEvent[]): EventSeries[] {
  const groups = new Map<string, MuslimEvent[]>();
  for (const e of upcoming) {
    const key = seriesKey(e);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const series: EventSeries[] = [];
  for (const [key, list] of groups) {
    if (list.length < 3) continue;
    const day = weekday(list[0].start);
    const sameDay = list.filter((e) => weekday(e.start) === day).length;
    if (sameDay / list.length < 0.7) continue;
    series.push({
      key,
      title: list[0].title,
      day: `${day}s`,
      time: etTime(list[0].start).replace(" ", "\u00a0"),
      next: list[0],
      count: list.length,
    });
  }
  const order = (s: EventSeries) =>
    WEEK.indexOf(s.day.slice(0, -1)) * 1440 + easternMinutes(Date.parse(s.next.start));
  return series.sort((a, b) => order(a) - order(b));
}

export const isJumuah = (e: MuslimEvent) => /jum+['’u]*a*h/i.test(e.title);

export function groupByDay(events: MuslimEvent[]): [string, MuslimEvent[]][] {
  const map = new Map<string, MuslimEvent[]>();
  for (const e of events) {
    const key = etDateKey(e.start);
    map.set(key, [...(map.get(key) ?? []), e]);
  }
  return [...map.entries()];
}
