import { MapPin } from "lucide-react";
import { etDateParts, etTime } from "@/lib/dates";
import { cn, slugify } from "@/lib/utils";
import type { MuslimEvent } from "@/lib/types";

/** Calendar-leaf date: weekday, big day number, month. */
export function DateLeaf({ iso, className }: { iso: string; className?: string }) {
  const { weekday, month, day } = etDateParts(iso);
  return (
    <span
      className={cn(
        "flex w-14 shrink-0 flex-col items-center rounded-2xl bg-ground py-2 text-center leading-none",
        className
      )}
      aria-hidden
    >
      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-quiet">{weekday}</span>
      <span className="serif mt-0.5 text-[26px] font-medium leading-none text-heading tabular-nums">{day}</span>
      <span className="mt-1 text-[11px] text-quiet">{month}</span>
    </span>
  );
}

export function EventSummary({ event }: { event: MuslimEvent }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-semibold leading-snug text-heading">{event.title}</span>
      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-quiet">
        <span className="tabular-nums">
          {etTime(event.start)} – {etTime(event.end)}
        </span>
        {event.location && (
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{event.location}</span>
          </span>
        )}
      </span>
    </span>
  );
}

export function eventAnchor(id: string): string {
  return `event-${slugify(id)}`;
}
