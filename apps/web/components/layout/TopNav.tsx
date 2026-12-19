"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/lib/format";
import { useWorkspace } from "./WorkspaceContext";

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return { open, setOpen, ref };
}

/** Stitch top bar: breadcrumb, AI mode pill, notifications, workspace selector, profile. */
export function TopNav({ page, onMenu }: { page: string; onMenu: () => void }) {
  const { me, modes, orgName, session, logout } = useWorkspace();
  const bell = usePopover();
  const ws = usePopover();
  const profile = usePopover();

  const provider = modes?.ai.active_provider;
  const aiLabel = provider === "nvidia" ? "AI Mode: NVIDIA" : provider === "mock" ? "AI Mode: Mock" : "AI Mode: …";

  const switchOrg = (orgId: string, role: string) => {
    localStorage.setItem("org_id", orgId);
    localStorage.setItem("role", role);
    window.location.assign("/dashboard"); // server still enforces membership on every request
  };

  return (
    <header className="sticky top-0 h-16 bg-surface-container-lowest/80 backdrop-blur-xl border-b border-outline-variant/20 z-30 px-space-md lg:px-space-lg flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <button type="button" onClick={onMenu} className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low" aria-label="Open navigation">
          <Icon name="menu" size={22} />
        </button>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-label-md min-w-0">
          <span className="text-on-surface-variant hidden sm:inline">Workspace</span>
          <span className="text-outline-variant hidden sm:inline">/</span>
          <span className="text-on-surface text-title-sm truncate">{page}</span>
        </nav>
      </div>

      <div className="flex items-center gap-space-sm md:gap-space-md">
        <div
          data-testid="mode-banner"
          className="hidden md:flex items-center gap-2 px-space-sm py-1 rounded-full bg-surface-container-low border border-outline-variant/30"
          title={provider === "nvidia" ? `Model: ${modes?.ai.model}` : "Mock captions: no AI call is made"}
        >
          <span className={`w-2 h-2 rounded-full ${provider === "nvidia" ? "bg-primary-container animate-pulse" : "bg-amber-500"}`} />
          <span data-testid="ai-mode" className="text-label-sm text-primary-container">{aiLabel}</span>
          <span className="text-label-sm text-outline">|</span>
          <span className="text-label-sm text-on-surface-variant">{modes?.social_publish_mode === "mock" ? "Publishing SIMULATED" : "Governed"}</span>
        </div>
        <div className="h-4 w-px bg-outline-variant/30 hidden md:block" />

        <div className="relative" ref={bell.ref}>
          <button type="button" onClick={() => bell.setOpen(!bell.open)} aria-expanded={bell.open} aria-label="Notifications" className="relative p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors">
            <Icon name="notifications" size={22} />
          </button>
          {bell.open && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-surface-container-lowest border border-outline-variant/40 rounded-lg shadow-level-3 p-4">
              <p className="text-title-sm font-semibold text-on-surface">Notifications</p>
              <p className="text-body-sm text-on-surface-variant mt-1">A notification feed is not available yet. Items awaiting your approval are listed in the Content Studio.</p>
              <Link href="/studio" className="inline-flex mt-3 text-label-md text-primary-container font-semibold hover:underline">Open Content Studio →</Link>
            </div>
          )}
        </div>

        <div className="relative hidden sm:block" ref={ws.ref}>
          <button type="button" onClick={() => ws.setOpen(!ws.open)} aria-expanded={ws.open} aria-haspopup="menu" className="flex items-center gap-1.5 px-space-sm py-1.5 rounded-lg border border-outline-variant/30 hover:bg-surface-container-low transition-colors">
            <Icon name="corporate_fare" size={18} className="text-on-surface-variant" />
            <span className="text-label-md text-on-surface max-w-[140px] truncate">{orgName}</span>
            <Icon name="arrow_drop_down" size={18} className="text-on-surface-variant" />
          </button>
          {ws.open && (
            <div role="menu" className="absolute right-0 top-full mt-2 w-64 bg-surface-container-lowest border border-outline-variant/40 rounded-lg shadow-level-3 py-1">
              <p className="px-3 py-1.5 text-label-sm uppercase tracking-wider text-on-surface-variant">Your workspaces</p>
              {(me?.organizations ?? []).map((o) => {
                const current = o.organization_id === session.orgId;
                return (
                  <button
                    key={o.organization_id}
                    role="menuitem"
                    type="button"
                    disabled={current}
                    onClick={() => switchOrg(o.organization_id, o.role)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left text-body-sm hover:bg-surface-container-low disabled:cursor-default"
                  >
                    <span className="truncate text-on-surface">{o.name}</span>
                    {current ? <Icon name="check" size={18} className="text-primary-container" /> : <span className="text-label-sm text-on-surface-variant">{o.role}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative" ref={profile.ref}>
          <button type="button" onClick={() => profile.setOpen(!profile.open)} aria-expanded={profile.open} aria-haspopup="menu" aria-label="Account menu" className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-label-md font-semibold">
            {initials(me?.full_name)}
          </button>
          {profile.open && (
            <div role="menu" className="absolute right-0 top-full mt-2 w-60 bg-surface-container-lowest border border-outline-variant/40 rounded-lg shadow-level-3 overflow-hidden">
              <div className="p-3 border-b border-outline-variant/30">
                <p className="text-title-sm text-on-surface truncate">{me?.full_name}</p>
                <p className="text-body-sm text-on-surface-variant truncate">{me?.email}</p>
              </div>
              <Link role="menuitem" href="/settings" className="flex items-center gap-2 px-3 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface">
                <Icon name="settings" size={18} /> Workspace settings
              </Link>
              <Link role="menuitem" href="/schedule" className="flex items-center gap-2 px-3 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface">
                <Icon name="credit_card" size={18} /> Billing & plan
              </Link>
              <button role="menuitem" type="button" onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-body-sm text-error hover:bg-error-container/30 border-t border-outline-variant/30">
                <Icon name="logout" size={18} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
