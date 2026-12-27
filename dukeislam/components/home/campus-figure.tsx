import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { campusVenuesData } from "@/lib/map-data";
import { buildingCard, PRAYER_PLACES, venueBuilding, type BuildingId } from "@/lib/places";

/** Names on the picture, and how far below the building's middle they sit; 0 puts them beside it */
const NAMES: [BuildingId, string, number][] = [
  ["bryan", "Bryan", 52],
  ["chapel", "Chapel", 42],
  ["brodhead", "Brodhead", 38],
  ["perkins", "Perkins", 42],
  ["few-gg", "Center for Muslim Life", 0],
  ["mcclendon", "McClendon", 44],
];

/**
 * West Campus on the brand's blue: a still drawn by scripts/build-campus-map.mjs,
 * with the halal buildings and the prayer spaces lit up on top.
 */
export function CampusFigure() {
  const prayer = PRAYER_PLACES.map((p) => p.building);
  const food = [
    ...new Set(campusVenuesData.filter((v) => v.isHalalCertified).map(venueBuilding)),
  ].filter((id) => buildingCard(id).d && !prayer.includes(id));

  return (
    <Link
      href="/food/map"
      className="press group relative block overflow-hidden rounded-[28px] bg-duke text-white dark:bg-[#0f1d47]"
    >
      <div className="relative" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/map/west-campus.svg" alt="" width={640} height={440} className="block w-full" />
        <svg viewBox="0 0 640 440" className="absolute inset-0 size-full">
          {food.map((id) => (
            <path key={id} d={buildingCard(id).d} fillRule="evenodd" fill="#f2a51e" />
          ))}
          {prayer.map((id) => (
            <path key={id} d={buildingCard(id).d} fillRule="evenodd" fill="#ffffff" />
          ))}
          {NAMES.map(([id, name, below]) => (
            <text
              key={id}
              x={buildingCard(id).card[0] + (below ? 0 : 22)}
              y={buildingCard(id).card[1] + (below || 6)}
              textAnchor={below ? "middle" : "start"}
              paintOrder="stroke"
              strokeWidth="5"
              strokeLinejoin="round"
              className="fill-white stroke-duke text-[21px] font-medium lg:text-[16px] dark:stroke-[#0f1d47]"
            >
              {name}
            </text>
          ))}
        </svg>
      </div>
      <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-5 md:px-6 md:pb-6">
        <div>
          <h2 className="text-[24px] leading-tight font-medium tracking-[-0.03em]">
            Open the campus map
          </h2>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 text-[15px] text-white/80">
            <li className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#f2a51e]" />
              Halal food
            </li>
            <li className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-white" />
              Places to pray
            </li>
          </ul>
        </div>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-duke">
          <ArrowUpRight
            className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden
          />
        </span>
      </div>
    </Link>
  );
}
