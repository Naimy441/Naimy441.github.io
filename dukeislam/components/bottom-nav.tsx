"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { buzz } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { isActiveLink, navLinks } from "./nav-links";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
    >
      {/* The name sits on the glass itself: on a parent it would cut the blur off from the page */}
      <div
        style={{ viewTransitionName: "tab-bar" }}
        className="glass glass-dense mx-auto grid h-16 max-w-md grid-cols-5 rounded-full p-1.5"
      >
        {navLinks.map((link) => {
          const active = isActiveLink(link.href, pathname);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              onClick={(e) => {
                buzz();
                // Tapping the tab you're on goes back to the top, like a native tab bar
                if (active) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={cn(
                "press relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-full bg-primary/10"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <Icon className="relative size-[21px]" strokeWidth={active ? 2.3 : 1.9} aria-hidden />
              <span className="relative">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
