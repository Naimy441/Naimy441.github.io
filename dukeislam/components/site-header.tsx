"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BrandLink } from "./brand";
import { NextPrayerChip } from "./next-prayer-chip";
import { isNavActive, navLinks } from "./nav-links";
import type { PrayerEntry } from "@/lib/prayer-entries";

export function SiteHeader({ prayers }: { prayers: PrayerEntry[] | null }) {
  const pathname = usePathname();

  return (
    <header className="pointer-events-none sticky top-0 z-40 w-full pt-[max(10px,env(safe-area-inset-top))]">
      {/* Fades content out under the floating pills so text never collides with them. */}
      <div className="absolute inset-0 bg-background" />
      <div className="absolute inset-x-0 top-full h-4 bg-gradient-to-b from-background to-transparent" />
      <div className="relative mx-auto flex h-[calc(var(--header-h)-10px)] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <BrandLink className="glass pointer-events-auto h-11 pl-1 pr-4" />

        <nav aria-label="Main" className="glass pointer-events-auto hidden h-11 items-center gap-0.5 rounded-full p-1 md:flex">
          {navLinks.map((link) => {
            const active = isNavActive(link.href, pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center rounded-full px-4 text-[14px] font-medium transition-colors duration-200",
                  active ? "bg-ink text-ground" : "text-quiet hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Home already leads with prayer times, so the chip would only repeat them. */}
        {prayers && pathname !== "/" ? (
          <NextPrayerChip prayers={prayers} className="pointer-events-auto" />
        ) : (
          <span className="hidden w-[140px] md:block" />
        )}
      </div>
    </header>
  );
}
