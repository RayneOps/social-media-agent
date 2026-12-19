"use client";

import { HTMLAttributes, forwardRef } from "react";
import { STATUS_LABEL } from "@/lib/format";

type Variant = "default" | "success" | "warning" | "error" | "info" | "primary" | "secondary" | "outline";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: Variant;
  size?: "sm" | "md";
  dot?: boolean;
  dotColor?: string;
}

const variantStyles: Record<Variant, string> = {
  default: "bg-surface-container-high text-on-surface-variant border-outline-variant/40",
  success: "bg-status-approved-bg text-status-approved-text border-status-approved-border",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  error: "bg-error-container/60 text-on-error-container border-error-container",
  info: "bg-status-published-bg text-status-published-text border-status-published-border",
  primary: "bg-status-awaiting-bg text-status-awaiting-text border-status-awaiting-border",
  secondary: "bg-secondary-fixed text-on-secondary-fixed border-secondary-fixed",
  outline: "bg-transparent text-on-surface-variant border-outline-variant/60",
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = "default", size = "sm", dot, dotColor, className = "", children, ...props }, ref) => (
    <span
      ref={ref}
      className={`inline-flex items-center font-medium rounded-full border whitespace-nowrap ${variantStyles[variant]} ${
        size === "sm" ? "px-2 py-0.5 text-label-sm gap-1" : "px-2.5 py-0.5 text-label-md gap-1.5"
      } ${className}`}
      {...props}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dotColor || "currentColor" }} />}
      {children}
    </span>
  )
);
Badge.displayName = "Badge";

const STATUS_VARIANT: Record<string, Variant> = {
  DRAFT: "default",
  AWAITING_APPROVAL: "warning",
  APPROVED: "primary",
  PUBLISHING: "info",
  SIMULATED_PUBLISHED: "info",
  PUBLISHED: "success",
  FAILED: "error",
  CANCELLED: "outline",
};

/** Badge for a content item's real API status. */
export function StatusBadge({ status, size = "sm" }: { status: string; size?: "sm" | "md" }) {
  return (
    <Badge variant={STATUS_VARIANT[status] ?? "default"} size={size} dot data-testid="status">
      {STATUS_LABEL[status] ?? status}
    </Badge>
  );
}
