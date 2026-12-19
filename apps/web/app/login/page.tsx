"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, saveSession } from "@/lib/api";
import { Logo } from "@/components/layout/Sidebar";

type TokenResponse = { access_token: string; organization_id: string; role: string };

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<TokenResponse>("/auth/login", { method: "POST", auth: false, body: JSON.stringify({ email, password }) });
      saveSession(data);
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-4 py-10 gap-6">
      <Link href="/" aria-label="RayneOps Social home"><Logo /></Link>
      <div className="max-w-md w-full bg-surface-container-lowest p-8 rounded-xl border border-outline-variant/40 shadow-level-2">
        <h1 className="text-headline-md text-on-surface mb-1">Welcome back</h1>
        <p className="text-body-md text-on-surface-variant mb-6">Log in to your RayneOps Social workspace.</p>
        {error && <div role="alert" className="bg-error-container/50 text-on-error-container p-3 rounded-lg text-body-md mb-4">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-title-sm text-on-surface mb-1.5">Email address</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input" />
          </div>
          <div>
            <label htmlFor="password" className="block text-title-sm text-on-surface mb-1.5">Password</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="input" />
          </div>
          <button type="submit" disabled={busy} className="w-full bg-primary-container text-on-primary font-semibold py-2.5 rounded-lg hover:bg-primary transition disabled:opacity-60">
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="text-body-sm text-center text-on-surface-variant mt-6">
          No account yet? <Link href="/signup" className="text-primary-container font-semibold">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
