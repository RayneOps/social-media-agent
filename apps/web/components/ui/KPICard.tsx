import { ReactNode } from "react";
import { Icon } from "./Icon";

type Tone = "default" | "warning" | "primary" | "info" | "muted";

interface KPICardProps {
  label: string;
  value: ReactNode;
  unit?: string;
  icon?: string;
  tone?: Tone;
  footnote?: ReactNode;
}

const toneStyles: Record<Tone, { card: string; label: string; icon: string }> = {
  default: { card: "bg-surface-container-lowest border-outline-variant/40", label: "text-on-surface-variant", icon: "bg-surface-container-low text-on-surface-variant" },
  warning: { card: "bg-amber-50/70 border-amber-200", label: "text-amber-800", icon: "bg-amber-100 text-amber-700" },
  primary: { card: "bg-status-awaiting-bg border-status-awaiting-border", label: "text-primary-container", icon: "bg-secondary-fixed text-primary-container" },
  info: { card: "bg-surface-container-lowest border-outline-variant/40", label: "text-on-surface-variant", icon: "bg-status-published-bg text-status-published-text" },
  muted: { card: "bg-surface-container-lowest border-outline-variant/40", label: "text-on-surface-variant", icon: "bg-surface-container-low text-outline" },
};

/** Stitch metric tile: uppercase label, large tabular number, tinted icon square, optional footnote. */
export function KPICard({ label, value, unit, icon, tone = "default", footnote }: KPICardProps) {
  const t = toneStyles[tone];
  return (
    <div className={`rounded-xl border p-space-md shadow-level-1 flex flex-col justify-between min-h-[108px] ${t.card}`}>
      <div className="flex items-start justify-between gap-2">
        <span className={`text-label-sm uppercase tracking-wider font-semibold ${t.label}`}>{label}</span>
        {icon && (
          <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${t.icon}`}>
            <Icon name={icon} size={20} />
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-1.5 mt-1">
        <span className={`text-headline-lg tabular-nums ${tone === "muted" ? "text-outline" : "text-on-surface"}`}>{value}</span>
        {unit && <span className="text-body-sm text-on-surface-variant">{unit}</span>}
      </div>
      {footnote && <div className="mt-2 pt-2 border-t border-outline-variant/20 text-body-sm text-on-surface-variant">{footnote}</div>}
    </div>
  );
}
