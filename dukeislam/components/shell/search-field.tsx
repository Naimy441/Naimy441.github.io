"use client";

import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchField({
  value,
  onChange,
  label,
  className,
  onFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  className?: string;
  onFocus?: () => void;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        placeholder={label}
        aria-label={label}
        enterKeyHint="search"
        autoComplete="off"
        className="h-12 w-full rounded-full bg-secondary pr-11 pl-11 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="press absolute top-1 right-1 flex size-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <X className="size-[18px]" aria-hidden />
        </button>
      )}
    </div>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "press flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-medium",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-secondary text-secondary-foreground hover:bg-accent"
      )}
    >
      {children}
    </button>
  );
}
