import { etDateKey, etNaiveToUtc } from "./dates";

// Center for Muslim Life, per AlAdhan geocoding
export const PRAYER_ADDRESS = "2080 Duke University Road, Durham, NC 27708";

// Method 2 = ISNA (standard for North America); school 0 = Shafi Asr
const METHOD = 2;
const SCHOOL = 0;
const BASE = "https://api.aladhan.com/v1";

export const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];

export interface DailyPrayers {
  /** "YYYY-MM-DD" (Eastern) */
  date: string;
  /** e.g. "Ṣafar 8, 1448" */
  hijri: string | null;
  /** Prayer name -> "HH:MM" Eastern wall-clock */
  timings: Record<PrayerName, string>;
  sunrise: string | null;
  /** Hanafi Asr "HH:MM", when available */
  asrHanafi?: string | null;
}

export type AsrSchool = "standard" | "hanafi";

/** One line of a day's schedule, ready for the browser. */
export interface PrayerEntry {
  name: string;
  /** "5:03 AM" (Eastern) */
  display: string;
  /** UTC ms of the athan (or sunrise) */
  utcMs: number;
  /** Sunrise is informational and never "next" */
  kind: "prayer" | "sunrise";
}

export interface PrayerDay {
  date: string;
  hijri: string | null;
  entries: PrayerEntry[];
  asrHanafi: { display: string; utcMs: number } | null;
}

function cleanTime(raw: string): string {
  // Calendar endpoint appends the timezone, e.g. "05:03 (EDT)"
  return raw.split(" ")[0];
}

interface AladhanDay {
  timings: Record<string, string>;
  date: {
    gregorian: { date: string }; // DD-MM-YYYY
    hijri: { day: string; year: string; month: { en: string } };
  };
}

function toDailyPrayers(day: AladhanDay): DailyPrayers {
  const [dd, mm, yyyy] = day.date.gregorian.date.split("-");
  const timings = Object.fromEntries(
    PRAYER_NAMES.map((name) => [name, cleanTime(day.timings[name] ?? "")])
  ) as Record<PrayerName, string>;
  const hijri = day.date.hijri
    ? `${day.date.hijri.month.en} ${day.date.hijri.day}, ${day.date.hijri.year} AH`
    : null;
  return {
    date: `${yyyy}-${mm}-${dd}`,
    hijri,
    timings,
    sunrise: day.timings.Sunrise ? cleanTime(day.timings.Sunrise) : null,
  };
}

/** Full month of timings; cached for 12h (times only shift by ~a minute per day). */
export async function getMonthPrayers(
  year: number,
  month: number,
  school: number = SCHOOL
): Promise<DailyPrayers[]> {
  const url = `${BASE}/calendarByAddress/${year}/${month}?address=${encodeURIComponent(
    PRAYER_ADDRESS
  )}&method=${METHOD}&school=${school}`;
  const res = await fetch(url, { next: { revalidate: 43200 } });
  if (!res.ok) throw new Error(`AlAdhan calendar fetch failed: ${res.status}`);
  const json = (await res.json()) as { data: AladhanDay[] };
  return json.data.map(toDailyPrayers);
}

const HHMM = /^\d{1,2}:\d{2}$/;

function toPrayerDay(day: DailyPrayers): PrayerDay {
  const entry = (name: string, hhmm: string, kind: PrayerEntry["kind"]): PrayerEntry => ({
    name,
    display: to12Hour(hhmm),
    utcMs: prayerTimeToUtc(day.date, hhmm).getTime(),
    kind,
  });
  const entries = PRAYER_NAMES.filter((n) => HHMM.test(day.timings[n])).map((n) =>
    entry(n, day.timings[n], "prayer")
  );
  if (day.sunrise && HHMM.test(day.sunrise)) {
    entries.push(entry("Sunrise", day.sunrise, "sunrise"));
  }
  entries.sort((a, b) => a.utcMs - b.utcMs);
  return {
    date: day.date,
    hijri: day.hijri,
    entries,
    asrHanafi:
      day.asrHanafi && HHMM.test(day.asrHanafi)
        ? {
            display: to12Hour(day.asrHanafi),
            utcMs: prayerTimeToUtc(day.date, day.asrHanafi).getTime(),
          }
        : null,
  };
}

/** The given number of whole months of schedules, starting with the current one. */
export async function getPrayerMonths(count = 2): Promise<PrayerDay[]> {
  const todayKey = etDateKey(Date.now());
  const year = parseInt(todayKey.slice(0, 4), 10);
  const month = parseInt(todayKey.slice(5, 7), 10);
  const months = await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const m = ((month - 1 + i) % 12) + 1;
      const y = year + Math.floor((month - 1 + i) / 12);
      const [days, hanafi] = await Promise.all([
        getMonthPrayers(y, m).catch(() => []),
        getMonthPrayers(y, m, 1).catch(() => []),
      ]);
      const late = new Map(hanafi.map((d) => [d.date, d.timings.Asr]));
      return days.map((d) => ({ ...d, asrHanafi: late.get(d.date) ?? null }));
    })
  );
  return months.flat().map(toPrayerDay);
}

/**
 * Today plus the next `count - 1` days. Pages are cached, so the browser picks the right day itself.
 */
export async function getUpcomingPrayerDays(count = 10): Promise<PrayerDay[]> {
  const todayKey = etDateKey(Date.now());
  const days = await getPrayerMonths(2);
  return days.filter((d) => d.date >= todayKey).slice(0, count);
}

/** "17:11" -> "5:11 PM" */
export function to12Hour(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

/** UTC instant for a prayer's "HH:MM" Eastern wall-clock on a given day. */
export function prayerTimeToUtc(dateKey: string, hhmm: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [h, min] = hhmm.split(":").map(Number);
  return etNaiveToUtc(y, m, d, h, min);
}
