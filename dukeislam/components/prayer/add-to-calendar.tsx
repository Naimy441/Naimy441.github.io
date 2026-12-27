"use client";

import { useState } from "react";
import { CalendarPlus, Check, Link2 } from "lucide-react";
import { Sheet } from "@/components/shell/sheet";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

export function AddToCalendar({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("btn btn-main", className)}
      >
        <CalendarPlus className="size-[18px]" aria-hidden />
        Add to calendar
      </button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Prayer times in your calendar"
        subtitle="Subscribe once. Every day from Fajr to Isha shows up and stays right."
      >
        <CalendarActions />
      </Sheet>
    </>
  );
}

function CalendarActions() {
  const mounted = useMounted();
  const [copied, setCopied] = useState(false);

  const host = mounted ? window.location.host : "dukeislam.org";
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
    <div className="space-y-6 pt-2">
      <div>
        <p className="mb-2.5 text-[15px] font-medium">Apple Calendar or Outlook</p>
        <a href={`webcal://${host}/prayers.ics`} className="btn btn-main w-full">
          <CalendarPlus className="size-[18px]" aria-hidden />
          Open in your calendar app
        </a>
      </div>
      <div>
        <p className="mb-2.5 text-[15px] font-medium">Google Calendar</p>
        <button type="button" onClick={copy} className="btn btn-quiet w-full">
          {copied ? (
            <Check className="size-[18px] text-open" aria-hidden />
          ) : (
            <Link2 className="size-[18px]" aria-hidden />
          )}
          {copied ? "Link copied" : "Copy calendar link"}
        </button>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          On a computer, open Google Calendar, then Other calendars, From URL, and paste the link.
        </p>
      </div>
    </div>
  );
}
