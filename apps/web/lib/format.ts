import { parseApiDate } from "./api";

export const PLATFORMS = ["linkedin", "facebook", "instagram", "x"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_META: Record<string, { label: string; short: string; color: string; bg: string; api: string }> = {
  linkedin: { label: "LinkedIn", short: "in", color: "#0a66c2", bg: "#e8f1fb", api: "LinkedIn Marketing API" },
  facebook: { label: "Facebook", short: "fb", color: "#1877f2", bg: "#e9f1fe", api: "Meta Graph API (Pages)" },
  instagram: { label: "Instagram", short: "ig", color: "#d62976", bg: "#fdeaf3", api: "Instagram Graph API" },
  x: { label: "X", short: "x", color: "#111111", bg: "#eeeeee", api: "X API v2" },
};

export const platformLabel = (p: string) => PLATFORM_META[p]?.label ?? p;

export const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  AWAITING_APPROVAL: "Awaiting Approval",
  APPROVED: "Approved",
  PUBLISHING: "Publishing",
  SIMULATED_PUBLISHED: "Simulated (not posted)",
  PUBLISHED: "Published",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export function fmtDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) {
  const d = parseApiDate(value);
  return d ? d.toLocaleDateString(undefined, opts) : "—";
}

export function fmtTime(value: string | null | undefined) {
  const d = parseApiDate(value);
  return d ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "—";
}

export function fmtDateTime(value: string | null | undefined) {
  const d = parseApiDate(value);
  return d ? `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` : "—";
}

export function startOfWeek(d: Date) {
  const s = new Date(d);
  const day = (s.getDay() + 6) % 7; // Monday = 0
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - day);
  return s;
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function hashtags(caption: string): string[] {
  // tsconfig targets ES5, so no unicode-property regex here.
  return Array.from(new Set(caption.match(/#[A-Za-z0-9_]+/g) ?? []));
}

export function initials(name: string | undefined | null) {
  if (!name) return "?";
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
