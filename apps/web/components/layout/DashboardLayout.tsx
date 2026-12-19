"use client";

import { ReactNode, useState } from "react";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { WorkspaceProvider } from "./WorkspaceContext";

/** Authenticated application shell (Stitch: 240px sidebar + 64px glass top bar). Redirects to /login without a session. */
export function DashboardLayout({ children, page }: { children: ReactNode; page: string }) {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <WorkspaceProvider>
      <div className="min-h-screen bg-surface">
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
        <div className="lg:pl-60 min-w-0">
          <TopNav page={page} onMenu={() => setNavOpen(true)} />
          <main className="px-space-md py-space-lg lg:px-space-lg">
            <div className="max-w-[1440px] mx-auto w-full">{children}</div>
          </main>
        </div>
      </div>
    </WorkspaceProvider>
  );
}
