"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { initials } from "@/lib/format";
import { useWorkspace } from "./WorkspaceContext";

export const NAVIGATION = [
  { name: "Overview", href: "/dashboard", icon: "grid_view" },
  { name: "Content Calendar", href: "/calendar", icon: "calendar_month" },
  { name: "Content Studio", href: "/studio", icon: "edit_note" },
  { name: "Brand AI", href: "/onboarding", icon: "auto_awesome" },
  { name: "Social Accounts", href: "/accounts", icon: "groups" },
  { name: "Engagement", href: "/analytics#engagement", icon: "chat_bubble" },
  { name: "Analytics", href: "/analytics", icon: "query_stats" },
  { name: "Billing", href: "/schedule", icon: "credit_card" },
  { name: "Settings", href: "/settings", icon: "settings" },
];

const ROLE_LABEL: Record<string, string> = { OWNER: "Owner", ADMIN: "Admin", EDITOR: "Editor", VIEWER: "Viewer" };

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-space-sm">
      <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shadow-sm">
        <Icon name="hub" size={20} />
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span className="text-title-md text-on-surface leading-none tracking-tight font-semibold">RayneOps</span>
          <span className="text-label-sm text-secondary leading-tight mt-0.5">Social Intelligence</span>
        </div>
      )}
    </div>
  );
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { me, orgName, role, logout } = useWorkspace();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => onClose(), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {open && <div className="fixed inset-0 bg-on-surface/30 z-40 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`fixed left-0 top-0 h-screen w-60 bg-surface-container-lowest border-r border-outline-variant/30 z-50 flex flex-col justify-between transition-transform duration-normal ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
        aria-label="Sidebar"
      >
        <div className="flex flex-col min-h-0">
          <div className="h-16 px-space-md flex items-center justify-between border-b border-outline-variant/20">
            <Link href="/dashboard" aria-label="RayneOps Social overview">
              <Logo />
            </Link>
            <button type="button" className="lg:hidden p-1 rounded-md text-on-surface-variant hover:bg-surface-container-low" onClick={onClose} aria-label="Close navigation">
              <Icon name="close" />
            </button>
          </div>
          <div className="px-space-sm py-space-md overflow-y-auto">
            <span className="px-space-sm text-label-sm text-on-surface-variant uppercase tracking-wider block mb-space-xs">Navigation</span>
            <nav className="flex flex-col gap-1" aria-label="Main navigation">
              {NAVIGATION.map((item) => {
                const path = item.href.split("#")[0];
                const isActive = item.name === "Engagement" ? false : pathname === path || (path !== "/dashboard" && pathname.startsWith(path));
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors ${
                      isActive
                        ? "bg-surface-container-low text-primary-container text-title-sm font-medium"
                        : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface text-body-md"
                    }`}
                  >
                    <Icon name={item.icon} size={20} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-space-sm border-t border-outline-variant/20 flex flex-col gap-space-xs">
          <div className="w-full flex items-center justify-between p-2 rounded-lg" title="Current workspace">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-6 h-6 rounded bg-surface-container flex items-center justify-center shrink-0">
                <Icon name="corporate_fare" size={16} className="text-primary-container" />
              </div>
              <div className="flex flex-col truncate">
                <span className="text-label-md text-on-surface truncate">{orgName}</span>
                <span className="text-label-sm text-on-surface-variant truncate">Brand Workspace</span>
              </div>
            </div>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-surface-container-low transition-colors text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 text-on-primary text-label-md font-semibold">
                  {initials(me?.full_name)}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-label-md text-on-surface leading-tight truncate">{me?.full_name ?? "…"}</span>
                  <span className="text-label-sm text-on-surface-variant leading-none mt-0.5">{ROLE_LABEL[role] ?? role}</span>
                </div>
              </div>
              <Icon name="more_vert" size={18} className="text-on-surface-variant" />
            </button>
            {menuOpen && (
              <div role="menu" className="absolute bottom-full left-0 right-0 mb-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg shadow-level-3 overflow-hidden">
                <Link role="menuitem" href="/settings" className="flex items-center gap-2 px-3 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface">
                  <Icon name="settings" size={18} /> Workspace settings
                </Link>
                <button role="menuitem" type="button" onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-body-sm text-error hover:bg-error-container/30">
                  <Icon name="logout" size={18} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
