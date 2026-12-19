import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Small uppercase kicker above the title, e.g. "STUDIO WORKSPACE". */
  eyebrow?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, eyebrow, badge, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md mb-space-lg">
      <div className="flex flex-col gap-1 min-w-0">
        {eyebrow && <div className="flex items-center gap-2 text-label-sm uppercase tracking-wider text-primary-container font-semibold">{eyebrow}</div>}
        <div className="flex items-center gap-space-sm flex-wrap">
          <h1 className="text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="text-body-md text-on-surface-variant max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-space-sm flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

/** Card section header used across the Stitch panels. */
export function SectionHeader({ icon, title, subtitle, right }: { icon?: ReactNode; title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-space-md">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-title-md font-semibold text-on-surface tracking-tight">
          {icon}
          {title}
        </h2>
        {subtitle && <p className="text-body-sm text-on-surface-variant mt-0.5">{subtitle}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
