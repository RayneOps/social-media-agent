"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, saveSession } from "@/lib/api";
import { Logo } from "@/components/layout/Sidebar";

type TokenResponse = { access_token: string; organization_id: string; role: string };

export default function SignupPage() {
  const [form, setForm] = useState({ full_name: "", organization_name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<TokenResponse>("/auth/register", { method: "POST", auth: false, body: JSON.stringify(form) });
      saveSession(data);
      router.push("/onboarding");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = (id: keyof typeof form, label: string, type = "text", autoComplete?: string) => (
    <div>
      <label htmlFor={id} className="block text-title-sm text-on-surface mb-1.5">{label}</label>
      <input id={id} type={type} autoComplete={autoComplete} value={form[id]} onChange={set(id)} required
        minLength={id === "password" ? 8 : undefined} className="input" />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-4 py-10 gap-6">
      <Link href="/" aria-label="RayneOps Social home"><Logo /></Link>
      <div className="max-w-md w-full bg-surface-container-lowest p-8 rounded-xl border border-outline-variant/40 shadow-level-2">
        <h1 className="text-headline-md text-on-surface mb-1">Create workspace</h1>
        <p className="text-body-md text-on-surface-variant mb-6">Start your AI social media team.</p>
        {error && <div role="alert" className="bg-error-container/50 text-on-error-container p-3 rounded-lg text-body-md mb-4">{error}</div>}
        <form onSubmit={handleSignup} className="space-y-4">
          {field("full_name", "Full name", "text", "name")}
          {field("organization_name", "Business name", "text", "organization")}
          {field("email", "Email address", "email", "email")}
          {field("password", "Password (8+ characters)", "password", "new-password")}
          <button type="submit" disabled={busy} className="w-full bg-primary-container text-on-primary font-semibold py-2.5 rounded-lg hover:bg-primary transition disabled:opacity-60">
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="text-body-sm text-center text-on-surface-variant mt-6">
          Already have an account? <Link href="/login" className="text-primary-container font-semibold">Log in</Link>
        </p>
      </div>
    </div>
  );
}
