"use client";

import { useState } from "react";
import { ChevronDown, Printer } from "lucide-react";
import { Segmented } from "@/components/shell/segmented";
import { usePrayers } from "@/hooks/use-prayers";
import type { PrayerDay } from "@/lib/prayer";
import { cn } from "@/lib/utils";

const fmt = (key: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(
    new Date(`${key}T12:00:00Z`)
  );

const COLUMNS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

/** "Rajab 18, 1448 AH" -> "Rajab 1448" */
const hijriMonth = (h: string | null) => h?.replace(/\s\d+,/, "").replace(" AH", "") ?? null;

export function MonthTable({ days: raw }: { days: PrayerDay[] }) {
  const { days, todayKey, moment } = usePrayers(raw);
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const current = todayKey && months.includes(todayKey.slice(0, 7)) ? todayKey.slice(0, 7) : months[0];
  const [picked, setPicked] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);
  const month = picked ?? current;
  const rows = days.filter((d) => d.date.startsWith(month ?? "-"));

  if (rows.length === 0) {
    return (
      <p className="text-[17px] text-muted-foreground">
        Prayer times couldn’t load. Try again in a few minutes.
      </p>
    );
  }

  const pastCount = todayKey ? rows.filter((d) => d.date < todayKey).length : 0;
  const hijri = [...new Set(rows.map((d) => hijriMonth(d.hijri)).filter(Boolean))];

  return (
    <section aria-label={fmt(rows[0].date, { month: "long", year: "numeric" })}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Month"
          options={months.map((m) => ({ value: m, label: fmt(`${m}-01`, { month: "long" }) }))}
          value={month}
          onChange={setPicked}
          className="no-print w-full sm:w-72"
        />
        <p className="text-[15px] text-muted-foreground">{hijri.join(" and ")}</p>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn btn-quiet btn-small no-print hidden md:inline-flex"
        >
          <Printer className="size-[18px]" aria-hidden />
          Print
        </button>
      </div>

      {pastCount > 0 && (
        <button
          type="button"
          aria-expanded={showPast}
          onClick={() => setShowPast((v) => !v)}
          className="press no-print mt-4 -ml-3 flex h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-primary hover:bg-accent"
        >
          <ChevronDown
            className={cn("size-[18px] transition-transform", showPast && "rotate-180")}
            aria-hidden
          />
          {showPast ? "Hide" : "Show"} {pastCount} earlier {pastCount === 1 ? "day" : "days"}
        </button>
      )}

      <table className="mt-2 w-full table-fixed border-collapse text-[15px] tabular-nums md:text-[17px]">
        <thead>
          <tr className="text-[13px] text-muted-foreground md:text-[15px]">
            <th scope="col" className="w-[11%] py-3 pl-2.5 text-left font-normal md:w-[18%] md:pl-3">
              Day
            </th>
            {COLUMNS.map((c) => (
              <th key={c} scope="col" className="py-3 text-right font-normal last:w-[17%] last:pr-2.5 md:last:w-auto md:last:pr-3">
                {c === "Maghrib" ? (
                  <>
                    <span className="sm:hidden">Magh.</span>
                    <span className="hidden sm:inline">Maghrib</span>
                  </>
                ) : (
                  c
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => {
            const isToday = d.date === todayKey;
            const past = todayKey !== null && d.date < todayKey;
            const friday = fmt(d.date, { weekday: "short" }) === "Fri";
            return (
              <tr
                key={d.date}
                aria-current={isToday ? "date" : undefined}
                className={cn(
                  "h-12 border-t",
                  past && "text-muted-foreground",
                  past && !showPast && "hidden print:table-row",
                  isToday &&
                    "border-transparent text-primary-foreground [&+tr]:border-transparent [&>*]:bg-primary"
                )}
              >
                <th
                  scope="row"
                  className={cn(
                    "pl-2.5 text-left font-medium whitespace-nowrap md:pl-3",
                    isToday && "rounded-l-2xl"
                  )}
                >
                  {Number(d.date.slice(8))}
                  <span
                    className={cn(
                      "ml-1.5 hidden font-normal sm:inline",
                      !isToday && "text-muted-foreground",
                      friday && !isToday && !past && "font-medium text-foreground"
                    )}
                  >
                    {fmt(d.date, { weekday: "short" })}
                  </span>
                </th>
                {COLUMNS.map((name) => {
                  const e = d.entries.find((x) => x.name === name);
                  const isNext = isToday && !moment?.tomorrow && moment?.next.name === name;
                  return (
                    <td
                      key={name}
                      className={cn(
                        "text-right whitespace-nowrap last:pr-2.5 md:last:pr-3",
                        isToday && "font-medium last:rounded-r-2xl",
                        name === "Sunrise" && !isToday && "text-muted-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          isNext && "-mr-1.5 rounded-lg bg-sun px-1.5 py-1 text-duke"
                        )}
                      >
                        {e?.display.replace(/ [AP]M/, "") ?? "–"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
