"use client";

import { useEffect, useState } from "react";
import { DashboardLayout, PageHeader, SectionHeader, useWorkspace } from "@/components/layout";
import { Badge, Button, DataTag, Icon, UnavailableNotice } from "@/components/ui";
import { OnboardingStatus, api, parseApiDate } from "@/lib/api";
import { initials } from "@/lib/format";

type Tab = "general" | "team" | "permissions" | "ai" | "security";
type Subscription = { plan_name: string; status: string; monthly_price: number; current_period_end: string };

const ROLES = ["OWNER", "ADMIN", "EDITOR", "VIEWER"] as const;
// Mirrors the role checks enforced by the API (security.py: WRITER_ROLES, APPROVER_ROLES, BILLING_ROLES).
const PERMISSIONS: { cap: string; roles: string[] | null }[] = [
  { cap: "View content, calendar & analytics", roles: ["OWNER", "ADMIN", "EDITOR", "VIEWER"] },
  { cap: "Generate & edit AI drafts", roles: ["OWNER", "ADMIN", "EDITOR"] },
  { cap: "Edit brand profile & knowledge", roles: ["OWNER", "ADMIN", "EDITOR"] },
  { cap: "Approve, reject & publish posts", roles: ["OWNER", "ADMIN"] },
  { cap: "Manage billing & checkout", roles: ["OWNER"] },
  { cap: "Connect social accounts (OAuth)", roles: null },
  { cap: "Invite & manage team members", roles: null },
];
const ROLE_DESC: Record<string, string> = {
  OWNER: "Full workspace authority, including billing.",
  ADMIN: "Approves and publishes content; no billing.",
  EDITOR: "Drafts, refines and edits content; cannot approve.",
  VIEWER: "Read-only access to calendars, drafts and analytics.",
};

