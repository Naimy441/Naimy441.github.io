"use client";

import { useEffect, useRef } from "react";
import { LocateFixed } from "lucide-react";
import { turn, useQibla } from "@/hooks/use-qibla";
import { useMediaQuery } from "@/hooks/use-media-query";
import { buzz } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const POINTS = ["N", "E", "S", "W"];
const NAMES = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
];
const compassName = (deg: number) => NAMES[Math.round(deg / 45) % 8];

/** A compass that turns with your phone, with the Kaaba on its rim. */
export function Qibla() {
  const { start, busy, place, compass, heading, shaky } = useQibla();
  const isPhone = useMediaQuery("(pointer: coarse)");
  const live = place !== null && compass === "on";
  const off = place ? turn(heading, place.bearing) : 0;
  const facing = live && Math.abs(off) < 5;

  const wasFacing = useRef(false);
  useEffect(() => {
    if (facing && !wasFacing.current) buzz(25);
    wasFacing.current = facing;
  }, [facing]);

  const degrees = place ? Math.round(place.bearing) : 0;
  let title = "Find the qibla";
  let detail = "Uses your location and your phone’s compass.";
  if (place) {
    const from = place.exact ? "" : "From Duke’s campus. ";
    detail = `${from}Makkah is ${Math.round(place.miles).toLocaleString("en-US")} miles away.`;
    if (facing) title = "You’re facing the qibla";
    else if (live) title = `Turn ${off > 0 ? "right" : "left"} ${Math.round(Math.abs(off))}°`;
    else title = `${degrees}°, ${compassName(place.bearing)}`;
  }

  let hint = "";
  if (place && compass === "none")
    hint = isPhone
      ? "Your phone isn’t sharing its compass, so the dial shows north at the top."
      : "Open this on a phone and the dial turns as you do.";
  else if (live && shaky) hint = "Move your phone in a figure eight to steady the compass.";
  else if (live && !facing) hint = "Hold your phone flat, away from metal.";

  return (
    <section
      aria-labelledby="qibla-title"
      className={cn(
        "rounded-[28px] px-5 pt-7 pb-6 text-center transition-colors duration-500",
        facing ? "bg-sun text-[#1c1300]" : "bg-duke text-white dark:bg-[#0f1d47]",
      )}
    >
      <Dial
        heading={live ? heading : 0}
        bearing={place?.bearing ?? null}
        facing={facing}
        live={live}
      />
      <h2
        id="qibla-title"
        className="mt-6 text-[28px] leading-tight font-medium tracking-[-0.04em] tabular-nums"
      >
        {title}
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed opacity-80">{detail}</p>
      {hint && <p className="text-[15px] leading-relaxed opacity-80">{hint}</p>}
      {/* Spoken once on arrival, not on every degree */}
      <p role="status" className="sr-only">
        {facing ? "You’re facing the qibla" : ""}
      </p>
      {!place && (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="btn mt-5 w-full bg-white text-duke disabled:opacity-70"
        >
          <LocateFixed className="size-[18px]" aria-hidden />
          {busy ? "Finding you…" : "Use my location"}
        </button>
      )}
    </section>
  );
}

function Dial({
  heading,
  bearing,
  facing,
  live,
}: {
  heading: number;
  bearing: number | null;
  facing: boolean;
  live: boolean;
}) {
  return (
    <svg
      viewBox="-150 -150 300 300"
      className="mx-auto block w-full max-w-[272px]"
      fill="none"
      aria-hidden
    >
      {/* Where the top of the phone points */}
      <path
        d="M0-128 8-143a3 3 0 0 0-2.6-4.5H-5.4A3 3 0 0 0-8-143Z"
        fill="currentColor"
        opacity={live ? 1 : 0}
      />
      <g
        style={{
          transform: `rotate(${(-heading).toFixed(1)}deg)`,
          transition: "transform 0.12s linear",
        }}
        opacity={bearing === null ? 0.45 : 1}
      >
        {TICKS.map((deg) => (
          <line
            key={deg}
            y1={-120}
            y2={deg % 30 ? -112 : -106}
            transform={`rotate(${deg})`}
            stroke="currentColor"
            strokeWidth={deg % 30 ? 1.25 : 2}
            strokeLinecap="round"
            opacity={deg % 30 ? 0.45 : 0.9}
          />
        ))}
        {POINTS.map((p, i) => (
          <text
            key={p}
            y={-84}
            transform={`rotate(${i * 90})`}
            textAnchor="middle"
            fontSize="19"
            fontWeight="500"
            fill="currentColor"
            opacity={i === 0 ? 1 : 0.65}
          >
            {p}
          </text>
        ))}
        {bearing !== null && (
          <g transform={`rotate(${bearing.toFixed(1)})`}>
            <line
              y1={-16}
              y2={-92}
              stroke={facing ? "currentColor" : "var(--sun)"}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* The Kaaba, with its gold band */}
            <circle cy={-113} r="24" fill={facing ? "#1c1300" : "var(--sun)"} />
            <rect
              x="-10"
              y="-123"
              width="20"
              height="20"
              rx="3"
              fill={facing ? "#ffffff" : "#1c1300"}
            />
            <rect x="-10" y="-118" width="20" height="3.5" fill={facing ? "#1c1300" : "#ffd98a"} />
          </g>
        )}
      </g>
      <circle r="7" fill="currentColor" opacity={bearing === null ? 0.45 : 1} />
    </svg>
  );
}
