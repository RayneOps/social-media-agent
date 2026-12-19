"use client";

import { useState } from "react";
import { DashboardLayout, PageHeader, SectionHeader, useWorkspace } from "@/components/layout";
import { Button, DataTag, Icon, KPICard, PlatformIcon, UnavailableNotice } from "@/components/ui";
import { PLATFORMS, PLATFORM_META } from "@/lib/format";

const DESCRIPTIONS: Record<string, string> = {
  linkedin: "Create and manage professional content for authorised LinkedIn Pages.",
  facebook: "Manage content for Facebook Pages you are authorised to administer.",
  instagram: "Prepare and publish visual content for Instagram professional accounts.",
  x: "Manage posts for authorised X accounts through the official API.",
};

// Planned support, per each platform's public API documentation. Nothing here is integrated yet.
const MATRIX: [string, string[]][] = [
  ["Text posts", ["Planned", "Planned", "N/A", "Planned"]],
  ["Single & multi-image", ["Planned", "Planned", "Planned", "Planned"]],
  ["Document carousels (PDF)", ["Planned", "N/A", "N/A", "N/A"]],
  ["Video / native clips", ["Planned", "Planned", "Planned", "Planned"]],
  ["Comment triage", ["Planned", "Planned", "Planned", "Planned"]],
  ["First-party analytics", ["Planned", "Planned", "Planned", "Planned"]],
];

const STEPS = ["Review platform permissions", "Continue to the platform", "Authorise account", "Select eligible Page or profile", "Confirm & activate"];

