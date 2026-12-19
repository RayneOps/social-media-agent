import { CSSProperties } from "react";

interface IconProps {
  /** Material Symbols Outlined name, as used throughout the Stitch exports (e.g. "hub", "calendar_month"). */
  name: string;
  size?: number;
  filled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 20, filled = false, className = "", style }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined select-none leading-none ${className}`}
      style={{ fontSize: size, fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24`, ...style }}
    >
      {name}
    </span>
  );
}
