"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { EmptyIcon } from "@/components/empty-icon";
import { createClient } from "@/lib/supabase/client";
import { GoogleButton, PasswordInput, friendly } from "./login-form";

// Brands and agencies log in with their work email and password. A forgotten password gets a code
// by email, then a new password. New brands register on /brands/join, never here.
// "signin": log in with a code instead of a password (brands who joined with Google or a code may have none).
type Step = { name: "password" } | { name: "email"; signin?: boolean } | { name: "code"; email: string; signin?: boolean } | { name: "new-password" };

const WELCOME = "/brand";

/** `email` / `onEmail`: shared with the creator form, so switching sides keeps what was typed. */
export function BrandLoginForm({ email: sharedEmail, onEmail }: { email?: string; onEmail?: (v: string) => void } = {}) {
  const [step, setStep] = useState<Step>({ name: "password" });
  const [ownEmail, setOwnEmail] = useState("");
  const email = sharedEmail ?? ownEmail;
  const setEmail = onEmail ?? setOwnEmail;
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function go(s: Step) {
    setStep(s);
    setError(null);
    setBusy(false);
  }

  async function run(work: () => Promise<string | null | void>) {
    setBusy(true);
    setError(null);
    const message = await work();
    if (message) {
      setError(message);
      setBusy(false);
    }
  }

  // Peerpop's own messages instead of the browser's popups (forms are noValidate).
  const emailOk = () => /^\S+@\S+\.\S+$/.test(email.trim());
  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOk()) return setError("Please enter your email.");
    if (!password) return setError("Please enter your password.");
    void run(async () => {
      const { error } = await createClient().auth.signInWithPassword({ email, password });
      if (error) return friendly(error.message);
      window.location.assign(WELCOME);
    });
  };

  const signinWithCode = step.name !== "password" && step.name !== "new-password" && !!step.signin;

  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOk()) return setError("Please enter your email.");
    void run(async () => {
      const { error } = await createClient().auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (error && /signups not allowed|not found/i.test(error.message)) return "No account with this email yet. Tap Join now below to join.";
      if (error) return friendly(error.message);
      setCode("");
      go({ name: "code", email, signin: signinWithCode });
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return setError("Enter the 6-digit code from the email.");
    void run(async () => {
      const { error } = await createClient().auth.verifyOtp({ email, token: code, type: "email" });
      if (error) return friendly(error.message);
      // A code sign-in goes straight in; no password screen.
      if (signinWithCode) return void window.location.assign(WELCOME);
      setPassword("");
      go({ name: "new-password" });
    });
  };

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use a longer password, at least 8 characters.");
    void run(async () => {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) return friendly(error.message);
      window.location.assign(WELCOME);
    });
  };

  const emailInput = (
    <input
      id="email"
      type="email"
      required
      autoComplete="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      placeholder="you@yourbrand.com"
      className="input"
    />
  );
  const submit = (label: string, busyLabel: string) => (
    <button type="submit" disabled={busy} className="btn-dark mt-1 h-12 w-full text-base">
      {busy ? busyLabel : label}
    </button>
  );
  const errorLine = error && (
    <p role="alert" className="text-center text-sm text-danger">
      {error}
    </p>
  );

  if (step.name === "new-password") {
    return (
      <form noValidate onSubmit={savePassword} className="flex flex-col gap-3">
        <p className="text-center text-sm text-muted">
          <strong className="text-ink">Pick a new password.</strong> Next time, log in with your work email and this password.
        </p>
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

  if (step.name === "code") {
    return (
      <form noValidate onSubmit={verify} className="flex flex-col gap-4 text-center">
        <EmptyIcon icon={Mail} />
        <div>
          <p className="font-semibold">Check your email</p>
          <p className="mt-1 text-muted">
            We sent a code to <strong className="text-ink">{step.email}</strong>.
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
        <button type="button" onClick={() => go({ name: "email", signin: step.signin })} className="text-sm font-semibold text-muted hover:text-ink">
          Use a different email or send a new code
        </button>
      </form>
    );
  }

  if (step.name === "email") {
    return (
      <form noValidate onSubmit={sendCode} className="flex flex-col gap-3">
        {/* One heading per screen: the page already says "Welcome back", so the step is a bold lead-in. */}
        <p className="text-center text-sm text-muted">
          <strong className="text-ink">{step.signin ? "Sign in with a code." : "Forgot your password?"}</strong>{" "}
          {step.signin ? "We'll email you a 6-digit code. No password needed." : "We'll email you a code, then you can pick a new password."}
        </p>
        <label htmlFor="email" className="label mt-2">
          Work email
        </label>
        {emailInput}
        {submit("Email me a code", "Sending…")}
        {errorLine}
        <button type="button" onClick={() => go({ name: "password" })} className="text-sm font-medium text-muted hover:text-ink">
          Back to log in
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Google for brands finishes on /auth/brand, which never makes a creator profile. */}
      <GoogleButton next={WELCOME} onError={setError} brand />
      <div className="flex items-center gap-3 text-xs font-medium text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <form noValidate onSubmit={signIn} className="flex flex-col gap-3">
        <label htmlFor="email" className="label">
          Work email
        </label>
        {emailInput}
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="label">
            Password
          </label>
          <button type="button" onClick={() => go({ name: "email" })} className="text-sm font-semibold text-ink hover:underline">
            Forgot password?
          </button>
        </div>
        <PasswordInput value={password} onChange={setPassword} />
        {submit("Log in as Brand / Agency", "Logging in…")}
        {errorLine}
      </form>
      <button type="button" onClick={() => go({ name: "email", signin: true })} className="btn-secondary -mt-2 h-12 w-full text-base">
        <Mail size={18} aria-hidden /> Email me a code instead
      </button>
    </div>
  );
}
