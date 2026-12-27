"use client";

import { useMemo, useRef, useState } from "react";
import type { PrayerDay } from "@/lib/prayer";
import { sunAltitude } from "@/lib/sun";
import { cn } from "@/lib/utils";

const MIN = 60_000;
const EDGE = 80 * MIN;
/** The sun's highest point of the year at Duke */
const SUMMER_PEAK = 77.5;
/** Degrees below the horizon that fill the ground half */
const GROUND_DEPTH = 25;

const time = (ms: number) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));

/**
 * The sun's real altitude over Duke through one day, with each prayer sitting
 * where the sun is when it comes in. The horizon is the seam between the two
 * halves: `--up` above it, `--down` below.
 */
export function SunPath({
  day,
  now,
  nextName,
  describe,
}: {
  day: PrayerDay;
  /** null when showing another day */
  now: number | null;
  nextName: string | null;
  describe: (ms: number) => string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);

  const model = useMemo(() => {
    const first = day.entries[0].utcMs - EDGE;
    const last = day.entries[day.entries.length - 1].utcMs + EDGE;
    const points: { ms: number; alt: number }[] = [];
    for (let ms = first; ms <= last; ms += 6 * MIN) points.push({ ms, alt: sunAltitude(ms) });
    const peak = Math.max(...points.map((p) => p.alt));
    // Winter days ride lower than summer ones, without going flat
    const top = (peak + SUMMER_PEAK) / 2;
    const x = (ms: number) => ((ms - first) / (last - first)) * 100;
    /** 1 = top of the sky, 0 = horizon, -1 = bottom of the ground */
    const y = (alt: number) => (alt >= 0 ? alt / top : alt / GROUND_DEPTH);
    return { first, last, points, x, y };
  }, [day]);

  const at = (ms: number) => {
    const clamped = Math.min(Math.max(ms, model.first), model.last);
    // Rounded so the server and the browser write the same styles
    return {
      x: Number(model.x(clamped).toFixed(3)),
      y: Number(model.y(sunAltitude(clamped)).toFixed(4)),
    };
  };

  const line = (half: "up" | "down", from: number, to: number) => {
    const pts = model.points.filter((p) => p.ms > from && p.ms < to).map((p) => p.ms);
    const ms = [Math.max(from, model.first), ...pts, Math.min(to, model.last)];
    return ms
      .map((t, i) => {
        const p = at(t);
        const v = half === "up" ? 100 - p.y * 100 : -p.y * 100;
        return `${i ? "L" : "M"}${p.x.toFixed(2)} ${v.toFixed(2)}`;
      })
      .join("");
  };

  const sun = now === null ? null : at(now);
  const split = now === null ? model.first : Math.min(Math.max(now, model.first), model.last);

  const track = (clientX: number) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return;
    const f = Math.min(Math.max((clientX - box.left) / box.width, 0), 1);
    setCursor(model.first + f * (model.last - model.first));
  };

  const place = (p: { x: number; y: number }) => ({
    left: `${p.x}%`,
    top:
      p.y >= 0
        ? `calc(var(--up) * ${(1 - p.y).toFixed(4)})`
        : `calc(var(--up) + var(--down) * ${(-p.y).toFixed(4)})`,
  });

  const ghost = cursor === null ? null : at(cursor);

  return (
    <div
      ref={boxRef}
      className="relative h-[calc(var(--up)+var(--down))] overflow-x-clip touch-pan-y select-none"
      onPointerDown={(e) => track(e.clientX)}
      onPointerMove={(e) => track(e.clientX)}
      onPointerLeave={() => setCursor(null)}
      onPointerCancel={() => setCursor(null)}
      onPointerUp={(e) => e.pointerType !== "mouse" && setCursor(null)}
      aria-hidden
    >
      {(["up", "down"] as const).map((half) => (
        <div
          key={half}
          className={cn(
            "absolute inset-x-0 overflow-hidden",
            half === "up" ? "top-0 h-(--up) text-sky-ink" : "bottom-0 h-(--down) text-foreground",
          )}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            fill="none"
          >
            <path
              d={line(half, split, model.last)}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeOpacity={half === "up" ? 0.45 : 0.28}
              vectorEffect="non-scaling-stroke"
            />
            {now !== null && (
              <path
                d={line(half, model.first, split)}
                stroke="currentColor"
                strokeWidth={3}
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          {/* The sun sits in the sky half only, so it sets behind the horizon */}
          {half === "up" && sun && sun.y > -0.12 && (
            <span
              className="absolute size-11 -translate-1/2 rounded-full bg-sun transition-[left,top] duration-1000 ease-linear"
              style={{ left: `${sun.x}%`, top: `${(1 - sun.y) * 100}%` }}
            />
          )}
        </div>
      ))}

      {/* After dark, a plain marker keeps the place until the path runs out */}
      {sun && sun.y <= -0.12 && now === split && (
        <span
          className="absolute size-[18px] -translate-1/2 rounded-full border-[3px] border-foreground bg-background"
          style={place({ x: sun.x, y: Math.max(sun.y, -0.94) })}
        />
      )}

      {day.entries.map((e) => {
        const p = at(e.utcMs);
        const morning = e.utcMs < day.entries[Math.floor(day.entries.length / 2)].utcMs;
        const below = p.y < -0.15;
        const top = e.name === "Dhuhr";
        const isNext = e.name === nextName;
        const past = now !== null && e.utcMs <= now;
        return (
          <div key={e.name} className="absolute" style={place(p)}>
            <span
              className={cn(
                "absolute -translate-1/2 rounded-full",
                e.kind === "sunrise" ? "size-2" : "size-3",
                below ? "bg-foreground" : "bg-sky-ink",
                isNext && "size-4 bg-sun ring-3",
                isNext && (below ? "ring-foreground" : "ring-sky-ink"),
                past && sun && Math.abs(sun.x - p.x) < 1.6 && "opacity-0",
              )}
            />
            <span
              className={cn(
                "absolute hidden leading-tight whitespace-nowrap md:block",
                below ? "top-3.5" : top ? "bottom-7" : "bottom-3",
                top
                  ? "-translate-x-1/2 text-center"
                  : morning === below
                    ? "left-3"
                    : "right-3 text-right",
                below
                  ? isNext
                    ? "text-foreground"
                    : "text-muted-foreground"
                  : isNext
                    ? "text-sky-ink"
                    : "text-sky-quiet",
              )}
            >
              <span className={cn("block text-[15px]", isNext && "font-semibold")}>{e.name}</span>
              <span
                className={cn(
                  "block text-[17px] font-medium tracking-tight",
                  below ? "text-foreground" : "text-sky-ink",
                )}
              >
                {e.display}
              </span>
            </span>
          </div>
        );
      })}

      {ghost && cursor !== null && (
        <>
          <span
            className={cn(
              "absolute top-0 h-full w-px",
              ghost.y >= 0 ? "bg-sky-ink/40" : "bg-foreground/40",
            )}
            style={{ left: `${ghost.x}%` }}
          />
          <span
            className={cn(
              "pointer-events-none absolute top-0 z-10 rounded-2xl bg-foreground px-3.5 py-2 text-center whitespace-nowrap text-background shadow-lg",
              ghost.x < 14 ? "" : ghost.x > 86 ? "-translate-x-full" : "-translate-x-1/2",
            )}
            style={{ left: `${ghost.x}%` }}
          >
            <span className="block text-[15px] font-semibold tabular-nums">{time(cursor)}</span>
            <span className="block text-[13px] opacity-75">{describe(cursor)}</span>
          </span>
        </>
      )}
    </div>
  );
}
