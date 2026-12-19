"use client";

import Link from "next/link";
import { Logo } from "@/components/layout/Sidebar";
import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

const NAV = [
  ["Product", "#product"],
  ["How It Works", "#how-it-works"],
  ["Features", "#features"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
];

const STEPS = [
  { icon: "school", title: "Teach your AI", desc: "Share your business, audience and brand voice." },
  { icon: "calendar_month", title: "Set your schedule", desc: "Choose platforms, content types and weekly posting frequency." },
  { icon: "rate_review", title: "Review your content", desc: "Edit and approve AI-generated posts before publishing." },
  { icon: "insights", title: "Publish and learn", desc: "Schedule approved posts and track available performance metrics." },
];

const TEAM = [
  { icon: "account_tree", name: "Strategy Director", desc: "Narrative arcs & pillar distribution aligned to your goals.", live: false },
  { icon: "travel_explore", name: "Research Analyst", desc: "Industry topic discovery & positioning signals.", live: false },
  { icon: "edit_note", name: "Content Writer", desc: "Platform-native copy in your configured brand voice.", live: true },
  { icon: "palette", name: "Creative Director", desc: "Visual framing, aspect ratios & carousel storyboards.", live: false },
  { icon: "send", name: "Publishing Manager", desc: "Queue timing, approval gates & platform formatting.", live: true },
  { icon: "forum", name: "Community Manager", desc: "Drafts reply suggestions for your team's review.", live: false },
  { icon: "monitoring", name: "Growth Analyst", desc: "Engagement insights & cadence optimisation.", live: false },
];

const TRUST = [
  { icon: "verified_user", title: "Approval before publishing", desc: "No surprises. Every draft waits until an authorised team member reviews and signs off, and any edit after approval requires a fresh sign-off." },
  { icon: "key", title: "Official account connections", desc: "Connections will use each platform's official OAuth. RayneOps never asks for social passwords. (In development.)" },
  { icon: "history", title: "Clear publishing history", desc: "Every draft records which AI engine wrote it, each revision, and who approved it." },
];

const FAQS = [
  { q: "Can I review posts before publishing?", a: "Yes. Nothing is published without explicit approval from an Owner or Admin, and editing an approved post sends it back for review." },
  { q: "Which platforms are supported?", a: "RayneOps Social plans content for LinkedIn, Facebook, Instagram and X. Direct publishing through each platform's official API is in development; available features will depend on platform permissions and account type." },
  { q: "Can the AI learn my writing style?", a: "You configure your business profile, audience, tone, words and topics to avoid, and preferred hashtags. Every draft is generated from that brand profile." },
  { q: "Can I change my weekly schedule?", a: "Yes. Configure channels, weekly volume, active days and content mix in the posting schedule configurator." },
  { q: "Does the AI automatically comment on other people's posts?", a: "No. RayneOps does not perform automated engagement. It can prepare reply suggestions, but nothing is posted without a person approving it." },
  { q: "How is my subscription calculated?", a: "Pricing scales with your workload: the number of channels, weekly post volume and community reply volume. The configurator shows a live quote." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <header className="sticky top-0 z-40 bg-surface-container-lowest/80 backdrop-blur-xl border-b border-outline-variant/20">
        <div className="max-w-[1200px] mx-auto px-gutter h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="RayneOps Social home"><Logo /></Link>
          <nav className="hidden md:flex items-center gap-6 text-label-md text-on-surface-variant" aria-label="Primary">
            {NAV.map(([label, href]) => <a key={href} href={href} className="hover:text-on-surface transition-colors">{label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonClasses("ghost", "sm")}>Log in</Link>
            <Link href="/signup" className={buttonClasses("primary", "sm")}>Get Started</Link>
          </div>
        </div>
      </header>

      <section id="product" className="max-w-[1200px] mx-auto px-gutter py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant/30 mb-6">
              <span className="w-2 h-2 rounded-full bg-primary-container" />
              <span className="text-label-sm text-primary-container uppercase tracking-wider font-semibold">Your AI social media team</span>
            </span>
            <h1 className="text-headline-xl-mobile md:text-headline-xl text-on-surface max-w-xl">Your brand has a story. Let your AI team tell it.</h1>
            <p className="text-body-lg text-on-surface-variant max-w-xl mt-6">
              Plan, create and schedule social content across LinkedIn, Instagram, Facebook and X. Train your AI on your business, review every post and stay in control.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link href="/signup" className={buttonClasses("primary", "lg", "shadow-md")}>Build Your AI Team <Icon name="arrow_forward" size={20} /></Link>
              <a href="#how-it-works" className={buttonClasses("secondary", "lg")}><Icon name="play_circle" size={20} /> See How It Works</a>
            </div>
            <p className="flex items-center gap-2 mt-6 text-label-sm uppercase tracking-wider text-on-surface-variant">
              <Icon name="verified" size={16} className="text-secondary" /> Your brand voice. Your approval. Your accounts.
            </p>
          </div>

          <div className="lg:col-span-6 relative" aria-hidden="true">
            <div className="absolute -inset-4 bg-gradient-to-tr from-primary/10 via-secondary/10 to-transparent rounded-3xl blur-2xl -z-10" />
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-3 p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="flex items-center gap-2 text-title-sm"><PlatformIcon platform="linkedin" size="sm" /> LinkedIn · Educational</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-label-sm">Awaiting Approval</span>
              </div>
              <p className="text-title-md text-on-surface mb-2">Product announcement draft</p>
              <p className="text-body-md text-on-surface-variant">&ldquo;Scaling social media across four platforms shouldn&apos;t need a fragmented agency team. Here&apos;s how we plan, write and approve a week of content in one place…&rdquo;</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary text-label-md"><Icon name="check" size={16} />Approve Post</span>
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant/50 text-label-md"><Icon name="edit" size={16} />Edit Copy</span>
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-error text-label-md">Reject</span>
              </div>
              <div className="mt-4 p-3 rounded-lg bg-status-awaiting-bg/60 border border-status-awaiting-border text-body-sm text-on-surface-variant">
                <span className="font-semibold text-primary-container">Governed:</span> edits after approval invalidate the approval automatically.
              </div>
            </div>
            <p className="text-label-sm text-on-surface-variant text-center mt-3">Illustrative product view</p>
          </div>
        </div>
      </section>

      <section className="border-y border-outline-variant/30 bg-surface-container-lowest">
        <div className="max-w-[1200px] mx-auto px-gutter py-12 text-center">
          <h2 className="text-headline-md text-on-surface">One workspace. Four social platforms.</h2>
          <div className="flex flex-wrap justify-center gap-6 mt-6">
            {["linkedin", "facebook", "instagram", "x"].map((p) => (
              <span key={p} className="flex items-center gap-2 text-title-md text-on-surface"><PlatformIcon platform={p} size="md" />{{ linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram", x: "X" }[p]}</span>
            ))}
          </div>
          <p className="text-body-sm text-on-surface-variant mt-4">Available publishing features depend on platform permissions and account type.</p>
        </div>
      </section>

      <section id="how-it-works" className="max-w-[1200px] mx-auto px-gutter py-20 scroll-mt-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-label-sm uppercase tracking-wider text-primary-container font-semibold">How it works</span>
          <h2 className="text-headline-lg-mobile md:text-headline-lg text-on-surface mt-2">From brand knowledge to a week of content.</h2>
          <p className="text-body-lg text-on-surface-variant mt-3">A human-in-the-loop pipeline that pairs AI drafting with complete editorial control.</p>
        </div>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
          {STEPS.map((s, k) => (
            <li key={s.title} className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 p-6 shadow-level-1">
              <div className="flex items-center justify-between mb-4">
                <span className="w-10 h-10 rounded-lg bg-secondary-fixed text-primary-container flex items-center justify-center"><Icon name={s.icon} size={22} /></span>
                <span className="text-headline-sm text-outline-variant">0{k + 1}</span>
              </div>
              <h3 className="text-title-md font-semibold text-on-surface">{s.title}</h3>
              <p className="text-body-md text-on-surface-variant mt-1">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="features" className="bg-surface-container-low/60 border-y border-outline-variant/30 scroll-mt-16">
        <div className="max-w-[1200px] mx-auto px-gutter py-20 flex flex-col gap-16">
          {[
            { k: "Brand AI", t: "Content that actually sounds like your business.", d: "Describe your business, audience, products and voice rules once. Every draft is generated from that brand profile, so copy stays specific instead of generic." },
            { k: "Calendar", t: "A calendar that stays ahead.", d: "Generate a weekly batch of platform-specific drafts and see them laid out across the week, with status at a glance." },
            { k: "Approvals", t: "Your approval is part of the workflow.", d: "AI creation with total human oversight. No post is published without explicit approval, and any edit requires re-approval." },
          ].map((f, idx) => (
            <div key={f.k} className={`grid lg:grid-cols-2 gap-10 items-center ${idx % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
              <div>
                <span className="text-label-sm uppercase tracking-wider text-primary-container font-semibold">{f.k}</span>
                <h3 className="text-headline-md text-on-surface mt-2">{f.t}</h3>
                <p className="text-body-lg text-on-surface-variant mt-3">{f.d}</p>
              </div>
              <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-2 p-6" aria-hidden="true">
                {idx === 0 && (
                  <div className="flex flex-col gap-2">
                    {["Industry", "Target audience", "Preferred tone", "Words to avoid"].map((x) => (
                      <div key={x} className="flex justify-between p-3 rounded-lg bg-surface-container-low text-body-sm"><span className="text-on-surface-variant">{x}</span><span className="w-24 h-2 rounded-full bg-surface-container-high self-center" /></div>
                    ))}
                  </div>
                )}
                {idx === 1 && (
                  <div className="grid grid-cols-7 gap-1.5">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                      <div key={d} className="rounded-md bg-surface-container-low p-1.5 min-h-[90px]">
                        <p className="text-label-sm text-on-surface-variant">{d}</p>
                        {i < 4 && <div className="mt-2 h-8 rounded bg-surface-container-lowest border border-outline-variant/30" />}
                      </div>
                    ))}
                  </div>
                )}
                {idx === 2 && (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                      {["Sharper", "Highlight ROI", "More Casual"].map((x) => <span key={x} className="px-2.5 py-1 rounded-lg bg-surface-container text-label-sm">{x}</span>)}
                    </div>
                    <div className="h-16 rounded-lg bg-surface-container-low" />
                    <div className="flex justify-end gap-2">
                      <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-label-md text-on-surface-variant"><Icon name="sync" size={16} />Regenerate Angle</span>
                      <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary text-label-md"><Icon name="verified" size={16} />Approve & Schedule</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-gutter py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-headline-lg-mobile md:text-headline-lg text-on-surface">Seven specialists. One coordinated workflow.</h2>
          <p className="text-body-lg text-on-surface-variant mt-3">A coordinated pipeline of AI capabilities. Some are live today; the rest are on the roadmap.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
          {TEAM.map((m) => (
            <div key={m.name} className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 p-5 shadow-level-1">
              <div className="flex items-center justify-between mb-3">
                <span className="w-10 h-10 rounded-lg bg-secondary-fixed text-primary-container flex items-center justify-center"><Icon name={m.icon} size={22} /></span>
                <span className={`px-2 py-0.5 rounded-full text-label-sm border ${m.live ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-surface-container-low text-on-surface-variant border-outline-variant/40"}`}>{m.live ? "Available" : "Roadmap"}</span>
              </div>
              <h3 className="text-title-md font-semibold text-on-surface">{m.name}</h3>
              <p className="text-body-sm text-on-surface-variant mt-1">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-surface-container-low/60 border-y border-outline-variant/30 scroll-mt-16">
        <div className="max-w-[1200px] mx-auto px-gutter py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-label-sm uppercase tracking-wider text-primary-container font-semibold">Pricing</span>
            <h2 className="text-headline-lg-mobile md:text-headline-lg text-on-surface mt-2">Pay for the work your business needs.</h2>
            <p className="text-body-lg text-on-surface-variant mt-3">Tailor your plan by workload volume and target platforms. No opaque tiers or hidden per-seat fees.</p>
          </div>
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 shadow-level-3 p-6">
            <div className="flex flex-col gap-3 mb-6 text-body-sm">
              {[["Channels", "Choose 1–4 platforms"], ["Weekly posts", "Set per channel"], ["Community reply drafts", "0–10 per day"], ["Human approval", "Always included"]].map(([k, v]) => (
                <div key={k} className="flex justify-between"><span className="text-on-surface-variant">{k}</span><span className="font-medium text-on-surface">{v}</span></div>
              ))}
            </div>
            <div className="p-4 rounded-lg bg-surface-container-low mb-6">
              <p className="text-label-sm text-on-surface-variant">Custom monthly workload quote</p>
              <p className="text-title-md text-primary-container font-semibold">Calculated from your configured frequency</p>
            </div>
            <Link href="/signup" className={buttonClasses("primary", "lg", "w-full")}>Configure Your Plan <Icon name="arrow_forward" size={20} /></Link>
            <p className="text-label-sm text-on-surface-variant text-center mt-3">Your quotation is calculated from your selected workload. External platform charges may apply.</p>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-gutter py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-label-sm uppercase tracking-wider text-primary-container font-semibold">Security & trust</span>
          <h2 className="text-headline-lg-mobile md:text-headline-lg text-on-surface mt-2">Built for your brand. Controlled by you.</h2>
          <p className="text-body-lg text-on-surface-variant mt-3">Strict workspace isolation and explicit human authorisation before anything goes out.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-space-md">
          {TRUST.map((t) => (
            <div key={t.title} className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 p-7 shadow-level-1">
              <span className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-5"><Icon name={t.icon} size={24} /></span>
              <h3 className="text-title-md font-semibold text-on-surface mb-2">{t.title}</h3>
              <p className="text-body-md text-on-surface-variant">{t.desc}</p>
            </div>
          ))}
        </div>
        <p className="text-body-sm text-on-surface-variant text-center max-w-3xl mx-auto mt-10">RayneOps Social operates within authorised platform API boundaries. Available capabilities respect each platform&apos;s developer terms and permission scopes.</p>
      </section>

      <section id="faq" className="bg-surface-container-low/60 border-t border-outline-variant/30 scroll-mt-16">
        <div className="max-w-[900px] mx-auto px-gutter py-20">
          <h2 className="text-headline-lg-mobile md:text-headline-lg text-on-surface text-center mb-10">Everything you need to know about RayneOps Social.</h2>
          <div className="flex flex-col gap-3">
            {FAQS.map((f) => (
              <details key={f.q} className="group rounded-xl bg-surface-container-lowest border border-outline-variant/40 p-5 shadow-level-1">
                <summary className="flex items-center justify-between cursor-pointer list-none text-title-md font-semibold text-on-surface">
                  {f.q}
                  <Icon name="expand_more" className="text-on-surface-variant transition-transform group-open:rotate-180" />
                </summary>
                <p className="text-body-md text-on-surface-variant mt-3">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-gutter py-20">
        <div className="rounded-2xl bg-inverse-surface text-inverse-on-surface p-10 md:p-14 text-center">
          <h2 className="text-headline-lg-mobile md:text-headline-lg text-white">Give your brand a team that keeps creating.</h2>
          <p className="text-body-lg text-inverse-on-surface/80 mt-3 max-w-xl mx-auto">Plan, draft and approve a week of social content in one governed workspace.</p>
          <div className="flex flex-wrap justify-center gap-3 mt-8">
            <Link href="/signup" className={buttonClasses("primary", "lg")}>Get Started</Link>
            <a href="#features" className="px-6 py-3 rounded-lg bg-white text-on-surface text-title-md">Explore Features</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-outline-variant/30 bg-surface-container-lowest">
        <div className="max-w-[1200px] mx-auto px-gutter py-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo compact />
            <p className="text-body-sm text-on-surface-variant">An intelligent product by RayneOps.</p>
          </div>
          <nav className="flex flex-wrap gap-5 text-label-md text-on-surface-variant" aria-label="Footer">
            <a href="#product" className="hover:text-on-surface">Product</a>
            <a href="#features" className="hover:text-on-surface">Features</a>
            <a href="#pricing" className="hover:text-on-surface">Pricing</a>
            <Link href="/login" className="hover:text-on-surface">Log in</Link>
          </nav>
          <p className="text-body-sm text-on-surface-variant">© {new Date().getFullYear()} RayneOps. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
