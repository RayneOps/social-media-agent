"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DashboardLayout, PageHeader, SectionHeader, useWorkspace } from "@/components/layout";
import { Button, DataTag, ErrorBanner, Icon, PlatformIcon, Segmented, UnavailableNotice } from "@/components/ui";
import { ContentItem, OnboardingStatus, api } from "@/lib/api";
import { PLATFORMS, PLATFORM_META } from "@/lib/format";

const EMPTY_PROFILE = {
  business_name: "", industry: "", description: "", website: "", country: "", time_zone: "",
  target_audience: "", products_and_services: "", business_goals: "",
};
const EMPTY_BRAND = {
  voice_tone: "Professional", preferred_tone_description: "", words_to_avoid: "", preferred_hashtags: "",
  brand_terminology: "", topics_to_avoid: "",
};
const TONES = ["Professional", "Friendly", "Educational", "Bold", "Warm", "Playful", "Authoritative"];
type KnowledgeTab = "identity" | "audience" | "products" | "goals";

const blankToNull = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.trim() === "" ? null : v]));
const fill = <T extends Record<string, string>>(base: T, src: Record<string, string | null> | null) =>
  src ? ({ ...base, ...Object.fromEntries(Object.entries(src).filter(([k]) => k in base).map(([k, v]) => [k, v ?? ""])) } as T) : base;

function Field({ id, label, value, onChange, required, textarea, placeholder, disabled }: {
  id: string; label: string; value: string; onChange: (v: string) => void; required?: boolean; textarea?: boolean; placeholder?: string; disabled?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-label-sm uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
        {label}{required && " *"}
      </label>
      {textarea ? (
        <textarea id={id} value={value} required={required} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} rows={3} className="input resize-y" />
      ) : (
        <input id={id} value={value} required={required} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="input" />
      )}
    </div>
  );
}

