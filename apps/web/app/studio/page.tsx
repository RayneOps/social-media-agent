"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardLayout, PageHeader, SectionHeader, useWorkspace } from "@/components/layout";
import { Badge, Button, DataTag, EmptyState, ErrorBanner, Icon, PlatformIcon, Segmented, StatusBadge, UnavailableNotice } from "@/components/ui";
import { ContentItem, OnboardingStatus, api } from "@/lib/api";
import { PLATFORMS, PLATFORM_META, fmtDateTime, hashtags } from "@/lib/format";
import { EDITABLE_STATUSES, useContent } from "@/lib/useContent";

type Tab = "all" | "draft" | "review" | "approved" | "published";
const TAB_STATUSES: Record<Tab, string[] | null> = {
  all: null,
  draft: ["DRAFT", "FAILED"],
  review: ["AWAITING_APPROVAL"],
  approved: ["APPROVED"],
  published: ["SIMULATED_PUBLISHED", "PUBLISHED"],
};
const AI_TOOLS = [
  { icon: "refresh", label: "Rewrite" },
  { icon: "compress", label: "Shorten" },
  { icon: "expand", label: "Expand" },
  { icon: "tune", label: "Change Tone" },
  { icon: "layers", label: "Variations" },
];

const clean = (s: string) => s.replace(/^\[MOCK\]\s*/, "");

