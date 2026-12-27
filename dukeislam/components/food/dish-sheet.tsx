"use client";

import Link from "next/link";
import { useState } from "react";
import { Map, Share } from "lucide-react";
import { Sheet } from "@/components/shell/sheet";
import { toast } from "@/components/shell/toaster";
import { useNowMinute } from "@/hooks/use-now";
import { spotStatus } from "@/lib/hours";
import type { NutritionInfo } from "@/lib/types";
import { calories, protein, SaveButton, StatusText } from "./bits";
import { NutritionLabel } from "./nutrition-label";

export interface Dish {
  name: string;
  spot: {
    name: string;
    slug?: string;
    venueId?: string | null;
    openRanges: [number, number][] | null;
  };
  info: NutritionInfo | null;
}

export function DishSheet({
  dish,
  onClose,
  showMap = true,
}: {
  dish: Dish | null;
  onClose: () => void;
  showMap?: boolean;
}) {
  const now = useNowMinute();
  // Holds the last dish so the sheet doesn't empty out while it closes
  const [shown, setShown] = useState(dish);
  if (dish && dish !== shown) setShown(dish);
  const d = dish ?? shown;
  if (!d) return null;

  const cal = calories(d.info);
  const macros = [
    { label: "Protein", value: protein(d.info) },
    {
      label: "Carbs",
      value:
        d.info?.facts["Total Carbohydrate"]?.amount ??
        d.info?.facts["Total Carbohydrates"]?.amount ??
        null,
    },
    { label: "Fat", value: d.info?.facts["Total Fat"]?.amount ?? null },
  ];

  const share = async () => {
    const url = d.spot.slug
      ? `${location.origin}/food?spot=${d.spot.slug}&dish=${encodeURIComponent(d.name)}`
      : `${location.origin}/food`;
    const text = `${d.name} at ${d.spot.name}, halal today at Duke`;
    try {
      if (navigator.share) await navigator.share({ title: d.name, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast("Dish link copied");
      }
    } catch {
      // Share sheet dismissed
    }
  };

  return (
    <Sheet
      open={dish !== null}
      onOpenChange={(open) => !open && onClose()}
      title={d.name}
      subtitle={
        <>
          {d.spot.name}
          <span aria-hidden>, </span>
          <StatusText
            status={now === null ? null : spotStatus(d.spot.openRanges, now)}
          />
        </>
      }
      footer={
        <div className="flex items-center gap-2.5">
          <SaveButton
            restaurant={d.spot.name}
            dish={d.name}
            className="size-[50px] bg-secondary hover:bg-accent"
          />
          {showMap && d.spot.venueId && (
            <Link href={`/food/map?venue=${d.spot.venueId}`} className="btn btn-main flex-1">
              <Map className="size-[18px]" aria-hidden />
              Find it
            </Link>
          )}
          <button type="button" onClick={share} className="btn btn-quiet flex-1">
            <Share className="size-[18px]" aria-hidden />
            Share
          </button>
        </div>
      }
    >
      {d.info ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-6">
            <p>
              <span className="text-[72px] leading-[0.85] font-medium tracking-[-0.06em]">
                {cal ?? "–"}
              </span>
              <span className="ml-2 text-[17px] text-muted-foreground">calories</span>
            </p>
            <dl className="flex gap-6">
              {macros.map((m) => (
                <div key={m.label}>
                  <dd className="text-[22px] font-medium tracking-[-0.03em]">
                    {m.value === null ? "–" : `${m.value} g`}
                  </dd>
                  <dt className="text-[15px] text-muted-foreground">{m.label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <NutritionLabel info={d.info} />
        </>
      ) : (
        <p className="rounded-[20px] bg-muted px-5 py-6 text-[17px] leading-relaxed text-muted-foreground">
          Duke Dining hasn’t published nutrition facts for this one. It’s on today’s halal menu.
        </p>
      )}
    </Sheet>
  );
}
