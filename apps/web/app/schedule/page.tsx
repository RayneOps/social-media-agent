"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardLayout, PageHeader, useWorkspace } from "@/components/layout";
import { Button, DataTag, ErrorBanner, Icon, PlatformIcon, UnavailableNotice } from "@/components/ui";
import { OnboardingStatus, api, parseApiDate } from "@/lib/api";
import { PLATFORMS, PLATFORM_META } from "@/lib/format";

type Quote = {
  monthly_price: number;
  breakdown: { base_fee: number; platform_base_cost: number; post_workload_cost: number; engagement_cost: number; total_weekly_posts: number; platform_count: number };
  included_allowances: { ai_generations: number; team_seats: number; storage_gb: number };
};
type Subscription = { plan_name: string; status: string; monthly_price: number; current_period_end: string };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WINDOWS = [
  { id: "morning", label: "Morning", time: "09:00", range: "09:00 – 11:30" },
  { id: "afternoon", label: "Afternoon", time: "13:00", range: "13:00 – 15:30" },
  { id: "evening", label: "Evening", time: "18:00", range: "18:00 – 20:30" },
];
const PILLARS = [
  { id: "Educational", color: "#6d28d9" },
  { id: "Promotional", color: "#2563eb" },
  { id: "Brand awareness", color: "#059669" },
  { id: "Engagement", color: "#d97706" },
];
const FORMATS = [
  { id: "text", label: "Text & Thought Leadership", icon: "article", desc: "Analytical posts and hooks." },
  { id: "image", label: "Multi-Image & Graphics", icon: "image", desc: "Branded visual templates." },
  { id: "carousel", label: "PDF / Document Carousels", icon: "view_carousel", desc: "Slides for LinkedIn & Instagram." },
  { id: "reel_script", label: "Reel Script Frameworks", icon: "movie", desc: "Hook, pacing outline, captions." },
  { id: "story", label: "Story Sequences", icon: "amp_stories", desc: "Micro-updates for stories." },
  { id: "poll", label: "Polls & Community Prompts", icon: "ballot", desc: "Engagement prompts." },
];
const ENGAGEMENT = [
  { v: 0, label: "None", desc: "Publishing only" },
  { v: 3, label: "3 / day", desc: "Essential inbound triage" },
  { v: 5, label: "5 / day", desc: "Proactive community nurturing" },
  { v: 10, label: "10 / day", desc: "High-touch brand presence" },
];
const PRESET = {
  platforms: ["linkedin", "facebook", "instagram", "x"],
  perWeek: { linkedin: 3, facebook: 4, instagram: 3, x: 5 } as Record<string, number>,
  days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  window: "morning",
  mix: { Educational: 40, Promotional: 20, "Brand awareness": 20, Engagement: 20 } as Record<string, number>,
  formats: ["text", "image", "carousel", "reel_script", "story"],
  engagement: 5,
};

