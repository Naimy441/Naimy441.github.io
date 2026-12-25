"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isNavActive, navLinks } from "./nav-links";

/** Thumb-reach tab bar for phones. A floating pill, clear of the home indicator. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="glass glass-strong pointer-events-auto mx-auto grid h-[62px] max-w-md grid-cols-4 rounded-full p-1.5">
        {navLinks.map((link) => {
          const active = isNavActive(link.href, pathname);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition-colors duration-200 active:scale-95",
                active ? "bg-button text-button-ink" : "text-quiet"
              )}
            >
              <Icon className="size-[19px]" strokeWidth={active ? 2.2 : 1.8} />
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
