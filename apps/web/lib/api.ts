"use client";

// Baked in at build time. Default matches the local API port for this app (4200).
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type Session = { token: string; orgId: string; role: string };

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("token");
  const orgId = localStorage.getItem("org_id");
  if (!token || !orgId) return null;
  return { token, orgId, role: localStorage.getItem("role") || "" };
}

export function saveSession(data: { access_token: string; organization_id: string; role: string }) {
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("org_id", data.organization_id);
  localStorage.setItem("role", data.role);
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("org_id");
  localStorage.removeItem("role");
}

function errorMessage(detail: unknown, fallback: string): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join("; ");
  return fallback;
}

export async function api<T = unknown>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const { auth = true, headers, ...rest } = init;
  const h = new Headers(headers);
  if (rest.body && !h.has("Content-Type")) h.set("Content-Type", "application/json");
  if (auth) {
    const s = getSession();
    if (s) h.set("Authorization", `Bearer ${s.token}`);
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...rest, headers: h });
  } catch {
    throw new ApiError(0, `Cannot reach the API at ${API_URL}`);
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, errorMessage(data?.detail, `Request failed (${res.status})`));
  return data as T;
}

export type ContentItem = {
  id: string;
  platform: string;
  category: string;
  format: string;
  caption: string;
  status: string;
  approval_revision: number;
  ai_provider: string;
  ai_model: string | null;
  publish_mode: string | null;
  external_post_id: string | null;
  error_details: string | null;
  scheduled_time: string;
  approved_revision?: number | null;
  approved_at?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  media_url?: string | null;
};

export type Modes = {
  app_env: string;
  ai: { active_provider: string; model: string | null; fallback_to_mock: boolean; nvidia_key_configured?: boolean };
  social_publish_mode: string;
  email_mode: string;
  payments_mode: string;
};

export type Me = {
  user_id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  organizations: { organization_id: string; name: string; role: string }[];
};

export type Summary = {
  total_posts: number;
  published_posts: number;
  simulated_published_posts: number;
  pending_approval: number;
  approved_posts: number;
  failed_posts: number;
  publishing_success_rate: number | null;
  total_impressions: number | null;
  total_engagement: number | null;
  follower_growth: string | null;
  platform_metrics_source: string;
};

export type OnboardingStatus = {
  business_profile_complete: boolean;
  brand_guidelines_complete: boolean;
  business_profile: Record<string, string | null> | null;
  brand_guidelines: Record<string, string | null> | null;
};

/** The API stores naive UTC datetimes (no "Z"); parse them as UTC, not local time. */
export function parseApiDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const hasZone = /[zZ]|[+-]\d\d:?\d\d$/.test(value);
  const d = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}
