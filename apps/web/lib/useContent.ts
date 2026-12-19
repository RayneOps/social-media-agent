"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWorkspace } from "@/components/layout/WorkspaceContext";
import { ContentItem, Summary, api } from "./api";

/** Content items + summary for the current workspace, with the real approval/publish actions. */
export function useContent() {
  const { session, handleError } = useWorkspace();
  const orgId = session.orgId;
  const [items, setItems] = useState<ContentItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++latest.current; // ignore out-of-order responses
    try {
      const [it, sm] = await Promise.all([
        api<ContentItem[]>(`/calendar/items/${orgId}`),
        api<Summary>(`/analytics/summary/${orgId}`),
      ]);
      if (id !== latest.current) return;
      setItems(it);
      setSummary(sm);
    } catch (e) {
      setError(handleError(e));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [orgId, handleError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const run = useCallback(
    async (key: string, fn: () => Promise<unknown>) => {
      setBusy(key);
      setError("");
      try {
        await fn();
        await refresh();
        return true;
      } catch (e) {
        setError(handleError(e));
        return false;
      } finally {
        setBusy(null);
      }
    },
    [refresh, handleError]
  );

  return {
    orgId,
    items,
    summary,
    loading,
    busy,
    error,
    setError,
    refresh,
    generate: () => run("generate", () => api(`/calendar/generate/${orgId}`, { method: "POST" })),
    approve: (id: string) => run(id, () => api(`/calendar/approve/${id}`, { method: "POST" })),
    reject: (id: string) => run(id, () => api(`/calendar/reject/${id}`, { method: "POST" })),
    publish: (id: string) => run(id, () => api(`/publishing/trigger/${id}`, { method: "POST" })),
    saveCaption: (id: string, caption: string) =>
      run(id, () => api(`/calendar/item/${id}`, { method: "PATCH", body: JSON.stringify({ caption }) })),
  };
}

export const EDITABLE_STATUSES = ["AWAITING_APPROVAL", "APPROVED", "DRAFT", "FAILED"];
