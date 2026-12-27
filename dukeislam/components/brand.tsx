"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { inkTo, PEN, PEN_LENGTH, penAt } from "@/lib/pen";

/** How long the name stays out, and how long the D rests on its own */
const NAME_MS = 6_000;
const MARK_MS = 8_000;

const LETTERS = [..."DukeIslam.org"];
/** How far along the line a letter goes before it's all ink */
const MELT = 30;

const part = (t: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (t - from) / (to - from)));

/**
 * The header's logo. The name runs along one pen line like thread being pulled,
 * melting into the ink that writes a D. The pill turns navy as the
 * last letters go in, so the D is finished in its own colors. Later it all runs backwards.
 */
export function Brand() {
  const still = useReducedMotion();
  const [out, setOut] = useState(true);
  const [held, setHeld] = useState(false);
  const progress = useMotionValue(0);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const word = el.querySelector<HTMLElement>("[data-word]")!;
    const letters = [...word.children] as HTMLElement[];
    const ink = el.querySelectorAll<SVGPathElement>("[data-ink]");
    const badge = el.querySelector<HTMLElement>("[data-badge]")!;

    return progress.on("change", (t) => {
      // How far each letter sits from where the line starts to curl
      const ahead = letters.map((l) => l.offsetLeft + l.offsetWidth / 2 - PEN[0].x);
      // The ink starts with the first letter and hurries once the last has gone by
      const done = ahead[ahead.length - 1] + MELT + 22;
      const pulled = part(t, 0, 0.88) * done;
      const inked = inkTo(PEN_LENGTH * part(pulled, ahead[0] + 6, done) ** 2.3);

      letters.forEach((l, i) => {
        const s = pulled - ahead[i];
        const at = penAt(s);
        const x = s < 0 ? -pulled : at.x - PEN[0].x - ahead[i];
        const y = s < 0 ? 0 : at.y - PEN[0].y;
        // The line heads left, so the letters are upright at half a turn
        const turn = s < 0 ? 0 : ((at.angle + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const melted = part(s, -2, MELT);
        l.style.transform = `translate(${x}px, ${y}px) rotate(${turn}rad) scale(${1 - 0.8 * melted})`;
        l.style.opacity = String(1 - part(melted, 0.55, 1));
      });

      ink.forEach((path) => path.setAttribute("d", inked));
      // The badge spreads from where the letters go in, and is done before the pen lifts
      badge.style.clipPath = `circle(${part(pulled, done - 68, done - 24) * 48}px at 14px 18px)`;
      el.style.width = t === 0 ? "" : `${Math.max(32, word.offsetWidth - pulled)}px`;
    });
  }, [progress]);

  const named = out || still;
  useEffect(() => {
    const run = animate(progress, named ? 0 : 1, { duration: 2.2, ease: [0.5, 0, 0.3, 1] });
    return () => run.stop();
  }, [named, progress]);

  useEffect(() => {
    if (still || held) return;
    const t = setTimeout(() => setOut((o) => !o), out ? NAME_MS : MARK_MS);
    return () => clearTimeout(t);
  }, [out, held, still]);

  const hold = () => {
    setHeld(true);
    setOut(true);
  };

  return (
    <Link
      href="/"
      aria-label="DukeIslam, home"
      onPointerEnter={(e) => e.pointerType === "mouse" && hold()}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && hold()}
      onBlur={() => setHeld(false)}
      style={{ viewTransitionName: "header-brand" }}
      className="glass press flex h-12 items-center justify-self-start rounded-full px-2"
    >
      <span ref={box} className="relative block h-8" aria-hidden>
        <span
          data-word
          className="relative flex w-max px-2.5 text-[22px] md:max-lg:text-[19px] leading-8 font-semibold tracking-[-0.035em]"
        >
          {LETTERS.map((l, i) => (
            <span key={i} className="inline-block">
              {l}
            </span>
          ))}
        </span>
        <Ink className="top-0 left-0" />
        {/* The same ink in white on the badge, so the color changes along a clean edge */}
        <span
          data-badge
          className="absolute -top-2 -left-2 size-12 rounded-full bg-duke text-white dark:ring-1 dark:ring-white/20 dark:ring-inset"
          style={{ clipPath: "circle(0)" }}
        >
          <Ink className="top-2 left-2" />
        </span>
      </span>
    </Link>
  );
}

function Ink({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("absolute size-8 overflow-visible", className)}>
      <path data-ink fill="currentColor" />
    </svg>
  );
}
