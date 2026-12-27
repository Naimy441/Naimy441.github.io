import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NutritionInfo } from "@/lib/types";

// Nutrients that sit bold and flush-left on an FDA-style label
const MAJOR = new Set([
  "Total Fat",
  "Cholesterol",
  "Sodium",
  "Total Carbohydrate",
  "Total Carbohydrates",
  "Protein",
]);

export function NutritionLabel({ info }: { info: NutritionInfo }) {
  const has = ([, f]: [string, NutritionInfo["facts"][string]]) =>
    f.amount !== null || f.daily_value_percent !== null;
  const facts = Object.entries(info.facts).filter(has);
  const secondary = Object.entries(info.secondary).filter(has);

  const row = ([name, f]: [string, NutritionInfo["facts"][string]]) => (
    <tr key={name} className="border-t">
      <th
        scope="row"
        className={cn("py-2.5 text-left font-normal", MAJOR.has(name) ? "font-medium" : "pl-4")}
      >
        {name}
      </th>
      <td className="py-2.5 text-right text-muted-foreground">
        {f.amount !== null && `${f.amount} ${f.unit ?? ""}`}
      </td>
      <td className="w-16 py-2.5 text-right">
        {f.daily_value_percent !== null && `${f.daily_value_percent}%`}
      </td>
    </tr>
  );

  return (
    <div>
      <table className="w-full border-b text-[15px] tabular-nums">
        <caption className="pb-3 text-left">
          <span className="text-[19px] font-medium tracking-[-0.02em]">Nutrition facts</span>
          {info.servingSize && (
            <span className="block text-[15px] text-muted-foreground">
              Per serving, {info.servingSize.replace(/^(\D)/, (c) => c.toLowerCase())}
            </span>
          )}
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Nutrient</th>
            <th scope="col">Amount</th>
            <th scope="col">Daily value</th>
          </tr>
        </thead>
        <tbody>{facts.map(row)}</tbody>
        {secondary.length > 0 && <tbody>{secondary.map(row)}</tbody>}
      </table>
      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
        Percentages are of a 2,000 calorie daily diet.
      </p>

      {info.ingredients && (
        <details className="group mt-6 border-y">
          <summary className="flex min-h-14 list-none items-center justify-between text-[17px] font-medium [&::-webkit-details-marker]:hidden">
            Ingredients
            <ChevronDown
              className="size-5 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <p className="pb-5 text-[15px] leading-relaxed text-muted-foreground">
            {info.ingredients}
          </p>
        </details>
      )}
    </div>
  );
}
