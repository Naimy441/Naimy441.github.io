export type HourRange = [number, number];

const TIME = String.raw`(?:noon|midnight|\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)`;
const RANGE = new RegExp(`(${TIME})\\s*[-–—]\\s*(${TIME})`, "gi");

function parseTime(raw: string, isEnd: boolean): number | null {
  const token = raw.trim().toLowerCase().replace(/\./g, "");
  if (token === "noon") return 12 * 60;
  if (token === "midnight") return isEnd ? 24 * 60 : 0;
  const m = token.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
  if (!m) return null;
  let hour = parseInt(m[1], 10) % 12;
  if (m[3] === "pm") hour += 12;
  return hour * 60 + parseInt(m[2] ?? "0", 10);
}

/**
 * Parses hour strings from the scraper like:
 *   "7 am - 3 pm"
 *   "11 am - Midnight"
 *   "6:30 am - 7 am, 7:30 am - 11 am, Noon - 2 pm"
 *   "6:30 am - 7:30 am 7:30 am - 11 am Noon - 2 pm" (no separators)
 * into ranges of minutes-from-midnight. A range that runs past midnight ends
 * beyond 1440. "Closed" gives an empty list; null means unknown.
 */
export function parseHours(hours: string): HourRange[] | null {
  if (!hours || /not available/i.test(hours)) return null;
  if (/^closed/i.test(hours.trim())) return [];

  const ranges: HourRange[] = [];
  for (const [, startRaw, endRaw] of hours.matchAll(RANGE)) {
    const start = parseTime(startRaw, false);
    let end = parseTime(endRaw, true);
    if (start === null || end === null) return null;
    if (end <= start) end += 24 * 60;
    ranges.push([start, end]);
  }
  return ranges.length > 0 ? ranges : null;
}

/** Joins ranges that touch, so 6:30-7:30 + 7:30-11 reads as one opening. */
export function mergeRanges(ranges: HourRange[]): HourRange[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: HourRange[] = [];
  for (const [start, end] of sorted) {
    const last = out[out.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}

/** Minutes-from-midnight in Duke's timezone (America/New_York). */
export function easternMinutes(ms: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date(ms));
  const hour = parseInt(parts.find((p) => p.type === "hour")?.value ?? "0", 10) % 24;
  const minute = parseInt(parts.find((p) => p.type === "minute")?.value ?? "0", 10);
  return hour * 60 + minute;
}

export function formatMinutes(min: number): string {
  const m = min % (24 * 60);
  if (m === 0) return "midnight";
  if (m === 12 * 60) return "noon";
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, "0")}` : ""} ${h >= 12 ? "PM" : "AM"}`;
}

export type SpotState = "open" | "closing" | "later" | "closed" | "unknown";

export interface SpotStatus {
  state: SpotState;
  /** "Open until 9 PM", "Closes in 20 min", "Opens at 5 PM", "Closed today" */
  label: string;
}

const CLOSING_SOON_MIN = 45;

/** What a hungry person needs to know about a spot at `ms`. */
export function spotStatus(ranges: HourRange[] | null, ms: number): SpotStatus {
  if (!ranges) return { state: "unknown", label: "Hours not posted" };
  if (ranges.length === 0) return { state: "closed", label: "Closed today" };
  const now = easternMinutes(ms);
  const merged = mergeRanges(ranges);
  const current = merged.find(([start, end]) => now >= start && now < end);
  if (current) {
    const left = current[1] - now;
    return left <= CLOSING_SOON_MIN
      ? { state: "closing", label: `Closes in ${left} min` }
      : { state: "open", label: `Open until ${formatMinutes(current[1])}` };
  }
  const next = merged.find(([start]) => start > now);
  if (next) {
    const wait = next[0] - now;
    return {
      state: "later",
      label: wait <= 60 ? `Opens in ${wait} min` : `Opens at ${formatMinutes(next[0])}`,
    };
  }
  return { state: "closed", label: "Closed for the day" };
}

export const isServing = (s: SpotStatus) => s.state === "open" || s.state === "closing";

/** Sort weight: open first, then opening later, unknown, closed. */
export const STATUS_ORDER: Record<SpotState, number> = {
  open: 0,
  closing: 0,
  later: 1,
  unknown: 2,
  closed: 3,
};