function Accounts() {
  const { modes } = useWorkspace();
  const [selected, setSelected] = useState<string>("linkedin");
  const meta = PLATFORM_META[selected];

  return (
    <>
      <PageHeader
        title="Your Social Accounts"
        badge={<DataTag>0 connected</DataTag>}
        subtitle="Manage the platforms your AI team creates and schedules content for."
        actions={
          <>
            <Button variant="secondary" disabled title="Nothing to refresh: no accounts are connected" icon={<Icon name="sync" size={18} />}>Refresh Connections</Button>
            <Button disabled title="Social OAuth is not implemented yet" icon={<Icon name="add" size={18} />}>Connect Account</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-space-lg p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40">
        <p className="flex items-center gap-2 text-body-sm text-on-surface-variant">
          <Icon name="verified_user" size={20} className="text-primary-container" />
          <span><strong className="text-on-surface">Zero-credential architecture:</strong> RayneOps will never ask for social passwords. Connections will use each platform&apos;s official OAuth flow, which is <strong>not implemented yet</strong>.</span>
        </p>
        <DataTag>Publishing: {modes?.social_publish_mode === "mock" ? "simulated" : modes?.social_publish_mode ?? "…"}</DataTag>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-space-md mb-space-lg">
        <KPICard label="Connected accounts" value={0} unit="active channel pipelines" icon="link" tone="muted" footnote="No OAuth tokens are stored" />
        <KPICard label="Accounts requiring attention" value={0} icon="warning" footnote="Nothing to re-authorise" />
        <KPICard label="Platforms planned" value={4} icon="hub" tone="primary" footnote="LinkedIn, Facebook, Instagram, X" />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start mb-space-lg">
        <div className="xl:col-span-7">
          <SectionHeader icon={<Icon name="account_tree" size={20} className="text-primary-container" />} title="Configured Platforms" right={<span className="text-label-sm text-on-surface-variant">4 channels defined</span>} />
          <div className="grid sm:grid-cols-2 gap-space-md">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelected(p)}
                aria-pressed={selected === p}
                className={`text-left rounded-xl bg-surface-container-lowest border p-space-md shadow-level-1 transition-colors ${selected === p ? "border-primary-container ring-1 ring-primary-container/40" : "border-outline-variant/40 hover:border-primary-container/40"}`}
              >
                <div className="flex items-start gap-3 mb-3">
                  <PlatformIcon platform={p} size="lg" />
                  <div className="flex-1 min-w-0">
                    <p className="text-title-md text-on-surface">{PLATFORM_META[p].label}</p>
                    <p className="text-label-sm text-on-surface-variant">{PLATFORM_META[p].api}</p>
                  </div>
                  <DataTag>Not connected</DataTag>
                </div>
                <p className="text-body-sm text-on-surface-variant mb-3">{DESCRIPTIONS[p]}</p>
                <div className="rounded-lg bg-surface-container-low p-2.5">
                  <p className="text-label-sm text-on-surface-variant">Authorised entity</p>
                  <p className="text-title-sm text-outline">None</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 flex flex-col gap-space-md">
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-2 p-space-lg">
            <div className="flex items-center gap-3 mb-4">
              <PlatformIcon platform={selected} size="lg" />
              <div className="flex-1">
                <p className="text-title-md text-on-surface">{meta.label}</p>
                <p className="text-body-sm text-on-surface-variant">No account linked</p>
              </div>
              <DataTag>Not connected</DataTag>
            </div>
            <dl className="flex flex-col divide-y divide-outline-variant/20 text-body-sm">
              {[
                ["Platform endpoint", meta.api],
                ["Connection status", "Not connected"],
                ["Authorised scopes", "None"],
                ["Last successful sync", "Never"],
                ["Token lifecycle", "No token stored"],
                ["Dispatched workload", "Simulated only"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-on-surface-variant">{k}</dt><dd className="text-on-surface text-right">{v}</dd></div>
              ))}
            </dl>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <Button variant="soft" disabled title="Social OAuth is not implemented yet">Connect</Button>
              <Button variant="secondary" disabled title="No permissions granted yet">View Permissions</Button>
            </div>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border-t-4 border-t-primary-container border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader icon={<Icon name="link" size={20} className="text-primary-container" />} title="Connect New Platform" right={<DataTag>Not available yet</DataTag>} />
            <p className="text-body-sm text-on-surface-variant mb-3">{meta.label} authorisation wizard: the planned steps.</p>
            <ol className="flex flex-col gap-2">
              {STEPS.map((s, k) => (
                <li key={s} className="flex items-center gap-3 p-2 rounded-lg">
                  <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant text-label-sm flex items-center justify-center">{k + 1}</span>
                  <span className="text-body-sm text-on-surface-variant">{s.replace("the platform", meta.label)}</span>
                </li>
              ))}
            </ol>
            <UnavailableNotice className="mt-3" title="OAuth flow not implemented">
              No redirect to {meta.label} happens yet. Client credentials ({selected === "x" ? "X_CLIENT_ID" : selected === "linkedin" ? "LINKEDIN_CLIENT_ID" : "META_APP_ID"}) are reserved in the environment but unused.
            </UnavailableNotice>
            <div className="flex justify-end gap-2 mt-3">
              <Button variant="primary" disabled icon={<Icon name="arrow_forward" size={18} />} iconPosition="right">Continue to {meta.label}</Button>
            </div>
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
        <section className="xl:col-span-7 rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
          <SectionHeader icon={<Icon name="table_chart" size={20} className="text-primary-container" />} title="Platform Publishing Capability Matrix" subtitle="Planned support by format. Subject to each platform's API access and account type. Nothing is integrated yet." />
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="table-header">
                  <th className="px-3 py-2">Capability / format</th>
                  {PLATFORMS.map((p) => <th key={p} className="px-3 py-2">{PLATFORM_META[p].label}</th>)}
                </tr>
              </thead>
              <tbody>
                {MATRIX.map(([cap, vals]) => (
                  <tr key={cap} className="table-row">
                    <td className="px-3 py-2.5 text-body-sm text-on-surface">{cap}</td>
                    {vals.map((v, k) => (
                      <td key={k} className="px-3 py-2.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-label-sm ${v === "Planned" ? "bg-status-awaiting-bg text-primary-container" : "bg-surface-container-low text-outline"}`}>{v}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
          <SectionHeader icon={<Icon name="shield" size={20} className="text-primary-container" />} title="Security & Governance" />
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="p-3 rounded-lg bg-surface-container-low">
              <p className="text-label-sm text-on-surface-variant">Last OAuth authorisation</p>
              <p className="text-title-sm text-on-surface">Never</p>
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <p className="text-label-sm text-on-surface-variant">Stored tokens</p>
              <p className="text-title-sm text-on-surface">0</p>
            </div>
          </div>
          <p className="flex items-start gap-2 p-3 rounded-lg bg-status-awaiting-bg/50 text-body-sm text-on-surface-variant">
            <Icon name="lock" size={18} className="text-primary-container mt-0.5" />
            Zero-credential policy: RayneOps never stores social passwords. When OAuth is added, tokens will be encrypted with the workspace ENCRYPTION_KEY.
          </p>
          <p className="text-label-sm uppercase tracking-wider text-on-surface-variant mt-4 mb-2">Recent connection activity</p>
          <p className="text-body-sm text-on-surface-variant">No connection events. Nothing has been connected yet.</p>
        </section>
      </div>
    </>
  );
}

export default function AccountsPage() {
  return (
    <DashboardLayout page="Social Accounts">
      <Accounts />
    </DashboardLayout>
  );
}
