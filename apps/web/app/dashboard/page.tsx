"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DashboardLayout, PageHeader, SectionHeader, useWorkspace } from "@/components/layout";
import { Button, DataTag, EmptyState, ErrorBanner, Icon, KPICard, PlatformIcon, Segmented, StatusBadge } from "@/components/ui";
import { ContentItem, parseApiDate } from "@/lib/api";
import { PLATFORMS, PLATFORM_META, fmtDateTime, fmtTime, greeting, isoWeek, sameDay, startOfWeek } from "@/lib/format";
import { useContent } from "@/lib/useContent";

type Filter = "all" | (typeof PLATFORMS)[number];

function Overview() {
  const { me, modes, canWrite } = useWorkspace();
  const c = useContent();
  const [filter, setFilter] = useState<Filter>("all");
  const [bannerHidden, setBannerHidden] = useState(false);

  const now = new Date();
  const weekStart = startOfWeek(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const inWeek = useMemo(
    () =>
      c.items.filter((i) => {
        const d = parseApiDate(i.scheduled_time);
        return d && d >= weekStart && d < weekEnd && i.status !== "CANCELLED";
      }),
    [c.items, weekStart.getTime()] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const shown = filter === "all" ? inWeek : inWeek.filter((i) => i.platform === filter);
  const upcoming = c.items
    .filter((i) => (parseApiDate(i.scheduled_time)?.getTime() ?? 0) >= now.getTime() && !["SIMULATED_PUBLISHED", "PUBLISHED", "CANCELLED"].includes(i.status))
    .sort((a, b) => (parseApiDate(a.scheduled_time)!.getTime() - parseApiDate(b.scheduled_time)!.getTime()))
    .slice(0, 5);
  const awaiting = c.items.filter((i) => i.status === "AWAITING_APPROVAL");
  const failed = c.items.filter((i) => i.status === "FAILED");

  const activity = c.items
    .flatMap((i) => {
      const title = i.caption.replace(/^\[MOCK\]\s*/, "").slice(0, 60);
      const ev: { at: string; icon: string; text: string; sub: string }[] = [];
      if (i.created_at) ev.push({ at: i.created_at, icon: "auto_awesome", text: `Draft generated: ${title}…`, sub: `${PLATFORM_META[i.platform]?.label ?? i.platform} · AI: ${i.ai_provider}${i.ai_model && i.ai_provider !== "mock" ? ` (${i.ai_model})` : ""}` });
      if (i.approved_at) ev.push({ at: i.approved_at, icon: "task_alt", text: `Post approved: ${title}…`, sub: `Revision ${i.approved_revision ?? i.approval_revision}` });
      if (i.published_at) ev.push({ at: i.published_at, icon: "science", text: `Simulated publish: ${title}…`, sub: i.publish_mode === "mock" ? "Nothing was posted to the network" : "Published" });
      return ev;
    })
    .sort((a, b) => (parseApiDate(b.at)!.getTime() - parseApiDate(a.at)!.getTime()))
    .slice(0, 5);

  const firstName = me?.full_name?.split(" ")[0];
  const aiActive = modes?.ai.active_provider === "nvidia";
  const team = [
    { name: "Strategy Director", icon: "account_tree", status: "Not built yet", on: false },
    { name: "Research Analyst", icon: "travel_explore", status: "Not built yet", on: false },
    { name: "Content Writer", icon: "edit_note", status: aiActive ? "Active · NVIDIA" : "Mock captions", on: true },
    { name: "Creative Director", icon: "palette", status: "Not built yet", on: false },
    { name: "Publishing Mgr", icon: "send", status: "Simulated only", on: true },
    { name: "Community Mgr", icon: "forum", status: "Sample data only", on: false },
    { name: "Growth Analyst", icon: "monitoring", status: "No platform data", on: false },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant normal-case tracking-normal font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />
            Week {isoWeek(now)} · {days[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {days[6].toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        }
        title={`${greeting(now)}${firstName ? `, ${firstName}` : ""}.`}
        subtitle="Here's what's happening with your cross-channel social operations."
        actions={
          <>
            <Button variant="secondary" href="/calendar" icon={<Icon name="calendar_view_week" size={18} />}>View Calendar</Button>
            {canWrite && (
              <Button variant="ai" onClick={c.generate} loading={c.busy === "generate"} disabled={c.busy !== null} icon={<Icon name="auto_awesome" size={18} />}>
                {c.busy === "generate" ? "Generating…" : "Generate Content"}
              </Button>
            )}
          </>
        }
      />
      <ErrorBanner message={c.error} onDismiss={() => c.setError("")} />
      {c.error.includes("business profile") && (
        <p className="-mt-2 mb-space-md text-body-sm"><Link href="/onboarding" className="text-primary-container font-semibold underline">Complete your brand profile</Link> to start generating.</p>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md mb-space-lg">
        <KPICard label="Scheduled this week" value={inWeek.length} unit="posts" icon="event_upcoming" footnote={`${new Set(inWeek.map((i) => i.platform)).size} channels queued`} />
        <KPICard label="Awaiting approval" value={c.summary?.pending_approval ?? "—"} unit="items" icon="rule" tone={awaiting.length ? "primary" : "default"} footnote="Requires team sign-off" />
        <KPICard
          label="Published (live)"
          value={c.summary?.published_posts ?? "—"}
          unit="posts"
          icon="rocket_launch"
          footnote={`${c.summary?.simulated_published_posts ?? 0} simulated publishes (not posted)`}
        />
        <KPICard label="Connected platforms" value="0" unit="of 4" icon="link" tone="muted" footnote={<Link href="/accounts" className="hover:underline">Social OAuth is not implemented yet</Link>} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start mb-space-lg">
        <div className="lg:col-span-8 rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
          <SectionHeader
            icon={<Icon name="view_week" size={20} className="text-primary-container" />}
            title="This Week's Content"
            subtitle="Scheduled cadence across your channels"
            right={
              <Segmented<Filter>
                ariaLabel="Filter by platform"
                value={filter}
                onChange={setFilter}
                options={[{ value: "all", label: "All Platforms" }, ...PLATFORMS.map((p) => ({ value: p as Filter, label: PLATFORM_META[p].label }))]}
              />
            }
          />
          <div className="grid grid-cols-7 gap-2 overflow-x-auto min-w-0">
            {days.map((d) => {
              const dayItems = shown.filter((i) => sameDay(parseApiDate(i.scheduled_time)!, d));
              const today = sameDay(d, now);
              return (
                <div key={d.toISOString()} className={`rounded-lg p-2 min-h-[120px] min-w-[84px] ${today ? "bg-status-awaiting-bg ring-1 ring-status-awaiting-border" : "bg-surface-container-low"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-label-sm ${today ? "text-primary-container font-semibold" : "text-on-surface-variant"}`}>
                      {d.toLocaleDateString(undefined, { weekday: "short" })} {d.getDate()}
                    </span>
                    {dayItems.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />}
                  </div>
                  {dayItems.length === 0 ? (
                    <p className="text-label-sm text-outline text-center mt-4">No queue</p>
                  ) : (
                    dayItems.map((i) => (
                      <Link key={i.id} href={`/studio?item=${i.id}`} className="block rounded-md bg-surface-container-lowest border border-outline-variant/30 p-1.5 mb-1.5 hover:border-primary-container/40">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-label-sm text-on-surface-variant">{fmtTime(i.scheduled_time)}</span>
                          <PlatformIcon platform={i.platform} size="xs" />
                        </div>
                        <p className="text-label-sm text-on-surface truncate mt-0.5">{i.caption.replace(/^\[MOCK\]\s*/, "")}</p>
                      </Link>
                    ))
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-space-lg mb-2 px-1">
            <span className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">Upcoming dispatches</span>
            <span className="text-label-sm text-on-surface-variant">{upcoming.length} next in queue</span>
          </div>
          {c.loading ? (
            <p className="text-body-sm text-on-surface-variant p-4">Loading…</p>
          ) : upcoming.length === 0 ? (
            <EmptyState icon="event_available" title="Nothing queued yet">
              {canWrite ? "Generate a weekly batch to fill your calendar." : "Your team hasn't scheduled any content yet."}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-outline-variant/20">
              {upcoming.map((i) => (
                <li key={i.id}>
                  <Link href={`/studio?item=${i.id}`} className="flex items-center gap-3 py-3 px-1 hover:bg-surface-container-low/60 rounded-lg">
                    <PlatformIcon platform={i.platform} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-title-sm text-on-surface truncate">{i.caption.replace(/^\[MOCK\]\s*/, "")}</p>
                      <p className="text-body-sm text-on-surface-variant">{fmtDateTime(i.scheduled_time)} · {i.category}</p>
                    </div>
                    <StatusBadge status={i.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col gap-space-md">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-md">
            <SectionHeader
              icon={<span className="w-2 h-2 rounded-full bg-primary-container" />}
              title="Needs Your Attention"
              right={<DataTag>{awaiting.length + failed.length} items</DataTag>}
            />
            <div className="flex flex-col gap-2">
              {awaiting.length + failed.length === 0 && <p className="text-body-sm text-on-surface-variant">You're all caught up.</p>}
              {[...failed, ...awaiting].slice(0, 5).map((i: ContentItem) => (
                <div key={i.id} className={`rounded-lg p-3 border ${i.status === "FAILED" ? "bg-error-container/30 border-error-container" : "bg-surface-container-low border-outline-variant/20"}`}>
                  <p className="text-label-sm uppercase tracking-wider font-semibold" style={{ color: PLATFORM_META[i.platform]?.color }}>
                    {PLATFORM_META[i.platform]?.label} · {i.format}
                  </p>
                  <p className="text-title-sm text-on-surface mt-1 line-clamp-2">{i.caption.replace(/^\[MOCK\]\s*/, "")}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-body-sm text-on-surface-variant">{i.status === "FAILED" ? i.error_details ?? "Publish failed" : `AI: ${i.ai_provider}`}</span>
                    <Button size="sm" href={`/studio?item=${i.id}`}>Review</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-md">
            <SectionHeader title="Optimal Window Heatmap" right={<DataTag>Needs analytics</DataTag>} />
            <div className="flex gap-1" aria-hidden="true">
              {Array.from({ length: 12 }, (_, k) => <span key={k} className="flex-1 h-5 rounded bg-surface-container-low" />)}
            </div>
            <p className="text-body-sm text-on-surface-variant mt-2">Posting-time recommendations require connected platform analytics, which aren't available yet.</p>
          </div>
        </div>
      </div>

      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg mb-space-lg">
        <SectionHeader
          icon={<Icon name="smart_toy" size={20} className="text-primary-container" />}
          title="Your AI Team"
          subtitle="What each workflow capability can actually do in this workspace today."
          right={<DataTag tone={aiActive ? "live" : "neutral"}>{aiActive ? `LLM: ${modes?.ai.model}` : "LLM: mock mode"}</DataTag>}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-space-sm">
          {team.map((t) => (
            <div key={t.name} className="rounded-lg bg-surface-container-low p-3 flex flex-col gap-3">
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${t.on ? "bg-surface-container-lowest text-primary-container" : "bg-surface-container text-outline"}`}>
                <Icon name={t.icon} size={18} />
              </span>
              <p className="text-title-sm text-on-surface leading-tight">{t.name}</p>
              <span className="flex items-center gap-1.5 text-label-sm text-on-surface-variant">
                <span className={`w-1.5 h-1.5 rounded-full ${t.on ? "bg-primary-container" : "bg-outline-variant"}`} />
                {t.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg mb-space-lg">
        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
          <SectionHeader icon={<Icon name="history" size={20} className="text-primary-container" />} title="Recent Activity" right={<span className="text-label-sm text-on-surface-variant">From content records</span>} />
          {activity.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">No activity yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {activity.map((a, k) => (
                <li key={k} className="flex items-start gap-3 p-3 rounded-lg bg-surface-container-low">
                  <span className="w-8 h-8 rounded-full bg-surface-container-lowest text-primary-container flex items-center justify-center shrink-0"><Icon name={a.icon} size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-title-sm text-on-surface truncate">{a.text}</p>
                    <p className="text-body-sm text-on-surface-variant">{a.sub}</p>
                  </div>
                  <span className="text-label-sm text-on-surface-variant shrink-0">{fmtDateTime(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
          <SectionHeader icon={<Icon name="hub" size={20} className="text-primary-container" />} title="Connections & Channels" right={<Link href="/accounts" className="text-label-md text-primary-container font-semibold hover:underline">Manage</Link>} />
          <ul className="flex flex-col gap-2">
            {PLATFORMS.map((p) => (
              <li key={p} className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-low">
                <PlatformIcon platform={p} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-title-sm text-on-surface">{PLATFORM_META[p].label}</p>
                  <p className="text-body-sm text-on-surface-variant">{PLATFORM_META[p].api}</p>
                </div>
                <DataTag>Not connected</DataTag>
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-2 text-body-sm text-on-surface-variant mt-3">
            <Icon name="shield" size={16} /> No social credentials are stored. Publishing is simulated until official OAuth integrations exist.
          </p>
        </section>
      </div>

      {!bannerHidden && (awaiting.length > 0 || c.items.length === 0) && !c.loading && (
        <section className="rounded-xl bg-inverse-surface text-inverse-on-surface p-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-md shadow-level-3">
          <div>
            <span className="inline-flex px-2 py-0.5 rounded bg-primary-container text-on-primary text-label-sm mb-2">Human approval required</span>
            <h2 className="text-headline-sm text-white">
              {awaiting.length > 0 ? `${awaiting.length} draft${awaiting.length === 1 ? " is" : "s are"} awaiting your sign-off.` : "Your workspace is ready for its first weekly batch."}
            </h2>
            <p className="text-body-md text-inverse-on-surface/80 mt-1">Nothing is published without an approved revision. Publishing is currently simulated.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button type="button" onClick={() => setBannerHidden(true)} className="px-4 py-2 rounded-lg bg-white text-on-surface text-title-sm">Dismiss</button>
            <Button href={awaiting.length > 0 ? "/studio" : "/onboarding"}>{awaiting.length > 0 ? `Review ${awaiting.length} Drafts` : "Set up Brand AI"}</Button>
          </div>
        </section>
      )}
    </>
  );
}

export default function DashboardPage() {
  return (
    <DashboardLayout page="Overview">
      <Overview />
    </DashboardLayout>
  );
}
