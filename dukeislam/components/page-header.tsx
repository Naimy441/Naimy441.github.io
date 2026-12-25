import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="rise mb-5 pt-3 md:mb-10 md:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="space-y-2 md:space-y-3">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="display text-[40px] sm:text-[56px] md:text-[72px]">{title}</h1>
        </div>
        {actions && <div className="shrink-0 md:pb-2">{actions}</div>}
      </div>
      {description && <p className="mt-3 max-w-xl text-[16px] text-quiet md:mt-4 md:text-[19px]">{description}</p>}
    </div>
  );
}
