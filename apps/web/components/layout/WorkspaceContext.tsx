"use client";

import { useRouter } from "next/navigation";
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError, Me, Modes, Session, api, clearSession, getSession } from "@/lib/api";

type WorkspaceValue = {
  session: Session;
  me: Me | null;
  modes: Modes | null;
  orgName: string;
  role: string;
  canWrite: boolean;
  canApprove: boolean;
  isOwner: boolean;
  /** Redirects to /login on 401, otherwise returns a readable message. */
  handleError: (e: unknown) => string;
  logout: () => Promise<void>;
};

const Ctx = createContext<WorkspaceValue | null>(null);

export function useWorkspace(): WorkspaceValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWorkspace must be used inside <DashboardLayout>");
  return v;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [modes, setModes] = useState<Modes | null>(null);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) {
        clearSession();
        router.replace("/login");
        return "Your session expired. Please log in again.";
      }
      return (e as Error)?.message || "Something went wrong";
    },
    [router]
  );

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace("/login");
      return;
    }
    setSession(s);
    api<Me>("/auth/me").then(setMe).catch(handleError);
    api<{ modes: Modes }>("/health", { auth: false }).then((h) => setModes(h.modes)).catch(() => setModes(null));
  }, [router, handleError]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" }); // revokes the server-side session
    } catch {
      /* already invalid */
    }
    clearSession();
    router.push("/login");
  }, [router]);

  const value = useMemo<WorkspaceValue | null>(() => {
    if (!session) return null;
    const org = me?.organizations.find((o) => o.organization_id === session.orgId);
    const role = org?.role ?? session.role;
    return {
      session,
      me,
      modes,
      orgName: org?.name ?? "Workspace",
      role,
      canWrite: ["OWNER", "ADMIN", "EDITOR"].includes(role),
      canApprove: ["OWNER", "ADMIN"].includes(role),
      isOwner: role === "OWNER",
      handleError,
      logout,
    };
  }, [session, me, modes, handleError, logout]);

  if (!value) return null; // redirecting to /login
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
