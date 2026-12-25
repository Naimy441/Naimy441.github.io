"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

/** List or map: two views of the same food. */
export function FoodViewSwitcher({ className }: { className?: string }) {
  const pathname = usePathname();
  const isMap = pathname === "/food/map";

  const item = (active: boolean) =>
    cn(
      "flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] md:h-10 md:gap-2 md:px-4 font-medium transition-colors duration-200",
      active ? "bg-button text-button-ink" : "text-quiet hover:text-ink"
    );

  return (
    <nav aria-label="Food view" className={cn("glass inline-flex items-center gap-0.5 rounded-full p-1", className)}>
      <Link href="/food" aria-current={!isMap ? "page" : undefined} className={item(!isMap)}>
        <List className="size-4" aria-hidden />
        List
      </Link>
      <Link href="/food/map" aria-current={isMap ? "page" : undefined} className={item(isMap)}>
        <MapPin className="size-4" aria-hidden />
        Map
      </Link>
    </nav>
  );
}
