"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EmptyIcon } from "@/components/empty-icon";
import { PasswordInput, friendly } from "@/app/login/login-form";
import { ORG_TYPES } from "@/lib/org/catalog";
import { type OrgForm, validateOrg } from "@/lib/org/validate";
import { createClient } from "@/lib/supabase/client";
import { registerSignedIn, trackSignupStep, verifyAndRegister } from "./actions";

type Step = "details" | "code" | "password";
const WELCOME = "/brand";
const EMPTY: OrgForm = { org_type: "brand", org_name: "", contact_name: "", industry: "", city_slug: "", website: "", instagram: "" };

export function JoinForm({
  source,
  signedInEmail,
  registered = false,
  cities,
  industries,
}: {
  source: string | null;
  /** This login is already a brand/agency: go to the welcome page, unless they've just registered here. */
  registered?: boolean;
  /** Already logged in without a profile: no code needed, just the details. */
  signedInEmail: string | null;
  cities: [string, string][];
  industries: [string, string][];
}) {
  const [step, setStep] = useState<Step>("details");
  const [form, setForm] = useState<OrgForm>(EMPTY);
  const [email, setEmail] = useState(signedInEmail ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field?: string; text: string } | null>(null);
  const visit = useRef<string | null>(null);
  const started = useRef(false);

  // One id per visit to this page, so Admin can count started vs finished registrations (no personal data).
  useEffect(() => {
    if (visit.current) return;
    visit.current = crypto.randomUUID();
    void trackSignupStep("opened", { visitId: visit.current, source });
  }, [source]);

  // Opened the page while already registered: straight to the welcome page.
  useEffect(() => {
    if (registered && step === "details") window.location.replace(WELCOME);
  }, [registered, step]);

  const track = (s: "started" | "code_sent", orgType = form.org_type) => {
    if (visit.current) void trackSignupStep(s, { visitId: visit.current, orgType, source });
  };

  function set<K extends keyof OrgForm>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (error?.field === key) setError(null);
    if (!started.current) {
      started.current = true;
      track("started", key === "org_type" ? value : form.org_type);
    }
  }

  async function run(work: () => Promise<{ field?: string; text: string } | null | void>) {
    setBusy(true);
    setError(null);
    const problem = await work();
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  }

  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const checked = validateOrg(form);
      if (!checked.ok) return { field: checked.field, text: checked.error };
      if (signedInEmail) {
        const saved = await registerSignedIn({ form, visitId: visit.current ?? "", source });
        if (!saved.ok) return { text: saved.error };
        window.location.assign(WELCOME);
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return { field: "email", text: "Add your work email." };
      const { error } = await createClient().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
      if (error) return { text: friendly(error.message) };
      track("code_sent");
      setCode("");
      setBusy(false);
      setStep("code");
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const saved = await verifyAndRegister({ email, code, form, visitId: visit.current ?? "", source });
      if (!saved.ok) {
        if (saved.creator) setStep("details");
        return { text: saved.error };
      }
      setPassword("");
      setBusy(false);
      setStep("password");
    });
  };

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) return { text: friendly(error.message) };
      window.location.assign(WELCOME);
    });
  };

  const errorLine = error && (
    <p role="alert" className="text-center text-sm text-danger">
      {error.text}
    </p>
  );
  const submit = (label: string, busyLabel: string) => (
    <button type="submit" disabled={busy} className="btn-dark mt-1 h-12 w-full text-base">
      {busy ? busyLabel : label}
    </button>
  );
  const invalid = (field: string) => (error?.field === field ? true : undefined);

  if (step === "password") {
    return (
      <form onSubmit={savePassword} className="flex flex-col gap-3">
        <div className="text-center">
          <p className="text-lg font-semibold">Create a password</p>
          <p className="mt-1 text-sm text-muted">Next time, log in with your work email and this password.</p>
        </div>
        <label htmlFor="password" className="label mt-2">
          Password
        </label>
        <PasswordInput value={password} onChange={setPassword} isNew />
        {submit("Save and continue", "Saving…")}
        {errorLine}
        <button type="button" onClick={() => window.location.assign(WELCOME)} className="text-sm font-medium text-muted hover:text-ink">
          Skip for now
        </button>
      </form>
    );
  }

  if (step === "code") {
    return (
      <form onSubmit={verify} className="flex flex-col gap-4 text-center">
        <EmptyIcon icon={Mail} />
        <div>
          <p className="font-semibold">Check your email</p>
          <p className="mt-1 text-muted">
            We sent a code to <strong className="text-ink">{email.trim()}</strong>.
          </p>
          <p className="mt-2 text-sm text-muted">
            Didn&apos;t get it? Check Spam or Quarantine. Company email can take a few minutes.
          </p>
        </div>
        <input
          aria-label="Code from the email"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          pattern="[0-9]{6,10}"
          maxLength={10}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          placeholder="123456"
          className="input h-14 text-center text-2xl font-semibold tracking-[0.4em]"
        />
        {submit("Continue", "Checking…")}
        {errorLine}
        <button type="button" onClick={() => { setError(null); setStep("details"); }} className="text-sm font-semibold text-muted hover:text-ink">
          Use a different email or send a new code
        </button>
      </form>
    );
  }

  if (registered) return <p className="text-center text-muted">Opening your page…</p>;

  const noun = form.org_type === "agency" ? "Agency" : "Brand";
  return (
    <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-2">You are a</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {ORG_TYPES.map(([value, label, hint]) => {
            const on = form.org_type === value;
            return (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 transition ${on ? "border-2 border-ink bg-card-hover" : "border-line hover:border-field"}`}
              >
                <input type="radio" name="org_type" value={value} checked={on} onChange={() => set("org_type", value)} className="mt-1 h-4 w-4 accent-[#111]" />
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted">{hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="org_name" className="label">
          {noun} name
        </label>
        <input id="org_name" required maxLength={80} autoComplete="organization" value={form.org_name} onChange={(e) => set("org_name", e.target.value)} aria-invalid={invalid("org_name")} className="input" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact_name" className="label">
            Your name
          </label>
          <input id="contact_name" required maxLength={80} autoComplete="name" value={form.contact_name} onChange={(e) => set("contact_name", e.target.value)} aria-invalid={invalid("contact_name")} className="input" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="label">
            Work email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@yourbrand.com"
            value={email}
            disabled={!!signedInEmail}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error?.field === "email") setError(null);
            }}
            aria-invalid={invalid("email")}
            className="input disabled:bg-sunken disabled:text-muted"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="industry" className="label">
            Industry
          </label>
          <select id="industry" required value={form.industry} onChange={(e) => set("industry", e.target.value)} aria-invalid={invalid("industry")} className="input">
            <option value="">Pick one</option>
            {industries.map(([slug, label]) => (
              <option key={slug} value={slug}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="city_slug" className="label">
            City
          </label>
          <select id="city_slug" required value={form.city_slug} onChange={(e) => set("city_slug", e.target.value)} aria-invalid={invalid("city_slug")} className="input">
            <option value="">Pick one</option>
            {cities.map(([slug, label]) => (
              <option key={slug} value={slug}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-2xl border border-dashed border-[#d6d3cc] p-3">
        <p className="label">
          Website or Instagram <span className="font-normal text-muted">(at least one)</span>
        </p>
        <input aria-label="Website" inputMode="url" autoComplete="url" placeholder="yourbrand.com" value={form.website} onChange={(e) => set("website", e.target.value)} aria-invalid={invalid("website")} className="input" />
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">@</span>
          <input aria-label="Instagram" autoCapitalize="none" autoCorrect="off" placeholder="yourbrand" value={form.instagram} onChange={(e) => set("instagram", e.target.value)} aria-invalid={invalid("instagram")} className="input pl-8" />
        </div>
      </div>

      {submit(signedInEmail ? "Finish registration" : "Email me a code", signedInEmail ? "Saving…" : "Sending…")}
      {errorLine}
      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login?as=brand" className="font-semibold text-ink hover:underline">
          Log in
        </Link>{" "}
        · Are you a creator?{" "}
        <Link href="/login" className="font-semibold text-ink hover:underline">
          Join here
        </Link>
      </p>
    </form>
  );
}
