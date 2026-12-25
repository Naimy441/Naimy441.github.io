"use client";

import { useState } from "react";
import { CalendarPlus, Check, Link2, Sunrise } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useMounted } from "@/hooks/use-mounted";
import { useNowMinute } from "@/hooks/use-now";
import {
  ARABIC_NAMES,
  countdown,
  nextPrayerIndex,
  type PrayerEntry,
} from "@/lib/prayer-entries";

interface Props {
  dateLabel: string;
  hijri: string | null;
  prayers: PrayerEntry[];
}

function splitTime(display: string): [string, string] {
  const [time, meridiem = ""] = display.split(" ");
  return [time, meridiem];
}

export function PrayerTimes({ dateLabel, hijri, prayers }: Props) {
  // Wall-clock dependent; null until hydration so server and client HTML match
  const now = useNowMinute();
  const nextIndex = nextPrayerIndex(prayers, now);
  const afterIsha = now !== null && nextIndex === -1;
  const fajr = prayers.find((p) => p.name === "Fajr") ?? prayers[0];
  const next = afterIsha ? fajr : nextIndex >= 0 ? prayers[nextIndex] : null;

  // Progress from the previous prayer (or sunrise) to the next one.
  let progress = 0;
  if (now !== null && nextIndex > 0) {
    const prev = prayers[nextIndex - 1];
    const span = prayers[nextIndex].utcMs - prev.utcMs;
    progress = Math.min(1, Math.max(0, (now - prev.utcMs) / span));
  } else if (afterIsha) {
    progress = 1;
  }

  const [time, meridiem] = next ? splitTime(next.display) : ["", ""];
  const label =
    now === null
      ? "Next prayer"
      : afterIsha
        ? "Next · tomorrow morning"
        : next && next.utcMs <= now
          ? "Time to pray"
          : next
            ? `Next · ${countdown(next.utcMs, now)}`
            : "";

  return (
    <section id="prayer" aria-labelledby="prayer-heading" className="panel relative overflow-hidden">
      <div className="p-5 sm:p-8 md:p-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="prayer-heading" className="text-[15px] font-medium">
            Prayer times
          </h2>
          <p className="text-[14px] text-quiet">
            {dateLabel}
            {hijri ? <span className="hidden sm:inline"> · {hijri}</span> : null}
          </p>
        </div>

        <div
          className={cn(
            "mt-6 transition-opacity duration-500 md:mt-10",
            now === null ? "opacity-0" : "opacity-100"
          )}
          aria-live="polite"
        >
          <p className="text-[15px] text-quiet tabular-nums">{label}</p>
          <div className="mt-1 flex flex-col md:flex-row md:items-end md:gap-6">
            <p className="display text-[60px] sm:text-[80px] md:text-[112px]">{next?.name ?? "Fajr"}</p>
            <p className="display text-[60px] text-quiet tabular-nums sm:text-[80px] md:text-[112px]">
              {afterIsha ? "~" : ""}
              {time || "0:00"}
              <span className="ml-1.5 align-baseline text-[22px] tracking-[-0.02em] sm:text-[28px] md:text-[36px]">
                {meridiem || "AM"}
              </span>
            </p>
          </div>
          {hijri ? <p className="mt-3 text-[14px] text-quiet sm:hidden">{hijri}</p> : null}
        </div>

        <div className="mt-6 h-[3px] overflow-hidden rounded-full bg-line md:mt-8" aria-hidden>
          <div
            className="signature h-full origin-left rounded-full transition-transform duration-1000 ease-out-soft"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </div>

      <ol className="grid grid-cols-3 gap-px border-t border-line bg-line sm:grid-cols-6">
        {prayers.map((p, i) => {
          const isNext = i === nextIndex;
          const isPast = now !== null && !isNext && p.utcMs < now && (nextIndex === -1 || i < nextIndex);
          const isSunrise = p.kind === "sunrise";
          return (
            <li
              key={p.name}
              aria-current={isNext ? "time" : undefined}
              className={cn(
                "relative flex flex-col gap-1 px-4 py-4 transition-colors sm:px-5 sm:py-5",
                isNext ? "bg-ink text-ground" : "bg-surface"
              )}
            >
              <span
                className={cn(
                  "flex items-center justify-between gap-1 text-[13px] font-medium",
                  isNext ? "text-ground/70" : "text-quiet"
                )}
              >
                <span className="flex items-center gap-1">
                  {isSunrise && <Sunrise className="size-3.5" aria-hidden />}
                  {p.name}
                </span>
                <span lang="ar" dir="rtl" className="font-arabic text-[13px] leading-none" aria-hidden>
                  {ARABIC_NAMES[p.name]}
                </span>
              </span>
              <span
                className={cn(
                  "text-[18px] font-medium tracking-[-0.02em] tabular-nums sm:text-[20px]",
                  (isPast || isSunrise) && !isNext && "text-quiet"
                )}
              >
                {p.display}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 sm:px-8 md:px-10">
        <p className="text-[13px] text-quiet">ISNA method · Shafi Asr</p>
        <AddToCalendar />
      </div>
    </section>
  );
}

function AddToCalendar() {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="pill -mr-2 min-h-11 px-3 text-[14px] text-brand"
    >
      <CalendarPlus className="size-4" />
      Add to calendar
    </button>
  );

  const title = "Add prayer times to your calendar";
  const description =
    "Subscribe once and each day's Fajr through Isha, plus sunrise, will show up in your calendar and stay updated.";

  if (isDesktop) {
    return (
      <>
        {trigger}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-md gap-5 rounded-[28px] p-7">
            <DialogHeader>
              <DialogTitle className="text-[22px] font-medium tracking-[-0.02em]">{title}</DialogTitle>
              <DialogDescription className="text-[15px]">{description}</DialogDescription>
            </DialogHeader>
            <CalendarActions />
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <>
      {trigger}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-[22px] font-medium tracking-[-0.02em]">{title}</DrawerTitle>
            <DrawerDescription className="text-[15px]">{description}</DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
            <CalendarActions />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

function CalendarActions() {
  const mounted = useMounted();
  const [copied, setCopied] = useState(false);

  const host = mounted ? window.location.host : "dukeislam.org";
  const webcalUrl = `webcal://${host}/prayers.ics`;
  const httpsUrl = `https://${host}/prayers.ics`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(httpsUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable; the subscribe link still works
    }
  };

  return (
    <div className="space-y-3">
      <a href={webcalUrl} className="pill pill-ink h-12 w-full text-[16px]">
        <CalendarPlus className="size-4" />
        Open in your calendar app
      </a>
      <button type="button" onClick={copy} className="pill pill-soft h-12 w-full text-[16px]">
        {copied ? <Check className="size-4 text-open" /> : <Link2 className="size-4" />}
        {copied ? "Link copied" : "Copy calendar link"}
      </button>
      <p className="pt-1 text-[13px] leading-relaxed text-quiet">
        On iPhone or Outlook, use the first button. For Google Calendar, copy the link, then go to
        Settings → Add calendar → From URL.
      </p>
    </div>
  );
}