function Studio() {
  const { session, modes, canWrite, canApprove, handleError } = useWorkspace();
  const c = useContent();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [preview, setPreview] = useState<string>("linkedin");
  const [drawer, setDrawer] = useState(false);
  const [brand, setBrand] = useState<OnboardingStatus | null>(null);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("item");
    if (fromUrl) setSelectedId(fromUrl);
    api<OnboardingStatus>(`/onboarding/status/${session.orgId}`).then(setBrand).catch((e) => handleError(e));
  }, [session.orgId, handleError]);

  const counts = useMemo(() => {
    const n = (s: string[]) => c.items.filter((i) => s.includes(i.status)).length;
    return { draft: n(TAB_STATUSES.draft!), review: n(TAB_STATUSES.review!), approved: n(TAB_STATUSES.approved!), published: n(TAB_STATUSES.published!) };
  }, [c.items]);

  const list = c.items.filter((i) => {
    const st = TAB_STATUSES[tab];
    if (st && !st.includes(i.status)) return false;
    if (platform !== "all" && i.platform !== platform) return false;
    if (query && !`${i.caption} ${i.category}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const selected: ContentItem | undefined = c.items.find((i) => i.id === selectedId) ?? list[0];

  useEffect(() => {
    if (selected) {
      setDraft(selected.caption);
      setPreview(selected.platform);
    }
  }, [selected?.id, selected?.caption]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = !!selected && draft !== selected.caption;
  const editable = !!selected && canWrite && EDITABLE_STATUSES.includes(selected.status);
  const tags = hashtags(draft);
  const voice = brand?.brand_guidelines?.voice_tone ?? "Not configured";

  const runGenerate = async () => {
    const ok = await c.generate();
    if (ok) {
      setDrawer(false);
      setTab("review");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={<>Studio workspace <span className="text-outline normal-case tracking-normal font-normal">· approvals enforced server-side</span></>}
        title="Content Studio"
        subtitle="Create, refine and approve content that sounds like your brand."
        actions={
          <>
            <div className="hidden xl:flex items-center gap-2">
              <Badge variant="default" size="md">Drafts {counts.draft}</Badge>
              <Badge variant="warning" size="md" dot>Awaiting Review {counts.review}</Badge>
              <Badge variant="primary" size="md">Approved {counts.approved}</Badge>
            </div>
            <Button variant="secondary" onClick={() => setTab("review")} icon={<Icon name="bolt" size={18} />}>Review Batch ({counts.review})</Button>
            {canWrite && (
              <Button variant="ai" onClick={() => setDrawer(true)} icon={<Icon name="auto_awesome" size={18} />}>Generate Drafts</Button>
            )}
          </>
        }
      />
      <ErrorBanner message={c.error} onDismiss={() => c.setError("")} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-md items-start">
        {/* Left: content list */}
        <section className="xl:col-span-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-md">
          <SectionHeader title="Your Content" right={<DataTag>{c.items.length}</DataTag>} />
          <Segmented<Tab>
            ariaLabel="Filter by status"
            value={tab}
            onChange={setTab}
            className="w-full mb-3"
            options={[
              { value: "all", label: "All" },
              { value: "draft", label: "Drafts" },
              { value: "review", label: "Review", count: counts.review },
              { value: "approved", label: "Approved" },
              { value: "published", label: "Simulated" },
            ]}
          />
          <label className="relative block mb-2">
            <span className="sr-only">Search content</span>
            <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search content…" className="input input-sm pl-9" />
          </label>
          <select aria-label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value)} className="input input-sm mb-3">
            <option value="all">All platforms</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_META[p].label}</option>)}
          </select>
          {c.loading ? (
            <p className="text-body-sm text-on-surface-variant">Loading…</p>
          ) : list.length === 0 ? (
            <EmptyState icon="edit_note" title="No content here">{c.items.length === 0 ? "Generate your first batch of drafts." : "Try another filter."}</EmptyState>
          ) : (
            <ul className="flex flex-col gap-2 max-h-[720px] overflow-y-auto pr-1">
              {list.map((i) => {
                const active = selected?.id === i.id;
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      data-testid="content-item"
                      data-status={i.status}
                      onClick={() => setSelectedId(i.id)}
                      className={`w-full text-left rounded-lg p-3 border transition-colors ${active ? "border-l-4 border-l-primary-container border-y-outline-variant/30 border-r-outline-variant/30 bg-status-awaiting-bg/50" : "border-outline-variant/30 hover:bg-surface-container-low"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-label-md text-on-surface"><PlatformIcon platform={i.platform} size="xs" />{PLATFORM_META[i.platform]?.label}</span>
                        <StatusBadge status={i.status} />
                      </div>
                      <p className="text-title-sm text-on-surface mt-2 line-clamp-2">{clean(i.caption)}</p>
                      <div className="flex items-center justify-between mt-2 text-label-sm text-on-surface-variant">
                        <span className="px-1.5 py-0.5 rounded bg-surface-container-low">{i.category}</span>
                        <span className="flex items-center gap-1"><Icon name="schedule" size={14} />{fmtDateTime(i.scheduled_time)}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Center: editor */}
        <section className="xl:col-span-5 flex flex-col gap-space-md">
          {!selected ? (
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1">
              <EmptyState icon="draft" title="Select a post to review">Pick an item from the list, or generate drafts.</EmptyState>
            </div>
          ) : (
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <PlatformIcon platform={selected.platform} size="sm" />
                <span className="text-title-sm text-on-surface">{PLATFORM_META[selected.platform]?.label}</span>
                <span className="text-outline">·</span>
                <Badge variant="default">{selected.category}</Badge>
                <StatusBadge status={selected.status} />
                <span data-testid="provider" className="ml-auto text-label-sm px-2 py-0.5 rounded border border-outline-variant/40 text-on-surface-variant">
                  AI: {selected.ai_provider}{selected.ai_model && selected.ai_provider !== "mock" ? ` (${selected.ai_model})` : ""}
                </span>
              </div>

              <div className="rounded-lg bg-surface-container-low p-3 mb-4">
                <div className="flex flex-wrap gap-2">
                  {AI_TOOLS.map((t) => (
                    <button key={t.label} type="button" disabled title="AI rewrite tools are not available yet" className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-container-lowest text-label-md text-on-surface-variant opacity-60 cursor-not-allowed">
                      <Icon name={t.icon} size={16} />{t.label}
                    </button>
                  ))}
                </div>
                <p className="flex items-center gap-1.5 text-label-sm text-on-surface-variant mt-2">
                  <Icon name="info" size={14} /> Rewrite tools need a backend endpoint that doesn't exist yet. Edit the copy directly below.
                </p>
              </div>

              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="caption" className="text-label-sm uppercase tracking-wider font-semibold text-on-surface-variant">Caption copy</label>
                <span className="text-label-sm text-on-surface-variant">Revision {selected.approval_revision}</span>
              </div>
              <textarea
                id="caption"
                aria-label="Edit caption"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                readOnly={!editable}
                rows={9}
                className="input resize-y text-body-lg leading-relaxed read-only:bg-surface-container-low/50"
              />
              <div className="flex flex-wrap gap-1.5 mt-3">
                {tags.length === 0 ? <span className="text-label-sm text-on-surface-variant">No hashtags</span> : tags.map((t) => <span key={t} className="px-2 py-0.5 rounded bg-status-awaiting-bg text-primary-container text-label-sm font-semibold">{t}</span>)}
              </div>
              <p className={`text-label-sm mt-2 ${selected.platform === "x" && draft.length > 280 ? "text-error font-semibold" : "text-on-surface-variant"}`}>
                {draft.length} / {selected.platform === "x" ? "280" : "3,000"} characters
              </p>
              {selected.approved_revision != null && selected.approved_revision !== selected.approval_revision && (
                <p className="text-body-sm text-amber-700 mt-2">This copy changed after approval and must be re-approved.</p>
              )}
              {dirty && (
                <div className="flex items-center gap-2 mt-3 p-2 rounded-lg bg-amber-50 border border-amber-200">
                  <span className="text-body-sm text-amber-800 flex-1">
                    Unsaved edits.{selected.status === "APPROVED" ? " Saving will send this post back for approval." : ""}
                  </span>
                  <Button size="sm" variant="ghost" onClick={() => setDraft(selected.caption)}>Discard</Button>
                  <Button size="sm" onClick={() => c.saveCaption(selected.id, draft)} loading={c.busy === selected.id}>Save</Button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 mt-4 p-3 rounded-lg bg-surface-container-low">
                <div><p className="text-label-sm text-on-surface-variant">Content category</p><p className="text-title-sm text-on-surface">{selected.category}</p></div>
                <div><p className="text-label-sm text-on-surface-variant">Brand voice</p><p className="text-title-sm text-on-surface truncate">{voice}</p></div>
                <div><p className="text-label-sm text-on-surface-variant">Scheduled timing</p><p className="text-title-sm text-on-surface">{fmtDateTime(selected.scheduled_time)}</p></div>
              </div>
            </div>
          )}

          {selected && (
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader icon={<Icon name="image" size={20} className="text-primary-container" />} title="Creative Assets" right={<Badge variant="default">{selected.format}</Badge>} />
              <UnavailableNotice title="Media generation isn't available yet">
                The backend attaches a stock placeholder for image and carousel formats. Uploading or generating creative assets is not supported yet.
              </UnavailableNotice>
            </div>
          )}
        </section>

        {/* Right: preview + governance */}
        <section className="xl:col-span-4 flex flex-col gap-space-md">
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader
              icon={<Icon name="visibility" size={20} className="text-on-surface-variant" />}
              title="Platform Preview"
              right={
                <Segmented
                  ariaLabel="Preview platform"
                  value={preview}
                  onChange={setPreview}
                  options={PLATFORMS.map((p) => ({ value: p as string, label: PLATFORM_META[p].short.toUpperCase() }))}
                />
              }
            />
            {selected ? (
              <div className="rounded-lg border border-outline-variant/30 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <PlatformIcon platform={preview} size="lg" />
                  <div>
                    <p className="text-title-sm text-on-surface">{brand?.business_profile?.business_name ?? "Your brand"}</p>
                    <p className="text-label-sm text-on-surface-variant">{PLATFORM_META[preview]?.label} · Scheduled</p>
                  </div>
                </div>
                <p className="text-body-md text-on-surface whitespace-pre-wrap break-words">{clean(draft)}</p>
                {preview === "x" && draft.length > 280 && <p className="text-label-sm text-error mt-2">Too long for X (280 max).</p>}
                <div className="flex justify-between mt-4 pt-3 border-t border-outline-variant/20 text-label-md text-on-surface-variant" aria-hidden="true">
                  <span className="flex items-center gap-1"><Icon name="thumb_up" size={16} />Like</span>
                  <span className="flex items-center gap-1"><Icon name="chat_bubble" size={16} />Comment</span>
                  <span className="flex items-center gap-1"><Icon name="repeat" size={16} />Repost</span>
                </div>
                <p className="text-center text-label-sm text-on-surface-variant mt-3">Preview only · not published to any live feed</p>
              </div>
            ) : (
              <p className="text-body-sm text-on-surface-variant">Select a post to preview it.</p>
            )}
          </div>

          {selected && (
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
              <SectionHeader icon={<Icon name="gavel" size={20} className="text-primary-container" />} title="Approval Governance" right={<StatusBadge status={selected.status} />} />
              <div className="flex items-start gap-2 p-3 rounded-lg bg-surface-container-low mb-4">
                <Icon name="verified_user" size={18} className="text-primary-container mt-0.5" />
                <p className="text-body-sm text-on-surface-variant">
                  Only approved content can be published. If content is edited after approval, approval is automatically invalidated.
                  {modes?.social_publish_mode === "mock" && " Publishing is currently simulated: nothing is posted to any network."}
                </p>
              </div>
              {!canApprove && <p className="text-body-sm text-on-surface-variant mb-3">Your role can't approve or publish. An Owner or Admin must review this post.</p>}
              {canApprove && selected.status === "AWAITING_APPROVAL" && (
                <Button fullWidth size="lg" onClick={() => c.approve(selected.id)} loading={c.busy === selected.id} disabled={dirty} icon={<Icon name="check_circle" size={20} />}>
                  {dirty ? "Save edits before approving" : "Approve"}
                </Button>
              )}
              {canApprove && selected.status === "APPROVED" && (
                <Button fullWidth size="lg" onClick={() => c.publish(selected.id)} loading={c.busy === selected.id} disabled={dirty} icon={<Icon name="send" size={20} />}>
                  {modes?.social_publish_mode === "mock" ? "Publish (simulated)" : "Publish"}
                </Button>
              )}
              <div className="grid grid-cols-2 gap-2 mt-2">
                {canApprove && ["AWAITING_APPROVAL", "APPROVED"].includes(selected.status) && (
                  <Button variant="error" onClick={() => c.reject(selected.id)} disabled={c.busy !== null}>Reject</Button>
                )}
                {editable && (
                  <Button variant="secondary" onClick={() => c.saveCaption(selected.id, draft)} disabled={!dirty || c.busy !== null}>Save Draft</Button>
                )}
              </div>
              {selected.error_details && <p className="text-body-sm text-error mt-3">{selected.error_details}</p>}

              <p className="text-label-sm uppercase tracking-wider font-semibold text-on-surface-variant mt-5 mb-2">Audit & activity log</p>
              <ol className="relative border-l border-outline-variant/40 ml-1.5 flex flex-col gap-3">
                {[
                  selected.published_at && { at: selected.published_at, t: selected.publish_mode === "mock" ? "Simulated publish" : "Published", s: selected.external_post_id ? `Reference ${selected.external_post_id}` : "" },
                  selected.approved_at && { at: selected.approved_at, t: "Approved", s: `Revision ${selected.approved_revision}` },
                  selected.created_at && { at: selected.created_at, t: "Generated by AI", s: `${selected.ai_provider}${selected.ai_model ? ` · ${selected.ai_model}` : ""}` },
                ]
                  .filter(Boolean)
                  .map((e) => {
                    const ev = e as { at: string; t: string; s: string };
                    return (
                      <li key={ev.t} className="ml-4">
                        <span className="absolute -left-1.5 w-3 h-3 rounded-full bg-primary-container border-2 border-surface-container-lowest" />
                        <p className="text-title-sm text-on-surface">{fmtDateTime(ev.at)} — {ev.t}</p>
                        {ev.s && <p className="text-body-sm text-on-surface-variant">{ev.s}</p>}
                      </li>
                    );
                  })}
              </ol>
            </div>
          )}
        </section>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="gen-title">
          <div className="absolute inset-0 bg-on-surface/30" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside className="relative w-full max-w-md h-full bg-surface-container-lowest shadow-level-3 flex flex-col">
            <div className="flex items-start justify-between p-space-lg border-b border-outline-variant/30">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center"><Icon name="auto_awesome" size={20} /></span>
                <div>
                  <h2 id="gen-title" className="text-title-md font-semibold text-on-surface">Generate Drafts</h2>
                  <p className="text-label-sm text-on-surface-variant">AI-assisted content batch creation</p>
                </div>
              </div>
              <button type="button" onClick={() => setDrawer(false)} aria-label="Close" className="p-1 rounded text-on-surface-variant hover:bg-surface-container-low"><Icon name="close" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-space-lg flex flex-col gap-5">
              <div>
                <p className="text-title-sm text-on-surface mb-2">Target channels</p>
                <div className="grid grid-cols-2 gap-2">
                  {PLATFORMS.map((p) => (
                    <label key={p} className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-container-low text-body-md text-on-surface">
                      <input type="checkbox" checked readOnly disabled className="accent-primary-container" />
                      {PLATFORM_META[p].label}
                    </label>
                  ))}
                </div>
                <p className="text-label-sm text-on-surface-variant mt-1.5">The current engine drafts one post for each of the four channels.</p>
              </div>
              <div>
                <p className="text-title-sm text-on-surface mb-1">Content pillar</p>
                <p className="text-body-sm text-on-surface-variant">Rotated automatically: Educational, Promotional, Brand awareness, Industry news.</p>
              </div>
              <div>
                <p className="text-title-sm text-on-surface mb-1">Brand voice</p>
                <p className="text-body-sm text-on-surface-variant">{voice} (from Brand AI)</p>
              </div>
              <div>
                <p className="text-title-sm text-on-surface mb-1">AI engine</p>
                <p className="text-body-sm text-on-surface-variant">
                  {modes?.ai.active_provider === "nvidia" ? `NVIDIA · ${modes.ai.model}` : "Mock captions (no AI call)"}. If the provider fails, nothing is saved: there is no silent fallback.
                </p>
              </div>
              <UnavailableNotice title="Custom topic, channel selection and variation count">
                Not supported by the generation endpoint yet. Every draft is created as Awaiting Approval.
              </UnavailableNotice>
            </div>
            <div className="flex items-center justify-end gap-2 p-space-lg border-t border-outline-variant/30 bg-surface-container-low">
              <Button variant="ghost" onClick={() => setDrawer(false)}>Cancel</Button>
              <Button variant="ai" onClick={runGenerate} loading={c.busy === "generate"} icon={<Icon name="auto_awesome" size={18} />}>
                {c.busy === "generate" ? "Generating…" : "Run Generation"}
              </Button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export default function StudioPage() {
  return (
    <DashboardLayout page="Content Studio">
      <Studio />
    </DashboardLayout>
  );
}
