import { readFileSync } from "node:fs";
import path from "node:path";
import type { MuslimEvent } from "./types";

/**
 * Local preview data. Menus are often empty over breaks and some live feeds
 * can't be reached from a laptop, so `npm run dev` falls back to a real past
 * menu (Dec 14, 2026) and real Muslim Life events from the repo's history.
 *
 * - development: used only when the live source is empty or unreachable
 * - SAMPLE_DATA=1: always used (handy with `next start`)
 * - SAMPLE_DATA=0: never used
 * Production builds never use it unless SAMPLE_DATA=1 is set on purpose.
 */
export type SampleMode = "off" | "fallback" | "force";

export function sampleMode(): SampleMode {
  if (process.env.SAMPLE_DATA === "1") return "force";
  if (process.env.SAMPLE_DATA === "0") return "off";
  return process.env.NODE_ENV === "development" ? "fallback" : "off";
}

export const SAMPLE_MENU_LABEL = "the Dec 14 menu";

const dir = path.join(process.cwd(), "data", "dev");

export function sampleMenuText(): string {
  return readFileSync(path.join(dir, "sample-halal-menus.txt"), "utf8");
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * Real past events, moved by whole weeks so the first one is coming up next.
 * Weekdays and times of day stay as they were.
 */
export function sampleEvents(now = Date.now()): MuslimEvent[] {
  const raw = JSON.parse(readFileSync(path.join(dir, "sample-events.json"), "utf8")) as (MuslimEvent & {
    rsvpUrl: string | null;
  })[];
  if (raw.length === 0) return [];
  const first = new Date(raw[0].start).getTime();
  const shift = Math.ceil((now - first) / WEEK) * WEEK;
  return raw.map((e) => ({
    ...e,
    start: new Date(new Date(e.start).getTime() + shift).toISOString(),
    end: new Date(new Date(e.end).getTime() + shift).toISOString(),
  }));
}

/** A real December day at Duke (ISNA, Shafi Asr), for when AlAdhan can't be reached. */
export const SAMPLE_TIMINGS = {
  Fajr: "06:02",
  Sunrise: "07:24",
  Dhuhr: "12:21",
  Asr: "14:56",
  Maghrib: "17:16",
  Isha: "18:38",
} as const;
