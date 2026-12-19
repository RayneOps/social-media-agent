import { ReactNode } from "react";
import { Icon } from "./Icon";

/** Truthful "this isn't available yet" state for Stitch controls the backend does not support. */
export function UnavailableNotice({ title = "Not available yet", children, icon = "info", className = "" }: { title?: string; children?: ReactNode; icon?: string; className?: string }) {
  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg bg-surface-container-low border border-outline-variant/30 ${className}`} role="note">
      <Icon name={icon} size={18} className="text-on-surface-variant mt-0.5" />
      <div className="min-w-0">
        <p className="text-label-md font-semibold text-on-surface">{title}</p>
        {children && <div className="text-body-sm text-on-surface-variant mt-0.5">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon = "inbox", title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6">
      <div className="w-12 h-12 rounded-xl bg-surface-container-low text-primary-container flex items-center justify-center mb-3">
        <Icon name={icon} size={24} />
      </div>
      <p className="text-title-sm font-semibold text-on-surface">{title}</p>
      {children && <div className="text-body-sm text-on-surface-variant mt-1 max-w-sm">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start justify-between gap-3 p-3 mb-space-md rounded-lg bg-error-container/50 text-on-error-container text-body-md">
      <span className="flex items-start gap-2">
        <Icon name="error" size={18} className="mt-0.5" />
        {message}
      </span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-on-error-container/70 hover:text-on-error-container" aria-label="Dismiss error">
          <Icon name="close" size={18} />
        </button>
      )}
    </div>
  );
}

/** Small label tag used for sections that show sample or derived data. */
export function DataTag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "sample" | "live" }) {
  const cls =
    tone === "sample"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : tone === "live"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-surface-container-low text-on-surface-variant border-outline-variant/40";
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-label-sm font-medium ${cls}`}>{children}</span>;
}
