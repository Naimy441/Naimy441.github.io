"use client";

import { useEffect } from "react";
import { Popover } from "radix-ui";
import { Check, Moon, Sun, SunMoon, Sunset } from "lucide-react";
import { applyTheme, setThemeMode, useThemeMode, type ThemeMode } from "@/lib/theme";
import { buzz } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const options: { value: ThemeMode; label: string; note?: string; icon: typeof Sun }[] = [
  { value: "auto", label: "Match device", icon: SunMoon },
  { value: "sun", label: "Follow the sun", note: "Dark from Maghrib to sunrise", icon: Sunset },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export function AppearanceMenu() {
  const mode = useThemeMode();

  // Keep the theme and the sky right as the day moves on
  useEffect(() => {
    const update = () => applyTheme();
    update();
    const mql = matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener("change", update);
    const id = setInterval(update, 60_000);
    return () => {
      mql.removeEventListener("change", update);
      clearInterval(id);
    };
  }, []);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Appearance"
        className="press flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground"
      >
        <Sun className="size-[18px] dark:hidden" aria-hidden />
        <Moon className="hidden size-[18px] dark:block" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={12}
          className="z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-3xl bg-popover p-2 text-popover-foreground shadow-(--lift) ring-1 ring-border outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div role="radiogroup" aria-label="Appearance">
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={mode === o.value}
                onClick={() => {
                  setThemeMode(o.value);
                  buzz();
                }}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-[15px] font-medium transition-colors hover:bg-accent",
                  mode === o.value ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <o.icon className="size-[18px] shrink-0" aria-hidden />
                <span className="flex-1">
                  {o.label}
                  {o.note && (
                    <span className="block text-[13px] font-normal text-muted-foreground">
                      {o.note}
                    </span>
                  )}
                </span>
                {mode === o.value && <Check className="size-4 text-primary" aria-hidden />}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
