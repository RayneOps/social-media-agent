"use client";

import { useEffect, useState } from "react";
import { DashboardLayout, PageHeader, useWorkspace } from "@/components/layout";
import { Button, DataTag, ErrorBanner, Icon, KPICard, PlatformIcon, StatusBadge, UnavailableNotice } from "@/components/ui";
import { parseApiDate } from "@/lib/api";
import { PLATFORMS, PLATFORM_META, STATUS_LABEL, fmtDate, fmtTime, hashtags, isoWeek, sameDay, startOfWeek } from "@/lib/format";
import { EDITABLE_STATUSES, useContent } from "@/lib/useContent";

const clean = (s: string) => s.replace(/^\[MOCK\]\s*/, "");

function Calendar() {
  const { modes, canWrite, canApprove } = useWorkspace();
  const c = useContent();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const [channel, setChannel] = useState("all");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [advisoryOpen, setAdvisoryOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchor);
    d.setDate(d.getDate() + i);
    return d;
  });
  const shift = (weeks: number) => {
    const d = new Date(anchor);
    d.setDate(d.getDate() + weeks * 7);
    setAnchor(d);
  };

  const visible = c.items.filter((i) => (channel === "all" || i.platform === channel) && (status === "all" || i.status === status));
  const selected = c.items.find((i) => i.id === selectedId) ?? null;
  useEffect(() => {
    setEditing(false);
    if (selected) setDraft(selected.caption);
  }, [selected?.id, selected?.caption]); // eslint-disable-line react-hooks/exhaustive-deps

  const count = (s: string) => c.items.filter((i) => i.status === s).length;
  const today = new Date();

  return (
    <>
      <PageHeader
        title="Content Calendar"
        badge={<DataTag tone="live">Live workspace data</DataTag>}
        subtitle="Plan, review, and govern your brand's multi-channel social schedule."
        actions={
          <>
            <Button variant="secondary" href="/studio" icon={<Icon name="add" size={18} />}>Open Studio</Button>
            {canWrite && (
              <Button variant="ai" onClick={c.generate} loading={c.busy === "generate"} disabled={c.busy !== null} icon={<Icon name="auto_awesome" size={18} />}>
                {c.busy === "generate" ? "Generating…" : "Generate Weekly Plan"}
              </Button>
            )}
          </>
        }
      />
      <ErrorBanner message={c.error} onDismiss={() => c.setError("")} />

      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-space-sm mb-space-lg">
        <KPICard label="Total planned" value={c.items.length} icon="stacks" />
        <KPICard label="Drafts" value={count("DRAFT")} icon="edit_note" />
        <KPICard label="Awaiting review" value={count("AWAITING_APPROVAL")} icon="pending_actions" tone="warning" />
        <KPICard label="Approved" value={count("APPROVED")} icon="verified" tone="primary" />
        <KPICard label="Simulated" value={count("SIMULATED_PUBLISHED")} icon="science" tone="info" />
        <KPICard label="Live published" value={count("PUBLISHED")} icon="check_circle" tone="muted" />
      </section>

      <section className="rounded-xl border border-status-awaiting-border bg-status-awaiting-bg/40 p-space-md mb-space-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center"><Icon name="psychology" size={18} /></span>
            <span className="text-title-md text-on-surface font-semibold">AI Strategic Planning Advisory</span>
            <DataTag>0 recommendations</DataTag>
          </div>
          <button type="button" onClick={() => setAdvisoryOpen((v) => !v)} className="text-label-md text-on-surface-variant flex items-center gap-1" aria-expanded={advisoryOpen}>
            {advisoryOpen ? "Hide" : "Show"} <Icon name={advisoryOpen ? "expand_less" : "expand_more"} size={18} />
          </button>
        </div>
        {advisoryOpen && (
          <UnavailableNotice className="mt-3 bg-surface-container-lowest" title="Planning recommendations aren't available yet">
            Cadence and overlap advice needs a strategy service and platform analytics, neither of which exists yet. Nothing here is generated or simulated.
          </UnavailableNotice>
        )}
      </section>

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-space-sm mb-space-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-outline-variant/40 bg-surface-container-lowest">
            <button type="button" onClick={() => shift(-1)} className="p-2 text-on-surface-variant hover:text-on-surface" aria-label="Previous week"><Icon name="chevron_left" /></button>
            <button type="button" onClick={() => setAnchor(startOfWeek(new Date()))} className="px-3 py-2 text-title-sm text-on-surface">Today</button>
            <button type="button" onClick={() => shift(1)} className="p-2 text-on-surface-variant hover:text-on-surface" aria-label="Next week"><Icon name="chevron_right" /></button>
          </div>
          <p className="text-title-md text-on-surface">
            Week {isoWeek(anchor)} · {days[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {days[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </p>
          <span className="hidden md:inline-flex p-1 rounded-lg bg-surface-container-low text-label-md">
            <span className="px-3 py-1 rounded-md bg-surface-container-lowest shadow-sm text-on-surface font-semibold">Week</span>
            <span className="px-3 py-1 text-outline cursor-not-allowed" title="Month view is not available yet">Month</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)} className="input input-sm w-auto">
            <option value="all">All Channels</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_META[p].label}</option>)}
          </select>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="input input-sm w-auto">
            <option value="all">All Statuses</option>
            {Object.keys(STATUS_LABEL).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-md items-start">
        <div className={`${selected ? "xl:col-span-7" : "xl:col-span-12"} overflow-x-auto`}>
          <div className="grid grid-cols-7 gap-2 min-w-[760px]">
            {days.map((d) => {
              const isToday = sameDay(d, today);
              const dayItems = visible
                .filter((i) => sameDay(parseApiDate(i.scheduled_time)!, d))
                .sort((a, b) => parseApiDate(a.scheduled_time)!.getTime() - parseApiDate(b.scheduled_time)!.getTime());
              return (
                <div key={d.toISOString()} className={`rounded-xl border p-2 min-h-[420px] ${isToday ? "border-primary-container/60 bg-status-awaiting-bg/40 ring-1 ring-primary-container/30" : "border-outline-variant/40 bg-surface-container-lowest"}`}>
                  <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-outline-variant/20">
                    <div>
                      <p className={`text-label-sm uppercase ${isToday ? "text-primary-container font-semibold" : "text-on-surface-variant"}`}>
                        {d.toLocaleDateString(undefined, { weekday: "short" })}{isToday ? " · Today" : ""}
                      </p>
                      <p className="text-title-md text-on-surface">{d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
                    </div>
                    {dayItems.length > 0 && <span className="text-label-sm px-1.5 rounded-full bg-surface-container text-on-surface-variant">{dayItems.length}</span>}
                  </div>
                  {dayItems.map((i) => {
                    const active = i.id === selectedId;
                    return (
                      <button
                        key={i.id}
                        type="button"
                        onClick={() => setSelectedId(i.id)}
                        className={`w-full text-left rounded-lg border p-2 mb-2 transition-colors ${active ? "border-primary-container ring-1 ring-primary-container bg-surface-container-lowest" : "border-outline-variant/30 bg-surface-container-lowest hover:border-primary-container/40"}`}
                      >
                        {active && <span className="block text-center text-label-sm bg-primary-container text-on-primary rounded mb-1.5">Selected</span>}
                        <div className="flex items-center gap-1.5 mb-1">
                          <PlatformIcon platform={i.platform} size="xs" />
                          <span className="text-label-sm text-on-surface-variant truncate">{i.category}</span>
                        </div>
                        <p className="text-label-md text-on-surface line-clamp-2">{clean(i.caption)}</p>
                        <p className="flex items-center gap-1 text-label-sm text-on-surface-variant mt-1.5"><Icon name="schedule" size={13} />{fmtTime(i.scheduled_time)} · {i.format}</p>
                        <div className="mt-1.5"><StatusBadge status={i.status} /></div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
          {!c.loading && visible.length === 0 && <p className="text-body-sm text-on-surface-variant mt-3">No content matches these filters.</p>}
        </div>

        {selected && (
          <aside className="xl:col-span-5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-2 flex flex-col">
            <div className="flex items-center justify-between p-space-md border-b border-outline-variant/30">
              <div className="flex items-center gap-2">
                <h2 className="text-title-md font-semibold text-on-surface">Post Details</h2>
                <StatusBadge status={selected.status} />
              </div>
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Close details" className="p-1 rounded text-on-surface-variant hover:bg-surface-container-low"><Icon name="close" /></button>
            </div>
            <div className="p-space-md flex flex-col gap-space-md">
              <div className="flex items-center gap-3 p-3 rounded-lg border border-outline-variant/30">
                <PlatformIcon platform={selected.platform} size="md" />
                <div className="flex-1">
                  <p className="text-title-sm text-on-surface">{PLATFORM_META[selected.platform]?.label}</p>
                  <p className="text-body-sm text-on-surface-variant">{PLATFORM_META[selected.platform]?.api}</p>
                </div>
                <DataTag>Not connected</DataTag>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-lg border border-outline-variant/30">
                  <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Target schedule</p>
                  <p className="text-title-sm text-on-surface">{fmtDate(selected.scheduled_time)}</p>
                  <p className="text-body-sm text-on-surface-variant">{fmtTime(selected.scheduled_time)}</p>
                </div>
                <div className="p-3 rounded-lg border border-outline-variant/30">
                  <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Format & type</p>
                  <p className="text-title-sm text-on-surface capitalize">{selected.format}</p>
                  <p className="text-body-sm text-on-surface-variant">{selected.category}</p>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">Post copy & body</p>
                  <span className="text-label-sm text-on-surface-variant">{(editing ? draft : selected.caption).length} chars</span>
                </div>
                {editing ? (
                  <textarea aria-label="Edit caption" value={draft} onChange={(e) => setDraft(e.target.value)} rows={7} className="input resize-y" />
                ) : (
                  <p className="p-3 rounded-lg border border-outline-variant/30 text-body-md text-on-surface whitespace-pre-wrap">{clean(selected.caption)}</p>
                )}
              </div>
              <div>
                <p className="text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5">Tagged keywords</p>
                <div className="flex flex-wrap gap-1.5">
                  {hashtags(selected.caption).map((t) => <span key={t} className="px-2 py-0.5 rounded border border-outline-variant/40 text-label-sm text-on-surface">{t}</span>)}
                  {hashtags(selected.caption).length === 0 && <span className="text-body-sm text-on-surface-variant">None</span>}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-status-awaiting-bg/50 border border-status-awaiting-border">
                <p className="flex items-center gap-1.5 text-label-md text-primary-container font-semibold"><Icon name="verified_user" size={16} />AI provenance</p>
                <p className="text-body-sm text-on-surface-variant mt-1">
                  Drafted by <strong>{selected.ai_provider}</strong>{selected.ai_model ? ` (${selected.ai_model})` : ""}. Revision {selected.approval_revision}
                  {selected.approved_revision ? `, approved revision ${selected.approved_revision}` : ""}.
                </p>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-end gap-2 p-space-md border-t border-outline-variant/30">
              {editing ? (
                <>
                  <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button onClick={async () => { if (await c.saveCaption(selected.id, draft)) setEditing(false); }} loading={c.busy === selected.id}>Save</Button>
                </>
              ) : (
                <>
                  {canApprove && ["AWAITING_APPROVAL", "APPROVED"].includes(selected.status) && (
                    <Button variant="error" onClick={() => c.reject(selected.id)} disabled={c.busy !== null}>Reject</Button>
                  )}
                  {canWrite && EDITABLE_STATUSES.includes(selected.status) && <Button variant="secondary" onClick={() => setEditing(true)}>Edit Copy</Button>}
                  {canApprove && selected.status === "AWAITING_APPROVAL" && (
                    <Button onClick={() => c.approve(selected.id)} loading={c.busy === selected.id} icon={<Icon name="check" size={18} />}>Approve Post</Button>
                  )}
                  {canApprove && selected.status === "APPROVED" && (
                    <Button onClick={() => c.publish(selected.id)} loading={c.busy === selected.id} icon={<Icon name="send" size={18} />}>
                      {modes?.social_publish_mode === "mock" ? "Publish (simulated)" : "Publish"}
                    </Button>
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>
    </>
  );
}

export default function CalendarPage() {
  return (
    <DashboardLayout page="Content Calendar">
      <Calendar />
    </DashboardLayout>
  );
}
