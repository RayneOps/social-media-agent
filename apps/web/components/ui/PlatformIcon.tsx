import { PLATFORM_META } from "@/lib/format";

/** Small brand-coloured platform chip ("in", "fb", "ig", "x") as used across the Stitch screens. */
export function PlatformIcon({ platform, size = "sm", className = "" }: { platform: string; size?: "xs" | "sm" | "md" | "lg"; className?: string }) {
  const meta = PLATFORM_META[platform] ?? { short: platform.slice(0, 2), color: "#4a4455", bg: "#eff4ff", label: platform };
  const dims = { xs: "w-5 h-5 text-[9px]", sm: "w-6 h-6 text-[10px]", md: "w-8 h-8 text-[12px]", lg: "w-10 h-10 text-[14px]" }[size];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-bold shrink-0 ${dims} ${className}`}
      style={{ color: meta.color, backgroundColor: meta.bg }}
      title={meta.label}
      aria-label={meta.label}
    >
      {meta.short}
    </span>
  );
}
