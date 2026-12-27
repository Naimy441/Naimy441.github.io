"use client";

import { useState } from "react";
import { ArrowUpRight, CalendarPlus, Lock, MapPin, Share } from "lucide-react";
import { Sheet } from "@/components/shell/sheet";
import { toast } from "@/components/shell/toaster";
import { downloadIcs, googleCalendarUrl } from "@/lib/calendar-links";
import { etDayHeading, etTime } from "@/lib/dates";
import { prayerPlaceFor } from "@/lib/places";
import type { MuslimEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", ...opts }).format(new Date(iso));

export function timeRange(e: MuslimEvent): string {
  const start = etTime(e.start);
  const end = etTime(e.end);
  if (e.openEnded || start === end) return start;
  // "6:00 to 7:30 PM" when both share a half of the day
  return start.slice(-2) === end.slice(-2)
    ? `${start.slice(0, -3)} to ${end}`
    : `${start} to ${end}`;
}

export function EventPlace({ event, className }: { event: MuslimEvent; className?: string }) {
  if (!event.location && !event.locationHidden) return null;
  const Icon = event.locationHidden ? Lock : MapPin;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">
        {event.locationHidden ? "Location on DukeGroups" : event.location}
      </span>
    </span>
  );
}

/** The big day number that leads each day in a list. */
export function DayMark({ iso, className }: { iso: string; className?: string }) {
  return (
    <span className={cn("block w-14 shrink-0", className)}>
      <span className="block text-[34px] leading-none font-medium tracking-[-0.05em]">
        {fmt(iso, { day: "numeric" })}
      </span>
      <span className="mt-1.5 block text-[15px] leading-tight text-muted-foreground">
        {fmt(iso, { weekday: "short" })}
      </span>
      <span className="block text-[15px] leading-tight text-muted-foreground">
        {fmt(iso, { month: "short" })}
      </span>
    </span>
  );
}

export function EventRow({
  event,
  onSelect,
  muted,
}: {
  event: MuslimEvent;
  onSelect: (e: MuslimEvent) => void;
  muted?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(event)}
      className={cn(
        "-mx-3 block w-[calc(100%+1.5rem)] rounded-[20px] px-3 py-3 text-left transition-colors hover:bg-accent/60 active:bg-accent",
        muted && "opacity-65"
      )}
    >
      <span className="block text-[19px] leading-snug font-medium tracking-[-0.02em]">
        {event.title}
      </span>
      <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[15px] text-muted-foreground">
        <span className="tabular-nums">{timeRange(event)}</span>
        <EventPlace event={event} />
      </span>
    </button>
  );
}

export function EventSheet({
  event,
  onClose,
}: {
  event: MuslimEvent | null;
  onClose: () => void;
}) {
  // Holds the last event so the sheet doesn't empty out while it closes
  const [shown, setShown] = useState(event);
  const [openedAt] = useState(() => Date.now());
  if (event && event !== shown) setShown(event);
  const e = event ?? shown;
  if (!e) return null;
  const place = prayerPlaceFor(e.location);
  const over = Date.parse(e.end) < openedAt;

  const share = async () => {
    const url = `${location.origin}/events?event=${encodeURIComponent(e.id)}`;
    const text = `${e.title}, ${etDayHeading(e.start)} at ${etTime(e.start)}`;
    try {
      if (navigator.share) await navigator.share({ title: e.title, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast("Event link copied");
      }
    } catch {
      // Share sheet dismissed
    }
  };

  return (
    <Sheet
      open={event !== null}
      onOpenChange={(open) => !open && onClose()}
      title={e.title}
      subtitle={e.host}
      footer={
        <div className="flex gap-2.5">
          {e.rsvpUrl && !over && (
            <a
              href={e.rsvpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-main flex-1"
            >
              RSVP
              <ArrowUpRight className="size-[18px]" aria-hidden />
            </a>
          )}
          <button
            type="button"
            onClick={share}
            className={cn("btn btn-quiet", (!e.rsvpUrl || over) && "flex-1")}
          >
            <Share className="size-[18px]" aria-hidden />
            Share
          </button>
        </div>
      }
    >
      <dl className="divide-y border-y text-[17px]">
        <div className="py-3.5">
          <dt className="sr-only">When</dt>
          <dd>
            {etDayHeading(e.start)}
            <span className="block text-muted-foreground">{timeRange(e)}</span>
          </dd>
        </div>
        {(e.location || e.locationHidden) && (
          <div className="py-3.5">
            <dt className="sr-only">Where</dt>
            <dd>
              {e.locationHidden ? "Sign in to DukeGroups to see where" : e.location}
              {!e.locationHidden && (
                <a
                  href={
                    place?.links.walk ??
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.location}, Duke University, Durham NC`)}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 block w-fit text-[15px] font-medium text-primary hover:underline"
                >
                  {place ? "Walking directions" : "Find it in Google Maps"}
                </a>
              )}
            </dd>
          </div>
        )}
      </dl>

      {!over && (
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => downloadIcs(e)}
            className="btn btn-quiet btn-small px-3"
          >
            <CalendarPlus className="size-[18px]" aria-hidden />
            Calendar file
          </button>
          <a
            href={googleCalendarUrl(e)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-quiet btn-small px-3"
          >
            Google Calendar
          </a>
        </div>
      )}

      {e.description && (
        <p className="mt-6 text-[17px] leading-relaxed break-words whitespace-pre-line text-muted-foreground">
          {e.description}
        </p>
      )}
    </Sheet>
  );
}
