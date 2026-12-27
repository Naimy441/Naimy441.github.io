"use client";

import Image from "next/image";
import { Heart, Store } from "lucide-react";
import { dishKey, toggleSaved, useSaved } from "@/lib/prefs";
import type { SpotStatus } from "@/lib/hours";
import type { NutritionInfo } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SpotIcon({
  src,
  className,
  size = 48,
}: {
  src: string | null | undefined;
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-[28%] bg-white text-duke/40 ring-1 ring-border",
        className
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image src={src} alt="" width={size} height={size} className="size-full object-cover" />
      ) : (
        <Store className="size-1/2" aria-hidden />
      )}
    </span>
  );
}

const tone: Record<SpotStatus["state"], string> = {
  open: "text-open",
  closing: "text-soon",
  later: "text-foreground",
  closed: "text-muted-foreground",
  unknown: "text-muted-foreground",
};

export function StatusText({
  status,
  className,
}: {
  /** null before the browser knows the time */
  status: SpotStatus | null;
  className?: string;
}) {
  return (
    <span className={cn("font-medium", status && tone[status.state], className)}>
      {status?.label ?? "\u00a0"}
    </span>
  );
}

export function SaveButton({
  restaurant,
  dish,
  className,
}: {
  restaurant: string;
  dish: string;
  className?: string;
}) {
  const saved = useSaved().includes(dishKey(restaurant, dish));
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${dish} from saved` : `Save ${dish}`}
      onClick={() => toggleSaved(restaurant, dish)}
      className={cn(
        "press flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-accent",
        saved ? "text-sun" : "text-muted-foreground/60 hover:text-foreground",
        className
      )}
    >
      <Heart className="size-5" fill={saved ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

export const protein = (info: NutritionInfo | null | undefined) =>
  info?.facts["Protein"]?.amount ?? null;

export const calories = (info: NutritionInfo | null | undefined) => {
  const n = Number(info?.calories);
  return info?.calories != null && Number.isFinite(n) ? n : null;
};
