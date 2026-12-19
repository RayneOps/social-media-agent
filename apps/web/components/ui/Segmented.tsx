"use client";

interface SegmentedProps<T extends string> {
  options: { value: T; label: string; count?: number; disabled?: boolean; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  ariaLabel?: string;
}

/** Pill tab group used by the Stitch screens (filters, view toggles, platform previews). */
export function Segmented<T extends string>({ options, value, onChange, className = "", ariaLabel }: SegmentedProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container-low ${className}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`px-3 py-1 rounded-md text-label-md transition-all duration-fast disabled:opacity-50 disabled:cursor-not-allowed ${
              active ? "bg-surface-container-lowest text-primary-container shadow-sm font-semibold" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={`ml-1.5 px-1.5 rounded-full text-label-sm ${active ? "bg-status-awaiting-bg" : "bg-surface-container"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