function Settings() {
  const { session, me, modes, orgName, role, logout, handleError } = useWorkspace();
  const [tab, setTab] = useState<Tab>("team");
  const [profile, setProfile] = useState<OnboardingStatus | null>(null);
  const [sub, setSub] = useState<Subscription | null>(null);

  useEffect(() => {
    api<OnboardingStatus>(`/onboarding/status/${session.orgId}`).then(setProfile).catch((e) => handleError(e));
    api<Subscription>(`/payments/subscription/${session.orgId}`).then(setSub).catch(() => undefined);
  }, [session.orgId, handleError]);

  const bp = profile?.business_profile;
  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "general", label: "General", icon: "tune" },
    { id: "team", label: "Team Members", icon: "group" },
    { id: "permissions", label: "Permissions", icon: "lock_person" },
    { id: "ai", label: "AI Preferences", icon: "smart_toy" },
    { id: "security", label: "Security", icon: "shield" },
  ];

  return (
    <>
      <PageHeader
        eyebrow={<>Configuration & governance <span className="text-outline normal-case tracking-normal font-normal font-mono">· {session.orgId.slice(0, 8)}</span></>}
        title="Workspace Settings"
        subtitle="Manage your business profile, access tiers, and publishing pipeline."
        actions={
          <div className="flex gap-2">
            <div className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/40">
              <p className="text-label-sm uppercase text-on-surface-variant">Plan</p>
              <p className="text-title-sm text-on-surface">{sub ? `${sub.plan_name} · ${sub.status}` : "…"}</p>
            </div>
            <div className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/40">
              <p className="text-label-sm uppercase text-on-surface-variant">Your role</p>
              <p className="text-title-sm text-on-surface">{role}</p>
            </div>
          </div>
        }
      />

      <section className="flex flex-wrap items-center justify-between gap-3 p-space-lg rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 mb-space-md">
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-xl bg-primary-container text-on-primary flex items-center justify-center"><Icon name="storefront" size={28} /></span>
          <div>
            <p className="text-headline-sm text-on-surface">{bp?.business_name || orgName}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-on-surface-variant mt-1">
              {bp?.industry && <span className="flex items-center gap-1"><Icon name="work" size={16} />{bp.industry}</span>}
              {bp?.country && <span className="flex items-center gap-1"><Icon name="location_on" size={16} />{bp.country}</span>}
              {bp?.time_zone && <span className="flex items-center gap-1"><Icon name="schedule" size={16} />{bp.time_zone}</span>}
              {me && <span className="flex items-center gap-1"><Icon name="mail" size={16} />{me.email}</span>}
            </div>
          </div>
        </div>
        <Button variant="secondary" href="/onboarding" icon={<Icon name="edit" size={18} />}>Edit Workspace</Button>
      </section>

      <div role="tablist" aria-label="Settings sections" className="flex flex-wrap gap-1 p-1 rounded-xl bg-surface-container-lowest border border-outline-variant/40 mb-space-lg">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-label-md ${tab === t.id ? "bg-primary-container text-on-primary" : "text-on-surface-variant hover:bg-surface-container-low"}`}>
            <Icon name={t.icon} size={18} />{t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
        <div className="xl:col-span-8 flex flex-col gap-space-lg">
          {tab === "general" && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader title="General" subtitle="Workspace identity, from the Brand AI profile." />
              <dl className="grid sm:grid-cols-2 gap-3">
                {[
                  ["Workspace name", orgName],
                  ["Business name", bp?.business_name],
                  ["Industry", bp?.industry],
                  ["Website", bp?.website],
                  ["Country", bp?.country],
                  ["Time zone", bp?.time_zone],
                ].map(([k, v]) => (
                  <div key={k as string} className="p-3 rounded-lg bg-surface-container-low">
                    <dt className="text-label-sm uppercase tracking-wider text-on-surface-variant">{k}</dt>
                    <dd className="text-title-sm text-on-surface">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-body-sm text-on-surface-variant mt-3">Renaming the workspace isn&apos;t supported by the API yet. Business details are edited in Brand AI.</p>
            </section>
          )}

          {tab === "team" && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader
                title="Team Members"
                subtitle="People with access to this workspace."
                right={<Button disabled title="Team invitations are not implemented yet" icon={<Icon name="person_add" size={18} />}>Invite Member</Button>}
              />
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead><tr className="table-header"><th className="px-3 py-2">Member</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th></tr></thead>
                  <tbody>
                    {me && (
                      <tr className="table-row">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center text-label-md font-semibold">{initials(me.full_name)}</span>
                            <span className="text-title-sm text-on-surface">{me.full_name} <Badge variant="secondary" className="ml-1">You</Badge></span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-body-sm text-on-surface-variant">{me.email}</td>
                        <td className="px-3 py-3"><Badge variant="primary">{role}</Badge></td>
                        <td className="px-3 py-3 text-body-sm"><span className="flex items-center gap-1.5 text-emerald-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Active</span></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <UnavailableNotice className="mt-3" title="Member list limited to you">The API doesn&apos;t expose other workspace members or invitations yet, so only your own membership is shown.</UnavailableNotice>
            </section>
          )}

          {(tab === "permissions" || tab === "team") && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader title="Workspace Role Permissions Matrix" subtitle="Capability boundaries enforced by the API on every request." right={<DataTag tone="live">Strict policy enforced</DataTag>} />
              <div className="grid sm:grid-cols-4 gap-2 mb-4">
                {ROLES.map((r) => (
                  <div key={r} className={`p-3 rounded-lg ${r === role ? "bg-status-awaiting-bg border border-status-awaiting-border" : "bg-surface-container-low"}`}>
                    <p className="flex items-center gap-1.5 text-title-sm text-on-surface"><span className="w-1.5 h-1.5 rounded-full bg-primary-container" />{r.charAt(0) + r.slice(1).toLowerCase()}</p>
                    <p className="text-body-sm text-on-surface-variant mt-1">{ROLE_DESC[r]}</p>
                  </div>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead><tr className="table-header"><th className="px-3 py-2">Functional capability</th>{ROLES.map((r) => <th key={r} className="px-3 py-2 text-center">{r.charAt(0) + r.slice(1).toLowerCase()}</th>)}</tr></thead>
                  <tbody>
                    {PERMISSIONS.map((p) => (
                      <tr key={p.cap} className="table-row">
                        <td className="px-3 py-2.5 text-body-sm text-on-surface">{p.cap}{!p.roles && <span className="ml-2 text-label-sm text-outline">(not implemented)</span>}</td>
                        {ROLES.map((r) => (
                          <td key={r} className="px-3 py-2.5 text-center">
                            {p.roles?.includes(r) ? <Icon name="check_circle" size={18} className="text-primary-container" /> : <span className="text-outline">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === "ai" && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader title="AI Preferences" subtitle="Provider routing is configured on the server." />
              <dl className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-surface-container-low"><dt className="text-label-sm text-on-surface-variant">Active provider</dt><dd className="text-title-sm text-on-surface">{modes?.ai.active_provider === "nvidia" ? "NVIDIA (live)" : "Mock (no AI call)"}</dd></div>
                <div className="p-3 rounded-lg bg-surface-container-low"><dt className="text-label-sm text-on-surface-variant">Model</dt><dd className="text-title-sm text-on-surface font-mono break-all">{modes?.ai.model ?? "—"}</dd></div>
                <div className="p-3 rounded-lg bg-surface-container-low"><dt className="text-label-sm text-on-surface-variant">Fallback to mock</dt><dd className="text-title-sm text-on-surface">{modes?.ai.fallback_to_mock ? "Yes" : "Never: failures are reported"}</dd></div>
                <div className="p-3 rounded-lg bg-surface-container-low"><dt className="text-label-sm text-on-surface-variant">Default brand tone</dt><dd className="text-title-sm text-on-surface">{profile?.brand_guidelines?.voice_tone ?? "Not set"}</dd></div>
              </dl>
              <p className="text-body-sm text-on-surface-variant mt-3">Grok/xAI and OpenRouter are disabled in this build. Change providers via server environment variables (see docs/ENV_SETUP.md).</p>
            </section>
          )}

          {tab === "security" && (
            <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader title="Security & Access Controls" />
              <ul className="flex flex-col gap-2">
                <li className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="text-title-sm text-on-surface">Password hashing</span><span className="text-body-sm text-on-surface-variant">Argon2id</span>
                </li>
                <li className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="text-title-sm text-on-surface">Email verification</span><span className="text-body-sm text-on-surface-variant">{me?.email_verified ? "Verified" : "Not implemented yet"}</span>
                </li>
                <li className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="text-title-sm text-on-surface">Two-factor authentication</span><span className="text-body-sm text-on-surface-variant">Not available yet</span>
                </li>
                <li className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="text-title-sm text-on-surface">This session</span>
                  <Button size="sm" variant="secondary" onClick={logout}>Sign out (revokes session)</Button>
                </li>
              </ul>
            </section>
          )}

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader icon={<Icon name="history" size={20} className="text-primary-container" />} title="Recent Workspace Events" />
            <UnavailableNotice title="Audit trail is recorded but not yet viewable">The API writes an audit log for generation, edits, approvals and publish attempts, but has no endpoint to read it yet.</UnavailableNotice>
          </section>
        </div>

        <aside className="xl:col-span-4 flex flex-col gap-space-md">
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader icon={<Icon name="person_add" size={20} className="text-primary-container" />} title="Invite Member" right={<DataTag>Not available</DataTag>} />
            <fieldset disabled className="flex flex-col gap-3 opacity-70">
              <label className="block">
                <span className="block text-title-sm text-on-surface mb-1">Teammate email address</span>
                <input type="email" placeholder="name@company.com" className="input" />
              </label>
              <p className="text-title-sm text-on-surface">Assign role</p>
              {["EDITOR", "VIEWER", "ADMIN"].map((r) => (
                <label key={r} className="flex items-start gap-2 p-2 rounded-lg bg-surface-container-low">
                  <input type="radio" name="invite-role" className="mt-1" />
                  <span><span className="block text-title-sm text-on-surface">{r.charAt(0) + r.slice(1).toLowerCase()}</span><span className="text-body-sm text-on-surface-variant">{ROLE_DESC[r]}</span></span>
                </label>
              ))}
              <Button disabled icon={<Icon name="send" size={18} />}>Send Invitation</Button>
            </fieldset>
            <p className="text-label-sm text-on-surface-variant mt-2">There is no invitation endpoint or email flow yet.</p>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader icon={<Icon name="smart_toy" size={20} className="text-primary-container" />} title="AI Engine & Governance" right={<DataTag tone={modes?.ai.active_provider === "nvidia" ? "live" : "neutral"}>{modes?.ai.active_provider === "nvidia" ? "Operational" : "Mock"}</DataTag>} />
            <dl className="flex flex-col gap-2 text-body-sm">
              <div className="flex justify-between gap-3 p-2.5 rounded-lg bg-surface-container-low"><dt className="text-on-surface-variant">Active provider</dt><dd className="text-on-surface">{modes?.ai.active_provider === "nvidia" ? "NVIDIA API (live)" : "Mock"}</dd></div>
              <div className="flex justify-between gap-3 p-2.5 rounded-lg bg-surface-container-low"><dt className="text-on-surface-variant">Selected model</dt><dd className="text-on-surface font-mono text-right break-all">{modes?.ai.model ?? "—"}</dd></div>
              <div className="flex justify-between gap-3 p-2.5 rounded-lg bg-surface-container-low"><dt className="text-on-surface-variant">Publishing</dt><dd className="text-on-surface">{modes?.social_publish_mode === "mock" ? "Simulated" : modes?.social_publish_mode}</dd></div>
            </dl>
            <p className="flex items-start gap-2 text-body-sm text-on-surface-variant mt-3"><Icon name="key" size={16} className="mt-0.5" />API keys stay on the server and are never sent to the browser.</p>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <div className="p-3 rounded-lg bg-error-container/30 border border-error-container">
              <p className="flex items-center gap-1.5 text-title-sm text-error"><Icon name="warning" size={18} />Danger Zone</p>
              <p className="text-body-sm text-on-surface-variant mt-1">Ownership transfer and workspace deletion are not available yet.</p>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <Button size="sm" variant="secondary" disabled>Transfer Ownership</Button>
                <Button size="sm" variant="error" disabled>Delete Workspace</Button>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <section className="mt-space-lg rounded-xl bg-inverse-surface text-inverse-on-surface p-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex items-center gap-3">
          <Icon name="verified_user" size={28} />
          <div>
            <p className="text-title-md text-white">RayneOps governance standard active</p>
            <p className="text-body-sm text-inverse-on-surface/80">Every post needs an approved revision before publishing, and publishing is currently simulated.</p>
          </div>
        </div>
        <Button href="/studio">Review Approvals</Button>
      </section>
      {sub && <p className="sr-only">Subscription renews {parseApiDate(sub.current_period_end)?.toDateString()}</p>}
    </>
  );
}

export default function SettingsPage() {
  return (
    <DashboardLayout page="Settings">
      <Settings />
    </DashboardLayout>
  );
}
