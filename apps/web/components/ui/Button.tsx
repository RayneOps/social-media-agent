"use client";

import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode, forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "error" | "ai" | "soft";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  /** Render as a Next.js link instead of a button. */
  href?: string;
}

const base =
  "inline-flex items-center justify-center font-medium transition-all duration-fast rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary: "bg-primary-container text-on-primary hover:bg-primary active:scale-[0.98] shadow-sm",
  secondary: "bg-surface-container-lowest border border-outline-variant/50 text-on-surface hover:bg-surface-container-low active:scale-[0.98]",
  ghost: "bg-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low",
  error: "bg-error-container/60 text-error hover:bg-error-container",
  ai: "bg-primary-container text-on-primary shadow-sm hover:bg-primary active:scale-[0.98]",
  soft: "bg-surface-container-low text-primary-container hover:bg-surface-container",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-label-md gap-1.5",
  md: "px-4 py-2 text-title-sm gap-2",
  lg: "px-6 py-3 text-title-md gap-2",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, icon, iconPosition = "left", fullWidth, className = "", children, disabled, href, type, ...props }, ref) => {
    const cls = buttonClasses(variant, size, `${fullWidth ? "w-full" : ""} ${className}`);
    const spinner = (
      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    );
    const content = (
      <>
        {loading ? spinner : icon && iconPosition === "left" ? <span className="flex-shrink-0 flex">{icon}</span> : null}
        {children}
        {icon && iconPosition === "right" && !loading && <span className="flex-shrink-0 flex">{icon}</span>}
      </>
    );
    if (href && !disabled) {
      return (
        <Link href={href} className={cls}>
          {content}
        </Link>
      );
    }
    return (
      <button ref={ref} type={type ?? "button"} className={cls} disabled={disabled || loading} {...props}>
        {content}
      </button>
    );
  }
);

Button.displayName = "Button";
