import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shown only in local previews, so sample data is never mistaken for today's. */
export function SampleNotice({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-[#fcf7e5] px-3 py-1.5 text-[13px] font-medium text-[#6b4e00] dark:bg-[#2a2410] dark:text-[#ffd960]",
        className
      )}
    >
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
