"use client";

import { Segmented } from "@/components/shell/segmented";
import { setAsrSchool, useAsrSchool } from "@/lib/prefs";
import type { AsrSchool } from "@/lib/prayer";

const options: { value: AsrSchool; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "hanafi", label: "Hanafi" },
];

export function AsrChoice() {
  const school = useAsrSchool();
  return (
    <section aria-labelledby="asr-title">
      <h2 id="asr-title" className="text-[22px] font-medium tracking-[-0.03em]">
        Asr time
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
        Standard is Shafi’i, Maliki and Hanbali. Your choice applies across the site. The calendar
        feed uses standard.
      </p>
      <Segmented
        label="Asr time"
        options={options}
        value={school}
        onChange={setAsrSchool}
        className="mt-4"
      />
    </section>
  );
}
