"use client";

import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import type { EnrichedDiningVenue, NutritionInfo } from "@/lib/types";

interface Props {
  venues: EnrichedDiningVenue[];
  nutrition: Record<string, NutritionInfo>;
}

const DynamicMapContainer = dynamic(
  () => import("./map-container").then((mod) => mod.MapContainer),
  {
    ssr: false,
    loading: () => <MapLoadingSkeleton />,
  }
);

export function CampusDiningMap({ venues, nutrition }: Props) {
  return <DynamicMapContainer venues={venues} nutrition={nutrition} />;
}

function MapLoadingSkeleton() {
  return (
    <div className="relative flex h-[calc(100dvh-var(--header-h))] w-full items-center justify-center bg-[#EAE8E3]">
      <div className="glass flex flex-col items-center gap-3 rounded-[28px] px-7 py-6">
        <div className="relative flex items-center justify-center">
          <div className="size-12 animate-spin rounded-full border-[3px] border-line border-t-ink" />
          <MapPin className="absolute size-5 text-ink" />
        </div>
        <div className="text-center">
          <p className="text-[15px] font-medium">Loading the dining map</p>
          <p className="mt-0.5 text-[13px] text-quiet">Buildings, stalls and today&apos;s halal menus</p>
        </div>
      </div>
    </div>
  );
}
