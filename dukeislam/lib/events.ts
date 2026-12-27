import { etDateKey, etNaiveToUtc } from "./dates";
import { isJumuah } from "./series";
import { inTerm } from "./terms";
import type { MuslimEvent } from "./types";

// DukeGroups ICS feed for CML, MSA, Grad/Prof MSA, SJP, Black Muslim
// Coalition, and One for All (same feed the PDF calendar is built from).
const ICS_URL =
  "https://duke.campusgroups.com/ics?group_ids=28807%2C28808%2C28704%2C28600%2C72105%2C73950&school=duke";

const REVALIDATE_SECONDS = 1800;

function unfoldIcs(text: string): string {
  return text.replace(/\r?\n[ \t]/g, "");
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

function findField(field: string, block: string): { params: string; value: string } | null {
  const re = new RegExp(`^${field}((?:;[^:\\r\\n]*)*):(.*)$`, "m");
  const match = block.match(re);
  if (!match) return null;
  return { params: match[1] ?? "", value: match[2].trim() };
}

/** Parses ICS date-times: "20250903T220000Z" (UTC) or naive Eastern local time. */
function parseIcsDate(raw: string): Date | null {
  const m = raw.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = "0", mi = "0", s = "0", z] = m;
  if (z) return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  return etNaiveToUtc(+y, +mo, +d, +h, +mi, +s);
}

function cleanDescription(raw: string): string {
  let desc = raw.replace(/---[\s\S]*/, "");
  desc = unescapeIcsText(desc);
  desc = desc.replace(/\s*\.\s*\.\s*(\.\s*)?/g, "\n\n");
  desc = desc.replace(/\n{3,}/g, "\n\n");
  return desc.trim();
}

/** "McClendon Tower 5th Floor, Durham, NC 27708, United States" -> the part you need. */
function tidyLocation(raw: string): string {
  return raw.replace(/,\s*Durham,\s*NC(\s+\d{5})?(,\s*(United States|USA))?\s*$/i, "");
}

export function parseIcsEvents(icsText: string): MuslimEvent[] {
  const unfolded = unfoldIcs(icsText);
  const blocks = unfolded.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) ?? [];
  const events: MuslimEvent[] = [];

  for (const block of blocks) {
    const summary = findField("SUMMARY", block)?.value ?? "";
    const rawDescription = findField("DESCRIPTION", block)?.value ?? "";
    const rawLocation = unescapeIcsText(findField("LOCATION", block)?.value ?? "").trim();
    // DukeGroups hides some locations from the public feed
    const locationHidden = /^sign in to/i.test(rawLocation);
    const location = locationHidden ? "" : tidyLocation(rawLocation);
    const host = block.match(/^ORGANIZER;CN="?([^":\r\n]+)"?:/m)?.[1]?.trim() ?? null;
    const url = findField("URL", block)?.value ?? "";
    const uid = findField("UID", block)?.value ?? "";
    const startRaw = findField("DTSTART", block)?.value ?? "";
    const endRaw = findField("DTEND", block)?.value ?? "";

    const start = parseIcsDate(startRaw);
    const end = parseIcsDate(endRaw) ?? start;
    if (!start || !summary) continue;

    const rsvpMatch = rawDescription.match(/https?:\/\/duke\.campusgroups\.com\/rsvp\?id=\d+/);

    events.push({
      id: uid || `${startRaw}-${summary}`,
      title: unescapeIcsText(summary),
      description: cleanDescription(rawDescription),
      location,
      locationHidden,
      host,
      rsvpUrl: rsvpMatch?.[0] ?? (url || null),
      start: start.toISOString(),
      end: (end ?? start).toISOString(),
    });
  }

  events.sort((a, b) => a.start.localeCompare(b.start));
  return events;
}

/** The Friday prayer at the Center for Muslim Life, which isn't on DukeGroups. It stops for breaks. */
const CML_JUMUAH = { hour: 12, minute: 30, weeks: 10 };

export function cmlJumuah(now: number, posted: MuslimEvent[]): MuslimEvent[] {
  const [y, m, d] = etDateKey(now).split("-").map(Number);
  const toFriday = (5 - new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 7) % 7;
  return Array.from({ length: CML_JUMUAH.weeks }, (_, i) => {
    const start = etNaiveToUtc(y, m, d + toFriday + i * 7, CML_JUMUAH.hour, CML_JUMUAH.minute);
    return {
      id: `cml-jumuah-${etDateKey(start)}`,
      title: "Jumu'ah at the Center for Muslim Life",
      description: "",
      location: "Center for Muslim Life, Few Quad",
      locationHidden: false,
      host: "Center for Muslim Life",
      rsvpUrl: null,
      start: start.toISOString(),
      end: new Date(start.getTime() + 45 * 60_000).toISOString(),
      openEnded: true,
    };
    // If the group ever posts it, theirs wins
  }).filter((e) => inTerm(etDateKey(e.start)) && !posted.some((p) => p.start === e.start && isJumuah(p)));
}

export async function getEvents(): Promise<MuslimEvent[]> {
  try {
    const res = await fetch(ICS_URL, { next: { revalidate: REVALIDATE_SECONDS } });
    if (!res.ok) throw new Error(`ICS fetch failed: ${res.status}`);
    return parseIcsEvents(await res.text());
  } catch {
    return [];
  }
}

export interface EventsPayload {
  events: MuslimEvent[];
  upcoming: MuslimEvent[];
  /** Most recent first */
  past: MuslimEvent[];
  /** Server timestamp (ms) the split was computed at */
  asOf: number;
}

export async function getEventsPayload(): Promise<EventsPayload> {
  const posted = await getEvents();
  const asOf = Date.now();
  const events = [...posted, ...cmlJumuah(asOf, posted)].sort((a, b) =>
    a.start.localeCompare(b.start)
  );
  const upcoming = events.filter((e) => new Date(e.end).getTime() >= asOf);
  const past = events
    .filter((e) => new Date(e.end).getTime() < asOf)
    .sort((a, b) => b.start.localeCompare(a.start));
  return { events, upcoming, past, asOf };
}
