// Pure helpers shared by server and client; keep server-only imports out.

export interface PrayerEntry {
  name: string;
  /** "5:03 AM" (Eastern) */
  display: string;
  /** UTC ms of the athan (or sunrise) */
  utcMs: number;
  /** Sunrise is informational and never highlighted as "next" */
  kind: "prayer" | "sunrise";
}

/** Arabic names, shown small beside the English ones. */
export const ARABIC_NAMES: Record<string, string> = {
  Fajr: "الفجر",
  Sunrise: "الشروق",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};

/**
 * Index of the prayer to highlight: the next athan, or the one that began in
 * the last five minutes. -1 once Isha has passed (or before hydration).
 */
export function nextPrayerIndex(prayers: PrayerEntry[], now: number | null): number {
  if (now === null) return -1;
  return prayers.findIndex((p) => p.kind === "prayer" && p.utcMs + 5 * 60_000 > now);
}

/** "in 1 h 12 min", "in 8 min", "now" */
export function countdown(targetMs: number, now: number): string {
  const mins = Math.round((targetMs - now) / 60_000);
  if (mins <= 0) return "now";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `in ${m} min`;
  return m === 0 ? `in ${h} h` : `in ${h} h ${m} min`;
}
