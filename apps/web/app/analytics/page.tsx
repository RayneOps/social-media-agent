"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardLayout, PageHeader, SectionHeader, useWorkspace } from "@/components/layout";
import { Badge, Button, DataTag, EmptyState, ErrorBanner, Icon, KPICard, PlatformIcon, UnavailableNotice } from "@/components/ui";
import { api } from "@/lib/api";
import { PLATFORMS, PLATFORM_META, fmtDate } from "@/lib/format";
import { useContent } from "@/lib/useContent";

type Opportunity = { id: string; platform: string; author: string; content: string; suggested_reply: string; score: number; sample?: boolean };

function Analytics() {
  const { session, canWrite, handleError } = useWorkspace();
  const c = useContent();
  const [channel, setChannel] = useState("all");
  const [ops, setOps] = useState<{ source: string; items: Opportunity[] } | null>(null);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const [hidden, setHidden] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ source: string; items: Opportunity[] }>(`/engagement/opportunities/${session.orgId}`)
      .then((r) => {
        setOps(r);
        setReplies(Object.fromEntries(r.items.map((i) => [i.id, i.suggested_reply])));
      })
      .catch((e) => setError(handleError(e)));
    if (window.location.hash === "#engagement") setTimeout(() => document.getElementById("engagement")?.scrollIntoView(), 300);
  }, [session.orgId, handleError]);

  const act = async (o: Opportunity, action: "reply" | "save") => {
    setError("");
    try {
      await api(`/engagement/action/${session.orgId}`, {
        method: "POST",
        body: JSON.stringify({ opportunity_id: o.id, action_type: action, comment_text: action === "reply" ? replies[o.id] : undefined }),
      });
      setDone((d) => ({ ...d, [o.id]: action === "reply" ? "Reply recorded as simulated: nothing was sent." : "Saved for later (simulated)." }));
      setOpen(null);
    } catch (e) {
      setError(handleError(e));
    }
  };

  const published = c.items.filter((i) => ["SIMULATED_PUBLISHED", "PUBLISHED"].includes(i.status) && (channel === "all" || i.platform === channel));
  const s = c.summary;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-space-md px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant/30 text-body-sm">
        <span className="flex items-center gap-2 text-on-surface-variant">
          <DataTag>No platform data</DataTag> Social platforms aren&apos;t connected, so reach and engagement metrics are unavailable. Publishing counts below are real.
        </span>
        <span className="flex items-center gap-1 text-on-surface-variant"><Icon name="verified_user" size={16} /> Human oversight enforced</span>
      </div>

      <PageHeader
        title="Understand what works."
        subtitle="Track cross-platform content performance and discover high-signal opportunities to engage your audience."
        actions={<Button disabled icon={<Icon name="download" size={18} />} title="Report export is not available yet">Export Report</Button>}
      />
      <ErrorBanner message={error || c.error} onDismiss={() => { setError(""); c.setError(""); }} />

      <div className="flex flex-wrap items-center gap-2 mb-space-md">
        <span className="text-label-sm uppercase tracking-wider text-on-surface-variant">Channels:</span>
        {["all", ...PLATFORMS].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setChannel(p)}
            aria-pressed={channel === p}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-label-md border ${channel === p ? "bg-primary-container text-on-primary border-primary-container" : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/40"}`}
          >
            {p !== "all" && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PLATFORM_META[p].color }} />}
            {p === "all" ? "All Platforms" : PLATFORM_META[p].label}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md mb-space-lg">
        <KPICard label="Published posts" value={published.length} icon="article" footnote={`${s?.published_posts ?? 0} live · ${s?.simulated_published_posts ?? 0} simulated (all channels)`} />
        <KPICard label="Impressions" value={s?.total_impressions ?? "—"} icon="visibility" tone="muted" footnote="No platform data" />
        <KPICard label="Engagements" value={s?.total_engagement ?? "—"} icon="touch_app" tone="muted" footnote="No platform data" />
        <KPICard label="Audience growth" value={s?.follower_growth ?? "—"} icon="group_add" tone="muted" footnote="No platform data" />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start mb-space-lg">
        <div className="xl:col-span-8 flex flex-col gap-space-lg">
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Content Performance" subtitle="Impressions and engagement over time" right={<DataTag>Unavailable</DataTag>} />
            <div className="relative h-56 rounded-lg bg-surface-container-low overflow-hidden" aria-hidden="true">
              {[0, 1, 2, 3].map((k) => <div key={k} className="absolute left-0 right-0 border-t border-dashed border-outline-variant/40" style={{ top: `${20 + k * 20}%` }} />)}
            </div>
            <p className="text-body-sm text-on-surface-variant mt-3">A performance chart needs impression and engagement data from connected platforms. None is collected yet, so no chart is drawn.</p>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Connected Platform Telemetry" right={<span className="text-label-sm text-on-surface-variant">0 active integration endpoints</span>} />
            <div className="grid sm:grid-cols-2 gap-space-sm">
              {PLATFORMS.map((p) => (
                <div key={p} className="rounded-lg border border-outline-variant/30 p-3">
                  <div className="flex items-center gap-2 mb-3">
                    <PlatformIcon platform={p} size="md" />
                    <div className="flex-1">
                      <p className="text-title-sm text-on-surface">{PLATFORM_META[p].label}</p>
                      <p className="text-label-sm text-on-surface-variant">Not connected</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[["Posts", c.items.filter((i) => i.platform === p && ["SIMULATED_PUBLISHED", "PUBLISHED"].includes(i.status)).length], ["Impressions", "—"], ["Eng rate", "—"]].map(([k, v]) => (
                      <div key={k as string} className="rounded bg-surface-container-low p-2">
                        <p className="text-label-sm text-on-surface-variant">{k}</p>
                        <p className="text-title-sm text-on-surface tabular-nums">{v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-label-sm text-on-surface-variant mt-2">"Posts" counts simulated and live publishes from this workspace.</p>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Top-Performing Content" subtitle="Published posts (ranking requires engagement data)" right={<Link href="/calendar" className="text-label-md text-primary-container font-semibold hover:underline">View content log →</Link>} />
            {published.length === 0 ? (
              <EmptyState icon="leaderboard" title="Nothing published yet">Approve and publish posts in the Content Studio.</EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="table-header">
                      <th className="px-3 py-2">Post</th><th className="px-3 py-2">Platform</th><th className="px-3 py-2">Published</th><th className="px-3 py-2">Mode</th><th className="px-3 py-2 text-right">Impressions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {published.map((i) => (
                      <tr key={i.id} className="table-row">
                        <td className="px-3 py-2.5 max-w-xs"><p className="text-title-sm text-on-surface truncate">{i.caption.replace(/^\[MOCK\]\s*/, "")}</p><p className="text-label-sm text-on-surface-variant">{i.category} · {i.format}</p></td>
                        <td className="px-3 py-2.5"><Badge variant="outline">{PLATFORM_META[i.platform]?.label}</Badge></td>
                        <td className="px-3 py-2.5 text-body-sm text-on-surface-variant">{fmtDate(i.published_at, { month: "short", day: "numeric", year: "numeric" })}</td>
                        <td className="px-3 py-2.5"><Badge variant={i.publish_mode === "mock" ? "info" : "success"}>{i.publish_mode === "mock" ? "Simulated" : "Live"}</Badge></td>
                        <td className="px-3 py-2.5 text-right text-body-sm text-outline">—</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="xl:col-span-4 flex flex-col gap-space-lg">
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Assistance Workload" subtitle="Human-reviewed community responses" />
            <div className="rounded-lg bg-surface-container-low p-3">
              <p className="text-label-sm text-on-surface-variant">Reviewed this session</p>
              <p className="text-title-md text-primary-container">{Object.keys(done).length} of {ops?.items.length ?? 0}</p>
            </div>
            <div className="flex items-start gap-2 mt-3 p-3 rounded-lg bg-status-awaiting-bg/50">
              <Icon name="verified_user" size={18} className="text-primary-container mt-0.5" />
              <p className="text-body-sm text-on-surface-variant">Zero bot activity. RayneOps cannot post any comment by itself. Replies are recorded only after a person clicks, and are currently simulated.</p>
            </div>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader icon={<Icon name="tips_and_updates" size={20} className="text-primary-container" />} title="AI Growth Insights" right={<DataTag>Unavailable</DataTag>} />
            <UnavailableNotice title="No insights without performance data">Format, topic and timing insights will appear once platform analytics are connected.</UnavailableNotice>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader icon={<Icon name="summarize" size={20} className="text-primary-container" />} title="Export Performance Report" />
            <UnavailableNotice title="Report export isn't available yet">PDF and CSV exports have no backend endpoint.</UnavailableNotice>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Integration Infrastructure Health" />
            <p className="flex items-center gap-2 text-body-sm text-on-surface-variant"><span className="w-2 h-2 rounded-full bg-outline-variant" /> No social integrations connected</p>
            <Link href="/accounts" className="flex items-center justify-between mt-3 text-label-md text-primary-container font-semibold hover:underline">Go to Social Accounts <Icon name="arrow_forward" size={16} /></Link>
          </section>
        </div>
      </div>

      <section id="engagement" className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg scroll-mt-20 max-w-4xl">
        <SectionHeader
          icon={<Icon name="forum" size={20} className="text-primary-container" />}
          title="Engagement Opportunities"
          subtitle="Discover relevant conversations and prepare thoughtful, human-approved responses."
          right={<Badge variant="primary" dot>Strict human approval enforced</Badge>}
        />
        <div className="flex items-start gap-2 p-3 rounded-lg bg-surface-container-low mb-4">
          <Icon name="shield" size={18} className="text-primary-container mt-0.5" />
          <p className="text-body-sm text-on-surface-variant">RayneOps never initiates automatic replies, likes or unverified messages. Social listening isn&apos;t connected, so the items below are <strong>sample data from the API</strong>, not real conversations.</p>
        </div>
        {!ops ? (
          <p className="text-body-sm text-on-surface-variant">Loading…</p>
        ) : ops.items.filter((o) => !hidden.includes(o.id)).length === 0 ? (
          <EmptyState icon="forum" title="No opportunities">Nothing to review right now.</EmptyState>
        ) : (
          ops.items.filter((o) => !hidden.includes(o.id)).map((o) => (
            <article key={o.id} className="rounded-lg border border-outline-variant/30 p-4 mb-3">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="outline">{PLATFORM_META[o.platform]?.label ?? o.platform}</Badge>
                <span className="text-title-sm text-on-surface">{o.author}</span>
                {o.sample && <DataTag tone="sample">Sample data</DataTag>}
                <span className="ml-auto text-label-sm text-on-surface-variant">Relevance {o.score}</span>
              </div>
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Topic detected</p>
              <p className="text-body-md text-on-surface mb-3">{o.content}</p>
              <div className="rounded-lg bg-surface-container-low p-3">
                <p className="text-label-sm uppercase tracking-wider text-on-surface-variant mb-1">Prepared draft candidate</p>
                {open === o.id ? (
                  <textarea aria-label="Edit reply" value={replies[o.id] ?? ""} onChange={(e) => setReplies({ ...replies, [o.id]: e.target.value })} rows={3} className="input resize-y" />
                ) : (
                  <p className="text-body-md text-on-surface italic">&ldquo;{replies[o.id]}&rdquo;</p>
                )}
              </div>
              {done[o.id] ? (
                <p className="text-body-sm text-emerald-700 mt-3">{done[o.id]}</p>
              ) : (
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {canWrite && (open === o.id ? (
                    <Button size="sm" onClick={() => act(o, "reply")} disabled={!replies[o.id]?.trim()} icon={<Icon name="check" size={16} />}>Approve reply (simulated)</Button>
                  ) : (
                    <Button size="sm" onClick={() => setOpen(o.id)} icon={<Icon name="edit_note" size={16} />}>Review & Edit Response</Button>
                  ))}
                  {canWrite && <Button size="sm" variant="secondary" onClick={() => act(o, "save")}>Save for Later</Button>}
                  <button type="button" onClick={() => setHidden((h) => [...h, o.id])} className="ml-auto flex items-center gap-1 text-label-md text-on-surface-variant hover:text-on-surface"><Icon name="close" size={16} />Dismiss</button>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </>
  );
}

export default function AnalyticsPage() {
  return (
    <DashboardLayout page="Analytics">
      <Analytics />
    </DashboardLayout>
  );
}
