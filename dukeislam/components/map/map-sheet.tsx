"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export type SheetStop = "peek" | "half" | "full";

/** Room for the grab bar, search and filters above the tab bar */
const PEEK = 246;
const TOP_GAP = 84;

/** The phone's map sheet: three resting heights, dragged by its top. */
export function MapSheet({
  stop,
  onStop,
  head,
  children,
  resetKey,
}: {
  stop: SheetStop;
  onStop: (s: SheetStop) => void;
  head: ReactNode;
  children: ReactNode;
  /** Scrolls back to the top when this changes */
  resetKey: string;
}) {
  const [vh, setVh] = useState(() => window.innerHeight);
  const y = useMotionValue(vh);
  const controls = useDragControls();
  const scrollRef = useRef<HTMLDivElement>(null);

  const height = vh - TOP_GAP;
  const stops: Record<SheetStop, number> = {
    full: 0,
    half: Math.round(height * 0.36),
    peek: height - PEEK,
  };
  const target = stops[stop];

  useEffect(() => {
    // The keyboard shrinks the visual viewport, not this one
    const onResize = () => setVh(window.innerHeight);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const run = animate(y, target, { type: "spring", stiffness: 380, damping: 38 });
    return () => run.stop();
  }, [y, target]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [resetKey]);

  return (
    <motion.section
      aria-label="Places"
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: 0, bottom: stops.peek }}
      dragElastic={0.06}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        const landing = y.get() + info.velocity.y * 0.18;
        const nearest = (Object.keys(stops) as SheetStop[]).reduce((a, b) =>
          Math.abs(stops[b] - landing) < Math.abs(stops[a] - landing) ? b : a,
        );
        if (nearest === stop) animate(y, target, { type: "spring", stiffness: 380, damping: 38 });
        else onStop(nearest);
      }}
      style={{ y, height }}
      className="fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-[28px] bg-background shadow-[0_-8px_40px_-8px_rgb(5_10_26/28%)] ring-1 ring-border"
    >
      {/* Rides on the sheet, so it's always at the bottom of the map you can see */}
      <MapCredit className="right-4 bottom-full mb-1" />
      <div
        onPointerDown={(e) => {
          if (!(e.target as HTMLElement).closest("input")) controls.start(e);
        }}
        className="shrink-0 touch-none px-5 pb-3"
      >
        <button
          type="button"
          aria-label={stop === "full" ? "Show the map" : "Show the list"}
          onClick={() => onStop(stop === "full" ? "peek" : "full")}
          className="mx-auto flex h-7 w-24 items-center justify-center"
        >
          <span className="h-[5px] w-9 rounded-full bg-muted-foreground/35" />
        </button>
        {head}
      </div>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"
        style={{ paddingBottom: target + 110 }}
      >
        {children}
      </div>
    </motion.section>
  );
}

export function MapCredit({ className }: { className?: string }) {
  return (
    <a
      href="https://www.openstreetmap.org/copyright"
      target="_blank"
      rel="noopener noreferrer"
      className={cn("absolute z-10 text-[11px] text-foreground/60", className)}
    >
      © OpenStreetMap
    </a>
  );
}
