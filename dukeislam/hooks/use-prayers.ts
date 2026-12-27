"use client";

import { useMemo } from "react";
import { etDateKey } from "@/lib/dates";
import { useAsrSchool } from "@/lib/prefs";
import type { AsrSchool, PrayerDay, PrayerEntry } from "@/lib/prayer";
import { useNowMinute } from "./use-now";

/** How long after the athan we say it's time for the prayer. */
const NOW_MS = 10 * 60_000;

export function withAsr(day: PrayerDay, school: AsrSchool): PrayerDay {
  const late = day.asrHanafi;
  if (school === "standard" || !late) return day;
  return {
    ...day,
    entries: day.entries.map((e) => (e.name === "Asr" ? { ...e, ...late } : e)),
  };
}

export interface PrayerMoment {
  next: PrayerEntry;
  /** The athan was just called */
  isNow: boolean;
  /** The prayer whose window we're in; null between sunrise and Dhuhr */
  current: PrayerEntry | null;
  /** next belongs to tomorrow */
  tomorrow: boolean;
}

export function momentAt(days: PrayerDay[], todayKey: string, ms: number): PrayerMoment | null {
  const from = days.findIndex((d) => d.date === todayKey);
  if (from === -1) return null;
  const today = days[from].entries;
  const all = [...today, ...(days[from + 1]?.entries ?? [])];
  const next = all.find((e) => e.kind === "prayer" && e.utcMs + NOW_MS > ms);
  if (!next) return null;
  const last = [...today].reverse().find((e) => e.utcMs <= ms);
  const current = last ? (last.kind === "prayer" ? last : null) : null;
  return {
    next,
    isNow: ms >= next.utcMs,
    current,
    tomorrow: !today.includes(next),
  };
}

/** Schedules with the reader's Asr applied, plus where we are in the day. */
export function usePrayers(raw: PrayerDay[]) {
  const now = useNowMinute();
  const school = useAsrSchool();
  const days = useMemo(() => raw.map((d) => withAsr(d, school)), [raw, school]);
  const todayKey = now === null ? null : etDateKey(now);
  const moment = now === null || todayKey === null ? null : momentAt(days, todayKey, now);
  return { now, school, days, todayKey, moment };
}

/** "42 min", "3h 12m" */
export function duration(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h}h ${min % 60}m` : `${h}h`;
}