function BrandStudio() {
  const router = useRouter();
  const { session, canWrite, handleError } = useWorkspace();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [brand, setBrand] = useState(EMPTY_BRAND);
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [kTab, setKTab] = useState<KnowledgeTab>("identity");
  const [previewPlatform, setPreviewPlatform] = useState<string>("linkedin");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [doc, setDoc] = useState({ title: "", content: "" });
  const [docs, setDocs] = useState<{ id: string; title: string }[]>([]);

  const orgId = session.orgId;
  useEffect(() => {
    api<OnboardingStatus>(`/onboarding/status/${orgId}`)
      .then((st) => {
        setStatus(st);
        setProfile((p) => fill(p, st.business_profile));
        setBrand((b) => fill(b, st.brand_guidelines));
      })
      .catch((e) => setError(handleError(e)));
    api<ContentItem[]>(`/calendar/items/${orgId}`).then(setItems).catch(() => undefined);
  }, [orgId, handleError]);

  const setP = (k: keyof typeof EMPTY_PROFILE) => (v: string) => setProfile({ ...profile, [k]: v });
  const setB = (k: keyof typeof EMPTY_BRAND) => (v: string) => setBrand({ ...brand, [k]: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.description.trim()) {
      // validated here, not with `required`: the field can sit in a hidden tab, which browsers can't focus
      setKTab("identity");
      setError("Describe what the business does (Structured Brand Knowledge → Identity).");
      return;
    }
    setBusy(true);
    setError("");
    setSaved("");
    const firstSetup = !status?.business_profile_complete;
    try {
      await api(`/onboarding/business-profile/${orgId}`, { method: "POST", body: JSON.stringify(blankToNull(profile)) });
      await api(`/onboarding/brand-guidelines/${orgId}`, { method: "POST", body: JSON.stringify(blankToNull(brand)) });
      if (firstSetup) {
        router.push("/dashboard");
        return;
      }
      setStatus(await api<OnboardingStatus>(`/onboarding/status/${orgId}`));
      setSaved("Brand profile saved. New drafts will use it.");
    } catch (err) {
      setError(handleError(err));
    } finally {
      setBusy(false);
    }
  };

  const addDoc = async () => {
    setError("");
    try {
      const r = await api<{ document_id: string }>(`/onboarding/knowledge/${orgId}`, {
        method: "POST",
        body: JSON.stringify({ title: doc.title, file_type: "manual", content: doc.content }),
      });
      setDocs((d) => [{ id: r.document_id, title: doc.title }, ...d]);
      setDoc({ title: "", content: "" });
    } catch (err) {
      setError(handleError(err));
    }
  };

  const checklist = [
    { label: "Business profile completed", done: !!status?.business_profile_complete },
    { label: "Audience defined", done: !!profile.target_audience.trim() },
    { label: "Products described", done: !!profile.products_and_services.trim() },
    { label: "Voice configured", done: !!status?.brand_guidelines_complete },
    { label: "Content rules set (words or topics to avoid)", done: !!(brand.words_to_avoid.trim() || brand.topics_to_avoid.trim()) },
    { label: "Business goals stated", done: !!profile.business_goals.trim() },
  ];
  const done = checklist.filter((c) => c.done).length;
  const latest = items.filter((i) => i.platform === previewPlatform).sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0];

  const knowledgeFields: Record<KnowledgeTab, { id: keyof typeof EMPTY_PROFILE; label: string; required?: boolean }> = {
    identity: { id: "description", label: "What does the business do?" },
    audience: { id: "target_audience", label: "Target audience" },
    products: { id: "products_and_services", label: "Products and services" },
    goals: { id: "business_goals", label: "Business goals" },
  };

  return (
    <form onSubmit={submit}>
      <PageHeader
        eyebrow={<><span className="px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed">Brand AI Studio</span></>}
        title="Teach your AI your brand."
        subtitle="The more your team understands your business, the better your content reflects it."
        actions={<Button variant="ai" href="#brand-preview" icon={<Icon name="play_circle" size={18} />}>Preview Brand Voice</Button>}
      />
      <ErrorBanner message={error} onDismiss={() => setError("")} />
      {saved && <p role="status" className="mb-space-md p-3 rounded-lg bg-emerald-50 text-emerald-800 text-body-md">{saved}</p>}
      {!canWrite && <UnavailableNotice className="mb-space-md" title="Read-only">Your role can view the brand profile but not change it.</UnavailableNotice>}

      <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg mb-space-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-space-md">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-xl bg-secondary-fixed text-primary-container flex items-center justify-center"><Icon name="storefront" size={26} /></span>
            <div>
              <p className="text-headline-sm text-on-surface">{profile.business_name || "Your business"}</p>
              <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
                Brand setup: {done} of 6 sections completed
                <span className="flex gap-1" aria-hidden="true">
                  {checklist.map((c, k) => <span key={k} className={`w-4 h-1.5 rounded-full ${c.done ? "bg-primary-container" : "bg-surface-container-high"}`} />)}
                </span>
              </div>
            </div>
          </div>
          <Button variant="secondary" href="#profile-form" icon={<Icon name="edit" size={16} />} size="sm">Edit Profile</Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {[
            ["Industry", profile.industry],
            ["Target audience", profile.target_audience],
            ["Primary market", profile.country],
            ["Preferred tone", brand.voice_tone],
            ["Primary goal", profile.business_goals],
          ].map(([k, v]) => (
            <div key={k} className="p-3 rounded-lg bg-surface-container-low">
              <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{k}</p>
              <p className="text-title-sm text-on-surface line-clamp-2">{v || "—"}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
        <div className="xl:col-span-7 flex flex-col gap-space-lg">
          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Train Your Brand AI" subtitle="Tell your AI about your business in your own words." right={<DataTag>Not available yet</DataTag>} />
            <div className="rounded-lg bg-surface-container-low p-4 flex flex-col gap-3">
              <div className="flex gap-2 items-start">
                <span className="w-7 h-7 rounded-md bg-primary-container text-on-primary flex items-center justify-center shrink-0"><Icon name="auto_awesome" size={16} /></span>
                <p className="rounded-lg bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface">
                  Conversational brand training isn't connected to a backend yet. Use the structured fields below. They are what the AI receives today.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3 p-2 rounded-lg bg-surface-container-low opacity-60">
              <Icon name="attach_file" size={18} className="text-on-surface-variant" />
              <input disabled aria-label="Tell your AI more about your brand (not available)" placeholder="Tell your AI more about your brand…" className="flex-1 bg-transparent text-body-md outline-none cursor-not-allowed" />
              <span className="w-8 h-8 rounded-md bg-primary-container/50 text-on-primary flex items-center justify-center"><Icon name="send" size={16} /></span>
            </div>
          </section>

          <section id="profile-form" className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg scroll-mt-20">
            <SectionHeader title="Structured Brand Knowledge" subtitle="Sent to the AI with every generation request." />
            <fieldset disabled={!canWrite} className="grid sm:grid-cols-2 gap-4 mb-5">
              <legend className="sr-only">Business profile</legend>
              <Field id="business_name" label="Business name" value={profile.business_name} onChange={setP("business_name")} required />
              <Field id="industry" label="Industry" value={profile.industry} onChange={setP("industry")} required />
              <Field id="country" label="Country" value={profile.country} onChange={setP("country")} required />
              <Field id="time_zone" label="Time zone (e.g. Africa/Lagos)" value={profile.time_zone} onChange={setP("time_zone")} required />
              <Field id="website" label="Website" value={profile.website} onChange={setP("website")} />
            </fieldset>
            <Segmented<KnowledgeTab>
              ariaLabel="Knowledge section"
              value={kTab}
              onChange={setKTab}
              className="mb-3"
              options={[
                { value: "identity", label: "Identity" },
                { value: "audience", label: "Audience" },
                { value: "products", label: "Products" },
                { value: "goals", label: "Goals" },
              ]}
            />
            <fieldset disabled={!canWrite} className="rounded-lg bg-surface-container-low p-4">
              {(Object.keys(knowledgeFields) as KnowledgeTab[]).map((t) => {
                const f = knowledgeFields[t];
                return (
                  <div key={t} hidden={t !== kTab}>
                    <Field id={f.id} label={f.label} value={profile[f.id]} onChange={setP(f.id)} required={f.required} textarea />
                  </div>
                );
              })}
            </fieldset>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Add Brand Materials" subtitle="Paste brand guidelines, FAQs or past posts. Saved to your workspace knowledge base." />
            <div className="rounded-lg border-2 border-dashed border-outline-variant/50 p-5 text-center opacity-70 mb-4">
              <Icon name="cloud_upload" size={28} className="text-primary-container" />
              <p className="text-title-sm text-on-surface mt-1">File upload isn&apos;t available yet</p>
              <p className="text-body-sm text-on-surface-variant">PDF/DOCX extraction is not implemented. Paste text instead.</p>
            </div>
            <fieldset disabled={!canWrite} className="flex flex-col gap-3">
              <Field id="doc_title" label="Material title" value={doc.title} onChange={(v) => setDoc({ ...doc, title: v })} placeholder="e.g. Brand guide summary" />
              <Field id="doc_content" label="Content" value={doc.content} onChange={(v) => setDoc({ ...doc, content: v })} textarea placeholder="Paste text here…" />
              <div className="flex justify-end">
                <Button type="button" variant="secondary" onClick={addDoc} disabled={!doc.title.trim() || !doc.content.trim()} icon={<Icon name="add" size={18} />}>Add to knowledge base</Button>
              </div>
            </fieldset>
            {docs.map((d) => (
              <div key={d.id} className="flex items-center gap-3 p-3 mt-3 rounded-lg bg-surface-container-low">
                <Icon name="description" className="text-primary-container" />
                <span className="flex-1 text-title-sm text-on-surface truncate">{d.title}</span>
                <DataTag tone="live">Saved</DataTag>
              </div>
            ))}
            <p className="text-label-sm text-on-surface-variant mt-3">Note: saved materials are stored, but the generator does not read them yet. It uses the profile and voice fields.</p>
          </section>
        </div>

        <div className="xl:col-span-5 flex flex-col gap-space-lg">
          <section id="brand-preview" className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg scroll-mt-20">
            <SectionHeader title="See How Your Brand Sounds" right={<Icon name="auto_awesome" className="text-primary-container" />} />
            <Segmented
              ariaLabel="Preview platform"
              value={previewPlatform}
              onChange={setPreviewPlatform}
              className="mb-3"
              options={PLATFORMS.map((p) => ({ value: p as string, label: PLATFORM_META[p].label }))}
            />
            <div className="rounded-lg bg-surface-container-low p-4">
              {latest ? (
                <>
                  <div className="flex items-center gap-2 mb-2">
                    <PlatformIcon platform={latest.platform} size="sm" />
                    <span className="text-title-sm text-on-surface">{profile.business_name || "Your brand"}</span>
                    <span className="ml-auto"><DataTag>{latest.category}</DataTag></span>
                  </div>
                  <p className="p-3 rounded-lg bg-surface-container-lowest text-body-md text-on-surface whitespace-pre-wrap">{latest.caption.replace(/^\[MOCK\]\s*/, "")}</p>
                  <p className="text-label-sm text-on-surface-variant mt-2">Latest real draft · AI: {latest.ai_provider}</p>
                </>
              ) : (
                <p className="text-body-sm text-on-surface-variant">No {PLATFORM_META[previewPlatform]?.label} draft yet. Save your profile, then generate drafts in the Content Studio.</p>
              )}
              <div className="flex justify-end mt-3">
                <Button size="sm" variant="secondary" href="/studio" icon={<Icon name="refresh" size={16} />}>Generate in Studio</Button>
              </div>
            </div>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Brand Voice Configuration" />
            <fieldset disabled={!canWrite} className="flex flex-col gap-4">
              <div>
                <label htmlFor="voice_tone" className="block text-label-sm uppercase tracking-wider font-semibold text-on-surface-variant mb-1">Voice tone</label>
                <select id="voice_tone" value={brand.voice_tone} onChange={(e) => setB("voice_tone")(e.target.value)} className="input">
                  {Array.from(new Set([...TONES, brand.voice_tone])).map((t) => <option key={t}>{t}</option>)}
                </select>
                <div className="flex flex-wrap gap-1.5 mt-2" aria-hidden="true">
                  {TONES.slice(0, 5).map((t) => (
                    <button key={t} type="button" tabIndex={-1} onClick={() => setB("voice_tone")(t)} className={`px-2.5 py-1 rounded-md text-label-md ${brand.voice_tone === t ? "bg-primary-container text-on-primary" : "bg-surface-container-low text-on-surface-variant"}`}>{t}</button>
                  ))}
                </div>
              </div>
              <Field id="preferred_tone_description" label="Tone description" value={brand.preferred_tone_description} onChange={setB("preferred_tone_description")} textarea placeholder="e.g. Clear, reassuring, never salesy" />
              <Field id="words_to_avoid" label="Words to avoid" value={brand.words_to_avoid} onChange={setB("words_to_avoid")} placeholder="Comma separated" />
              <Field id="topics_to_avoid" label="Topics to avoid" value={brand.topics_to_avoid} onChange={setB("topics_to_avoid")} placeholder="Comma separated" />
              <Field id="preferred_hashtags" label="Preferred hashtags" value={brand.preferred_hashtags} onChange={setB("preferred_hashtags")} placeholder="#Solar #CleanEnergy" />
              <Field id="brand_terminology" label="Brand terminology" value={brand.brand_terminology} onChange={setB("brand_terminology")} placeholder="Product names, preferred phrasing" />
            </fieldset>
            <p className="text-label-sm text-on-surface-variant mt-3">Writing length, emoji usage and language preferences are not stored by the backend yet.</p>
          </section>

          <section className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-1 p-space-lg">
            <SectionHeader title="Brand Readiness Checklist" right={<span className="text-label-sm text-on-surface-variant">{done} of 6 complete</span>} />
            <ul className="flex flex-col gap-2.5">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-body-md text-on-surface">
                  <Icon name={c.done ? "check_circle" : "radio_button_unchecked"} size={20} className={c.done ? "text-primary-container" : "text-outline"} />
                  {c.label}
                </li>
              ))}
            </ul>
            <p className="text-label-sm text-on-surface-variant mt-3">Checklist items reflect fields saved for this workspace.</p>
          </section>
        </div>
      </div>

      {canWrite && (
        <div className="sticky bottom-0 mt-space-lg -mx-space-md lg:-mx-space-lg px-space-md lg:px-space-lg py-3 bg-surface/90 backdrop-blur border-t border-outline-variant/30 flex items-center justify-end gap-3">
          <span className="text-body-sm text-on-surface-variant hidden sm:inline">Your changes are reviewed in every draft before anything is published.</span>
          <Button type="submit" loading={busy}>{busy ? "Saving…" : "Save and continue"}</Button>
        </div>
      )}
    </form>
  );
}

export default function OnboardingPage() {
  return (
    <DashboardLayout page="Brand AI">
      <BrandStudio />
    </DashboardLayout>
  );
}
