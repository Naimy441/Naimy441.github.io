"use client";

import { useState } from "react";
import {
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  X,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type { EnrichedDiningVenue, MenuItem, NutritionInfo } from "@/lib/types";
import { ItemDetail } from "@/components/food/item-detail";

interface Props {
  venue: EnrichedDiningVenue | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nutrition: Record<string, NutritionInfo>;
}

export function VenueMenuDrawer({ venue, open, onOpenChange, nutrition }: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  if (!venue) return null;

  const restaurant = venue.liveRestaurant;
  const categories = restaurant?.categories ?? [];
  const hasHalalMenu = categories.length > 0 && categories.some((c) => c.items.length > 0);

  const content = (
    <div className="flex flex-col gap-5 pb-8">
      {/* Venue Overview Header Info */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {venue.isHalalCertified && (
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-open-soft px-2.5 text-[12px] font-medium text-open">
              <ShieldCheck className="size-3.5" aria-hidden />
              Halal verified
            </span>
          )}

          {venue.isOpen !== null && (
            <Badge
              variant="outline"
              className={cn(
                "h-7 rounded-full border-0 px-2.5 text-[12px] font-medium",
                venue.isOpen
                  ? venue.isClosingSoon
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                    : "bg-open-soft text-open"
                  : "bg-muted text-quiet"
              )}
            >
              {venue.isOpen
                ? venue.isClosingSoon
                  ? "Closing soon"
                  : "Open now"
                : "Closed"}
            </Badge>
          )}

          <Badge variant="secondary" className="h-7 rounded-full px-2.5 text-[12px] font-normal">
            {venue.campus} Campus
          </Badge>
        </div>

        <div className="space-y-1.5 pt-1 text-[14px] text-quiet">
          <p className="flex items-start gap-1.5 text-ink">
            <MapPin className="mt-0.5 size-4 shrink-0 text-brand" />
            <span>
              <span className="font-medium">{venue.building}</span>
              {venue.floor && <span className="text-quiet"> · {venue.floor}</span>}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="size-4 shrink-0" />
            <span>{venue.hoursString}</span>
          </p>
        </div>
      </div>

      {/* Halal Guarantee Banner */}
      {venue.isHalalCertified ? (
        <div className="rounded-2xl bg-open-soft p-4 text-[14px]">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-open" />
            <div className="space-y-0.5">
              <p className="font-medium text-ink">
                Halal food
              </p>
              <p className="leading-relaxed text-quiet">
                {venue.halalNotes ||
                  "Verified halal protein options served daily. Always verify preparation station and sauces with dining staff."}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-muted p-4 text-[14px] text-quiet">
          <p className="leading-relaxed">
            {venue.halalNotes ||
              "Campus dining venue. Vegetarian and seafood options may be available; meats are not certified halal."}
          </p>
        </div>
      )}

      {/* Action Buttons: 2-Column Directions & DukeMaps */}
      <div className="grid grid-cols-2 gap-2">
        <a
          href={venue.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pill pill-soft h-12 text-[14px]"
        >
          <Navigation className="size-4 shrink-0 text-brand" />
          <span>Directions</span>
          <ExternalLink className="size-3.5 shrink-0 text-quiet" />
        </a>

        <a
          href={venue.dukeMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pill pill-soft h-12 text-[14px]"
        >
          <MapPin className="size-4 shrink-0 text-brand" />
          <span>DukeMaps</span>
          <ExternalLink className="size-3.5 shrink-0 text-quiet" />
        </a>
      </div>

      {/* Menu Section */}
      <div className="space-y-3 pt-1">
        <div className="flex items-end justify-between border-b border-line pb-2">
          <div className="flex items-center gap-1.5">
            <UtensilsCrossed className="size-4 text-quiet" />
            <h3 className="text-[19px] font-medium tracking-[-0.02em]">
              {venue.isHalalCertified ? "Today's halal dishes" : "Cuisine"}
            </h3>
          </div>
          {venue.isHalalCertified && (
            <span className="text-[13px] text-quiet tabular-nums">
              {venue.halalItemCount} {venue.halalItemCount === 1 ? "dish" : "dishes"}
            </span>
          )}
        </div>

        {hasHalalMenu ? (
          <div className="space-y-4">
            {categories.map((category) => (
              <div key={category.name} className="space-y-1.5">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-quiet">
                  {category.name}
                </p>
                <div className="divide-y divide-line border-y border-line">
                  {category.items.map((item, idx) => {
                    const info = item.nutritionKey ? nutrition[item.nutritionKey] : null;
                    return (
                      <button
                        key={`${item.name}-${idx}`}
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="tap-row group flex min-h-12 w-full items-center justify-between gap-3 py-2.5 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] leading-snug">
                            {item.name}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 text-[13px] text-quiet tabular-nums">
                          {info?.calories && (
                            <span>
                              {info.calories} cal
                            </span>
                          )}
                          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : venue.isHalalCertified ? (
          <div className="rounded-2xl border border-dashed border-line p-6 text-center">
            <Sparkles className="mx-auto mb-2 size-5 text-quiet" />
            <p className="text-[15px] font-medium">Halal options most days</p>
            <p className="mx-auto mt-1 max-w-sm text-[14px] text-quiet">
              {venue.halalNotes ||
                "This spot serves verified halal chicken and beef options during normal dining hours."}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line p-5 text-center text-[14px] text-quiet">
            <p className="mb-1 text-[15px] font-medium text-ink">{venue.cuisine}</p>
            <p>Visit in person or check the Duke Mobile Order app for full allergen info.</p>
          </div>
        )}
      </div>

      {/* Nutrition Modal for Selected Item */}
      <ItemDetail
        open={selectedItem !== null}
        onOpenChange={(v) => !v && setSelectedItem(null)}
        info={
          selectedItem?.nutritionKey
            ? nutrition[selectedItem.nutritionKey] ?? null
            : null
        }
        itemName={selectedItem?.name ?? ""}
        restaurant={venue.name}
      />
    </div>
  );

  if (isDesktop) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
        <SheetContent
          side="right"
          hideOverlay={true}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="z-50 flex h-[calc(100%-1.5rem)] max-h-screen w-full flex-col gap-0 overflow-hidden rounded-[28px] border-0 bg-surface p-0 shadow-[0_30px_80px_-20px_#00000059,0_0_0_1px_var(--line)] data-[side=right]:top-3! data-[side=right]:right-3! data-[side=right]:bottom-3! data-[side=right]:h-auto! sm:max-w-md"
        >
          <SheetHeader className="flex shrink-0 flex-row items-center gap-3.5 border-b border-line px-6 py-5 pr-14 text-left">
            {venue.iconUrl && (
              <img
                src={venue.iconUrl}
                alt=""
                className="size-12 shrink-0 rounded-2xl bg-white object-contain p-1 ring-1 ring-line"
              />
            )}
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-[22px] font-medium tracking-[-0.025em]">
                {venue.name}
              </SheetTitle>
              <SheetDescription className="truncate text-[14px]">
                {venue.cuisine}
              </SheetDescription>
            </div>
          </SheetHeader>
          <div className="flex-1 min-h-0 overflow-y-auto px-6 pt-5 [overscroll-behavior:contain]">
            {content}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className="z-50 flex max-h-[88dvh] flex-col gap-0 bg-surface"
      >
        <DrawerHeader className="flex shrink-0 flex-row items-center justify-between gap-3 border-b border-line px-5 pb-4 text-left">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {venue.iconUrl && (
              <img
                src={venue.iconUrl}
                alt=""
                className="size-11 shrink-0 rounded-2xl bg-white object-contain p-0.5 ring-1 ring-line"
              />
            )}
            <div className="min-w-0 flex-1">
              <DrawerTitle className="truncate text-[21px] font-medium tracking-[-0.025em]">{venue.name}</DrawerTitle>
              <DrawerDescription className="truncate text-[14px]">{venue.cuisine}</DrawerDescription>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-quiet hover:text-ink active:scale-95"
            aria-label="Close drawer"
          >
            <X className="size-5" />
          </button>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-[env(safe-area-inset-bottom)] [overscroll-behavior:contain]">
          {content}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
