"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarPlus, Check, ChevronRight, Link2, Sunrise } from "lucide-react";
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
  /** The next Jumu'ah from the events feed, if one is posted */
  jummah?: { when: string; location: string; href: string } | null;
}

export function PrayerTimes({ dateLabel, hijri, prayers, jummah }: Props) {
  // Wall-clock dependent; null until hydration so server and client HTML match
  const now = useNowMinute();
  const nextIndex = nextPrayerIndex(prayers, now);
  const afterIsha = now !== null && nextIndex === -1;
  const fajr = prayers.find((p) => p.name === "Fajr") ?? prayers[0];
  const next = afterIsha ? fajr : nextIndex >= 0 ? prayers[nextIndex] : null;
  const ramadan = hijri?.toLowerCase().startsWith("rama") ?? false;
  const nameFor = (name: string) =>
    ramadan && name === "Maghrib" ? "Iftar" : ramadan && name === "Fajr" ? "Suhoor ends" : name;

  // Progress from the previous prayer (or sunrise) to the next one.
  let progress = 0;
  if (now !== null && nextIndex > 0) {
    const prev = prayers[nextIndex - 1];
    const span = prayers[nextIndex].utcMs - prev.utcMs;
    progress = Math.min(1, Math.max(0, (now - prev.utcMs) / span));
  } else if (afterIsha) {
    progress = 1;
  }

  const when =
    now === null || !next
      ? ""
      : afterIsha
        ? "tomorrow"
        : next.utcMs <= now
          ? "now"
          : countdown(next.utcMs, now);

  return (
    <section id="prayer" aria-labelledby="prayer-heading" className="panel scroll-mt-24 overflow-hidden">
      <div className="px-5 pb-4 pt-5 sm:px-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="prayer-heading" className="display text-[26px]">
            Prayer times
          </h2>
          <p className="text-right text-[13px] text-quiet">{dateLabel}</p>
        </div>
        {hijri && <p className="mt-0.5 text-[13px] text-quiet">{hijri}</p>}

        <div
          className={cn("mt-4 flex items-end justify-between gap-3 transition-opacity duration-500", now === null && "opacity-0")}
          aria-live="polite"
        >
          <p className="text-[15px] text-quiet">
            Next ·{" "}
            <span className="font-semibold text-heading">{next ? nameFor(next.name) : "Fajr"}</span>{" "}
            <span className="tabular-nums">{afterIsha ? "~" : ""}{next?.display}</span>
          </p>
          <p className="text-[14px] font-semibold text-royal tabular-nums dark:text-brand">{when}</p>
        </div>

        {/* The gradient line: how far we are from the last prayer to the next. */}
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div
            className="signature h-full origin-left rounded-full transition-transform duration-1000 ease-out-soft"
            style={{ transform: `scaleX(${Math.max(progress, now === null ? 0 : 0.02)})` }}
          />
        </div>
      </div>

      <ol className="grid grid-cols-3 gap-px border-t border-line bg-line">
        {prayers.map((p, i) => {
          const isNext = i === nextIndex;
          const isPast = now !== null && !isNext && p.utcMs < now && (nextIndex === -1 || i < nextIndex);
          const isSunrise = p.kind === "sunrise";
          return (
            <li
              key={p.name}
              aria-current={isNext ? "time" : undefined}
              className={cn("flex flex-col gap-0.5 px-4 py-3", isNext ? "bg-button text-button-ink" : "bg-surface")}
            >
              <span
                className={cn(
                  "flex items-center justify-between gap-1 text-[12px] font-semibold",
                  isNext ? "text-button-ink/80" : "text-quiet"
                )}
              >
                <span className="flex items-center gap-1 truncate">
                  {isSunrise && <Sunrise className="size-3.5 shrink-0" aria-hidden />}
                  {nameFor(p.name)}
                </span>
                {!isSunrise && (
                  <span lang="ar" dir="rtl" className="font-arabic text-[12px] leading-none" aria-hidden>
                    {ARABIC_NAMES[p.name]}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "text-[17px] font-semibold tracking-[-0.01em] tabular-nums",
                  (isPast || isSunrise) && !isNext && "font-normal text-quiet"
                )}
              >
                {p.display}
              </span>
            </li>
          );
        })}
      </ol>

      {jummah && (
        <Link
          href={jummah.href}
          className="tap-row flex items-center gap-3 border-t border-line px-5 py-3 sm:px-6"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold text-quiet">Next Jumu&apos;ah</span>
            <span className="block truncate text-[15px] font-semibold text-heading">{jummah.when}</span>
            {jummah.location && <span className="block truncate text-[13px] text-quiet">{jummah.location}</span>}
          </span>
          <ChevronRight className="size-4 shrink-0 text-royal dark:text-brand" aria-hidden />
        </Link>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-2 sm:px-6">
        <p className="text-[12px] text-quiet">ISNA · Shafi Asr</p>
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
      className="pill -mr-3 min-h-11 px-3 text-[14px] font-semibold text-royal dark:text-brand"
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
              <DialogTitle className="display text-[26px]">{title}</DialogTitle>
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
            <DrawerTitle className="display text-[26px]">{title}</DrawerTitle>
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