function Step({ n, title, subtitle, children }: { n: number; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
      <div className="flex items-start gap-3 mb-space-md">
        <span className="w-7 h-7 rounded-full bg-primary-container text-on-primary text-label-md font-semibold flex items-center justify-center shrink-0">{n}</span>
        <div>
          <h2 className="text-headline-sm text-on-surface">{title}</h2>
          <p className="text-body-sm text-on-surface-variant">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Configurator() {
  const { session, isOwner, handleError } = useWorkspace();
  const [platforms, setPlatforms] = useState<string[]>(PRESET.platforms);
  const [perWeek, setPerWeek] = useState<Record<string, number>>(PRESET.perWeek);
  const [days, setDays] = useState<string[]>(PRESET.days);
  const [window_, setWindow] = useState(PRESET.window);
  const [mix, setMix] = useState<Record<string, number>>(PRESET.mix);
  const [formats, setFormats] = useState<string[]>(PRESET.formats);
  const [engagement, setEngagement] = useState(PRESET.engagement);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [tz, setTz] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [checkoutMsg, setCheckoutMsg] = useState("");

  useEffect(() => {
    api<Subscription>(`/payments/subscription/${session.orgId}`).then(setSub).catch((e) => setError(handleError(e)));
    api<OnboardingStatus>(`/onboarding/status/${session.orgId}`).then((s) => setTz(s.business_profile?.time_zone ?? null)).catch(() => undefined);
  }, [session.orgId, handleError]);

  const mixTotal = Object.values(mix).reduce((a, b) => a + b, 0);
  const totalPosts = platforms.reduce((a, p) => a + (perWeek[p] ?? 0), 0);
  const time = WINDOWS.find((w) => w.id === window_)?.time ?? "09:00";

  const request = useMemo(
    () => ({
      platforms,
      schedules: platforms.map((p) => ({
        platform: p,
        posts_per_week: perWeek[p] ?? 0,
        preferred_days: days,
        preferred_times: [time],
        content_categories: Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, v / 100])),
        preferred_formats: formats,
        engagement_target: engagement,
      })),
      engagement_target_total: engagement,
    }),
    [platforms, perWeek, days, time, mix, formats, engagement]
  );

  useEffect(() => {
    if (platforms.length === 0) {
      setQuote(null);
      return;
    }
    setQuoting(true);
    const t = setTimeout(() => {
      api<Quote>("/pricing/quote", { method: "POST", auth: false, body: JSON.stringify(request) })
        .then(setQuote)
        .catch((e) => setError(handleError(e)))
        .finally(() => setQuoting(false));
    }, 300);
    return () => clearTimeout(t);
  }, [request, platforms.length, handleError]);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const loadPreset = () => {
    setPlatforms(PRESET.platforms); setPerWeek(PRESET.perWeek); setDays(PRESET.days); setWindow(PRESET.window);
    setMix(PRESET.mix); setFormats(PRESET.formats); setEngagement(PRESET.engagement);
  };
  const exportPlan = () => {
    const blob = new Blob([JSON.stringify({ ...request, quote }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rayneops-social-plan.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const checkout = async () => {
    setError("");
    setCheckoutMsg("");
    try {
      const r = await api<{ note: string; reference: string }>(`/payments/checkout/${session.orgId}`, { method: "POST", body: JSON.stringify({ plan_name: "Custom Workload" }) });
      setCheckoutMsg(`Mock checkout ${r.reference}: ${r.note}`);
    } catch (e) {
      setError(handleError(e));
    }
  };

  // Simple client-side preview of how posts would spread over active days (not saved anywhere).
  const preview = useMemo(() => {
    const slots: Record<string, string[]> = Object.fromEntries(days.map((d) => [d, []]));
    let k = 0;
    platforms.forEach((p) => {
      for (let n = 0; n < (perWeek[p] ?? 0); n++) {
        const d = days[(k++) % Math.max(days.length, 1)];
        if (d) slots[d].push(p);
      }
    });
    return slots;
  }, [days, platforms, perWeek]);

  const checks = [
    { ok: platforms.length > 0, text: `${platforms.length} channel${platforms.length === 1 ? "" : "s"} selected` },
    { ok: days.length > 0, text: `${days.length} active day${days.length === 1 ? "" : "s"}` },
    { ok: mixTotal === 100, text: `Content mix totals ${mixTotal}%` },
    { ok: formats.length > 0, text: `${formats.length} formats enabled` },
  ];

  return (
    <>
      <PageHeader
        eyebrow={<span className="normal-case tracking-normal text-on-surface-variant font-normal">Workspace / Posting Schedule & Configurator</span>}
        title="Build your social media plan."
        subtitle="Choose where to post, how often to publish and what your AI team should create. Pricing is calculated live by the API."
        actions={
          <>
            <Button variant="secondary" onClick={loadPreset} icon={<Icon name="history" size={18} />}>Load Preset</Button>
            <Button variant="secondary" onClick={exportPlan} icon={<Icon name="ios_share" size={18} />}>Export Plan</Button>
          </>
        }
      />
      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
        <div className="xl:col-span-8 flex flex-col gap-space-lg">
          <Step n={1} title="Where should your brand show up?" subtitle="Choose the channels your AI team plans for.">
            <div className="grid sm:grid-cols-2 gap-space-sm">
              {PLATFORMS.map((p) => (
                <label key={p} className={`rounded-lg border p-3 cursor-pointer transition-colors ${platforms.includes(p) ? "border-primary-container bg-status-awaiting-bg/40" : "border-outline-variant/40"}`}>
                  <div className="flex items-center gap-2">
                    <PlatformIcon platform={p} size="md" />
                    <span className="flex-1 text-title-sm text-on-surface">{PLATFORM_META[p].label}</span>
                    <input type="checkbox" checked={platforms.includes(p)} onChange={() => toggle(platforms, setPlatforms, p)} className="w-4 h-4 accent-primary-container" />
                  </div>
                  <p className="flex items-center gap-1.5 text-label-sm text-on-surface-variant mt-2"><span className="w-1.5 h-1.5 rounded-full bg-outline-variant" />Not connected · publishing simulated</p>
                </label>
              ))}
            </div>
          </Step>

          <Step n={2} title="How often should your AI team post?" subtitle="Weekly posts per channel.">
            <div className="grid sm:grid-cols-2 gap-space-sm">
              {platforms.map((p) => (
                <div key={p} className="rounded-lg bg-surface-container-low p-3">
                  <p className="text-title-sm text-on-surface mb-2">{PLATFORM_META[p].label}</p>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label={`Fewer ${PLATFORM_META[p].label} posts`} onClick={() => setPerWeek({ ...perWeek, [p]: Math.max(0, (perWeek[p] ?? 0) - 1) })} className="w-8 h-8 rounded-md bg-surface-container-lowest border border-outline-variant/40"><Icon name="remove" size={18} /></button>
                    <span className="w-8 text-center text-headline-sm tabular-nums">{perWeek[p] ?? 0}</span>
                    <button type="button" aria-label={`More ${PLATFORM_META[p].label} posts`} onClick={() => setPerWeek({ ...perWeek, [p]: Math.min(21, (perWeek[p] ?? 0) + 1) })} className="w-8 h-8 rounded-md bg-surface-container-lowest border border-outline-variant/40"><Icon name="add" size={18} /></button>
                    <span className="text-body-sm text-on-surface-variant">posts / week</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 mt-space-sm p-3 rounded-lg bg-status-awaiting-bg/50 border border-status-awaiting-border">
              <Icon name="calendar_view_week" className="text-primary-container" />
              <p className="text-title-sm text-on-surface flex-1">Total: {totalPosts} posts per week <span className="text-body-sm text-on-surface-variant">(~{Math.round(totalPosts * 4.33)} / month)</span></p>
            </div>
          </Step>

          <Step n={3} title="When should content be published?" subtitle="Default active publishing windows.">
            <p className="text-label-sm uppercase tracking-wider text-on-surface-variant mb-2">Active operating days</p>
            <div className="grid grid-cols-7 gap-1.5 mb-4">
              {DAYS.map((d) => (
                <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => toggle(days, setDays, d)} className={`py-2 rounded-md text-label-md ${days.includes(d) ? "bg-primary-container text-on-primary" : "bg-surface-container-low text-on-surface-variant"}`}>
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
            <p className="text-label-sm uppercase tracking-wider text-on-surface-variant mb-2">Dispatch window</p>
            <div className="grid sm:grid-cols-3 gap-2 mb-4">
              {WINDOWS.map((w) => (
                <label key={w.id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer ${window_ === w.id ? "border-primary-container bg-status-awaiting-bg/40" : "border-outline-variant/40"}`}>
                  <span><span className="block text-title-sm text-on-surface">{w.label}</span><span className="text-label-sm text-on-surface-variant">{w.range}</span></span>
                  <input type="radio" name="window" checked={window_ === w.id} onChange={() => setWindow(w.id)} className="accent-primary-container" />
                </label>
              ))}
            </div>
            <p className="flex items-center gap-2 text-body-sm text-on-surface-variant p-3 rounded-lg bg-surface-container-low">
              <Icon name="public" size={18} /> Time zone: <strong className="text-on-surface">{tz ?? "set in Brand AI"}</strong>
            </p>
          </Step>

          <Step n={4} title="What should your content focus on?" subtitle="Balance your editorial mix. Total must equal 100%.">
            <div className="flex h-2 rounded-full overflow-hidden mb-3" aria-hidden="true">
              {PILLARS.map((p) => <span key={p.id} style={{ width: `${mix[p.id] ?? 0}%`, backgroundColor: p.color }} />)}
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
              {PILLARS.map((p) => (
                <label key={p.id} className="block">
                  <span className="flex justify-between text-title-sm text-on-surface mb-1"><span>{p.id}</span><span className="tabular-nums">{mix[p.id] ?? 0}%</span></span>
                  <input type="range" min={0} max={100} step={5} value={mix[p.id] ?? 0} onChange={(e) => setMix({ ...mix, [p.id]: Number(e.target.value) })} className="w-full" style={{ accentColor: p.color }} />
                </label>
              ))}
            </div>
            <p className={`flex items-center gap-2 mt-3 p-3 rounded-lg text-body-sm ${mixTotal === 100 ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
              <Icon name={mixTotal === 100 ? "check_circle" : "warning"} size={18} />
              Total: {mixTotal}% {mixTotal === 100 ? "· mix is balanced" : "· adjust to 100%"}
            </p>
          </Step>

          <Step n={5} title="What should your AI create?" subtitle="Formats your AI team prepares for review.">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-space-sm">
              {FORMATS.map((f) => (
                <label key={f.id} className={`rounded-lg border p-3 cursor-pointer ${formats.includes(f.id) ? "border-primary-container bg-status-awaiting-bg/40" : "border-outline-variant/40"}`}>
                  <div className="flex items-start justify-between">
                    <Icon name={f.icon} className="text-primary-container" />
                    <input type="checkbox" checked={formats.includes(f.id)} onChange={() => toggle(formats, setFormats, f.id)} className="w-4 h-4 accent-primary-container" />
                  </div>
                  <p className="text-title-sm text-on-surface mt-2">{f.label}</p>
                  <p className="text-body-sm text-on-surface-variant">{f.desc}</p>
                </label>
              ))}
            </div>
            <p className="text-label-sm text-on-surface-variant mt-2">The current generator produces text, image and carousel drafts. Other formats only affect the quote.</p>
          </Step>

          <Step n={6} title="Would you like help engaging with your audience?" subtitle="Drafted replies for your approval. Nothing is posted automatically.">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-sm">
              {ENGAGEMENT.map((e) => (
                <label key={e.v} className={`rounded-lg border p-3 cursor-pointer ${engagement === e.v ? "border-primary-container bg-status-awaiting-bg/40" : "border-outline-variant/40"}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-title-sm text-on-surface">{e.label}</span>
                    <input type="radio" name="engagement" checked={engagement === e.v} onChange={() => setEngagement(e.v)} className="accent-primary-container" />
                  </div>
                  <p className="text-body-sm text-on-surface-variant mt-1">{e.desc}</p>
                </label>
              ))}
            </div>
          </Step>
        </div>

        <aside className="xl:col-span-4 flex flex-col gap-space-md xl:sticky xl:top-20">
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-2 p-space-lg">
            <div className="flex items-center justify-between">
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Configured package</p>
              <DataTag tone="live">{quoting ? "Calculating…" : "Live estimate"}</DataTag>
            </div>
            <h2 className="text-headline-sm text-on-surface mt-1">Custom Workload Plan</h2>
            <div className="inline-flex p-1 rounded-lg bg-surface-container-low text-label-md mt-3 mb-4">
              <span className="px-3 py-1 rounded-md bg-surface-container-lowest shadow-sm font-semibold">Monthly</span>
              <span className="px-3 py-1 text-outline cursor-not-allowed" title="Annual billing is not available yet">Annually</span>
            </div>
            {quote ? (
              <>
                <dl className="flex flex-col gap-2 text-body-sm">
                  {[
                    ["Base platform fee", quote.breakdown.base_fee],
                    [`Channels (${quote.breakdown.platform_count})`, quote.breakdown.platform_base_cost],
                    [`Publishing workload (${quote.breakdown.total_weekly_posts} posts/wk)`, quote.breakdown.post_workload_cost],
                    ["Community reply staging", quote.breakdown.engagement_cost],
                  ].map(([k, v]) => (
                    <div key={k as string} className="flex justify-between"><dt className="text-on-surface-variant">{k}</dt><dd className="text-on-surface tabular-nums">${(v as number).toFixed(2)}</dd></div>
                  ))}
                  <div className="flex justify-between"><dt className="text-on-surface-variant">AI generations included</dt><dd className="text-on-surface">{quote.included_allowances.ai_generations}/wk</dd></div>
                </dl>
                <div className="flex items-end justify-between mt-4 pt-4 border-t border-outline-variant/30">
                  <div>
                    <p className="text-title-sm text-on-surface">Total estimated plan</p>
                    <p className="text-label-sm text-on-surface-variant">Billed monthly</p>
                  </div>
                  <p className="text-headline-lg text-primary-container tabular-nums">${quote.monthly_price.toFixed(0)}<span className="text-body-sm text-on-surface-variant"> / month</span></p>
                </div>
              </>
            ) : (
              <p className="text-body-sm text-on-surface-variant">Select at least one channel to get a quote.</p>
            )}
            {isOwner ? (
              <Button fullWidth className="mt-4" onClick={checkout} disabled={!quote || mixTotal !== 100} icon={<Icon name="arrow_forward" size={18} />} iconPosition="right">Review Plan & Proceed</Button>
            ) : (
              <p className="text-body-sm text-on-surface-variant mt-4">Only the workspace owner can start checkout.</p>
            )}
            <Button fullWidth variant="secondary" className="mt-2" disabled title="Posting schedules can't be saved yet: no endpoint">Save Configuration Draft</Button>
            {checkoutMsg && <p role="status" className="text-body-sm text-emerald-800 bg-emerald-50 rounded-lg p-2 mt-3">{checkoutMsg}</p>}
            <p className="text-label-sm text-on-surface-variant mt-3 text-center">Payments run in mock mode: no charge is made and your plan doesn&apos;t change. External platform API fees may apply later.</p>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-md">
            <p className="text-label-sm uppercase tracking-wider text-on-surface-variant mb-2">Current subscription</p>
            {sub ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-title-sm text-on-surface">{sub.plan_name}</p>
                  <p className="text-body-sm text-on-surface-variant">Until {parseApiDate(sub.current_period_end)?.toLocaleDateString() ?? "—"}</p>
                </div>
                <DataTag>{sub.status}</DataTag>
              </div>
            ) : (
              <p className="text-body-sm text-on-surface-variant">Loading…</p>
            )}
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-md">
            <div className="flex items-center justify-between mb-2">
              <p className="text-title-sm text-on-surface">Weekly Cadence Preview</p>
              <DataTag>Preview · not saved</DataTag>
            </div>
            <ul className="flex flex-col gap-1">
              {DAYS.map((d) => (
                <li key={d} className="flex items-center gap-2 text-body-sm">
                  <span className="w-9 text-on-surface-variant">{d.slice(0, 3)}</span>
                  <span className="flex flex-wrap gap-1">
                    {(preview[d] ?? []).length === 0 ? <span className="text-outline">—</span> : preview[d].map((p, k) => <PlatformIcon key={k} platform={p} size="xs" />)}
                  </span>
                  {(preview[d] ?? []).length > 0 && <span className="ml-auto text-label-sm text-on-surface-variant">{time}</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-md">
            <p className="text-label-sm uppercase tracking-wider text-on-surface-variant mb-2">Validation & integrity</p>
            <ul className="flex flex-col gap-1.5">
              {checks.map((ch) => (
                <li key={ch.text} className="flex items-center gap-2 text-body-sm text-on-surface">
                  <Icon name={ch.ok ? "check_circle" : "error"} size={18} className={ch.ok ? "text-emerald-600" : "text-amber-600"} />{ch.text}
                </li>
              ))}
            </ul>
            <UnavailableNotice className="mt-3" icon="link_off" title="No channels connected">Scheduled dispatch stays simulated until social OAuth is implemented.</UnavailableNotice>
          </section>
        </aside>
      </div>
    </>
  );
}

export default function SchedulePage() {
  return (
    <DashboardLayout page="Posting Schedule">
      <Configurator />
    </DashboardLayout>
  );
}
