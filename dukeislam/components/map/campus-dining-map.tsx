"use client";

import dynamic from "next/dynamic";
import type { EnrichedDiningVenue, MuslimEvent, NutritionInfo } from "@/lib/types";

interface Props {
  venues: EnrichedDiningVenue[];
  nutrition: Record<string, NutritionInfo>;
  jumuah: MuslimEvent[];
}

const MapContainer = dynamic(() => import("./map-container").then((mod) => mod.MapContainer), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="absolute inset-0 flex animate-pulse items-center justify-center bg-[#eef1f7] text-[17px] text-muted-foreground dark:bg-[#0c1222]"
    >
      Opening the campus map…
    </div>
  ),
});

export function CampusDiningMap(props: Props) {
  return <MapContainer {...props} />;
}
