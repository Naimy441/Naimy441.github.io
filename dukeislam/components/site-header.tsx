"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo-mark";
import { Brand } from "./brand";
import { AppearanceMenu } from "./shell/appearance";
import { openPalette } from "./shell/palette";
import { isActiveLink, navLinks } from "./nav-links";

/** Three pieces of glass that float over every page, the sky and the map included. */
export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-[max(12px,env(safe-area-inset-top))] md:pt-4">
      <div className="wrap flex items-center justify-between gap-3 *:pointer-events-auto md:grid md:grid-cols-[1fr_auto_1fr]">
        <Brand />

        <nav
          aria-label="Main"
          style={{ viewTransitionName: "header-nav" }}
          className="glass hidden h-12 items-center rounded-full p-1 md:flex"
        >
          {navLinks.map((link) => {
            const active = isActiveLink(link.href, pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-10 items-center rounded-full px-4 text-[15px] font-medium transition-colors lg:px-5",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="header-pill"
                    className="absolute inset-0 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          style={{ viewTransitionName: "header-tools" }}
          className="glass flex h-12 items-center rounded-full p-1 md:justify-self-end"
        >
          <button
            type="button"
            onClick={openPalette}
            aria-label="Search dishes, places and events"
            aria-keyshortcuts="Meta+K Control+K"
            className="press flex h-10 min-w-10 items-center justify-center gap-2 rounded-full text-muted-foreground hover:bg-accent hover:text-foreground lg:px-3.5"
          >
            <Search className="size-[18px]" aria-hidden />
            <span className="hidden text-[15px] font-medium lg:inline">Search</span>
          </button>
          <AppearanceMenu />
        </div>
      </div>
    </header>
  );
}

export function Wordmark() {
  return (
    <>
      <span className="flex size-8 items-center justify-center rounded-[12px] bg-duke text-white dark:ring-1 dark:ring-white/20">
        <LogoMark className="size-full" />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">
        Duke<span className="font-display text-primary italic">Islam</span>
      </span>
    </>
  );
}
