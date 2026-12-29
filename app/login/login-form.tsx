"use client";

import { Eye, EyeOff, Mail } from "lucide-react";
import { EmptyIcon } from "@/components/empty-icon";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

// "password": the usual email + password. "code": new people and forgotten passwords get a code by email,
// then pick a password so next time it's just email + password.
// "signin": log in with a code instead of a password (for people who joined with a code and never set one).
type Reason = "join" | "forgot" | "signin";
type Step = { name: "password" } | { name: "email"; reason: Reason } | { name: "code"; email: string; reason: Reason } | { name: "new-password"; reason: "join" | "forgot" };

/** Supabase's messages, in plainer words. */
export function friendly(message: string) {
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password. Tap "Forgot password?" to get a code instead.';
  if (/rate limit|too many|seconds/i.test(message)) return "Too many tries. Please wait a minute and try again.";
  if (/expired|invalid|token/i.test(message)) return "That code didn't work. Check it, or send a new one.";
  if (/different from the old/i.test(message)) return "That's already your password. Pick a new one, or skip.";
  if (/weak|at least|short/i.test(message)) return "Use a longer password, at least 8 characters.";
  return "Something went wrong. Please try again.";
}

type GoogleId = {
  initialize(options: Record<string, unknown>): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

// Google only accepts its own button on the addresses listed in Google Cloud, so everywhere
// else (the vercel.app address, previews, local) keeps the redirect flow.
const noSubscribe = () => () => {};

function onGoogleOrigin() {
  return /(^|\.)peerpop\.in$/.test(window.location.hostname);
}

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Google's own button: the Google screen then says "Sign in to peerpop.in" instead of the
 * Supabase address. Falls back to the redirect flow when no client ID is set.
 */
/**
 * `brand`: a Brand / Agency Google sign-in. It finishes on /auth/brand (never makes a creator profile),
 * carrying `carry` (ad tags like utm_source) on to the brand registration.
 */
export function GoogleButton({ next, onError, brand = false, carry = "" }: { next: string; onError: (m: string) => void; brand?: boolean; carry?: string }) {
  const finish = brand ? `/auth/brand${carry ? `?${carry}` : ""}` : `/auth/finish?next=${encodeURIComponent(next)}`;
  const slot = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  // The server renders the redirect button; the browser switches once it knows its address.
  const useGoogleButton = useSyncExternalStore(
    noSubscribe,
    () => !!GOOGLE_CLIENT_ID && onGoogleOrigin(),
    () => false,
  );

  useEffect(() => {
    if (!useGoogleButton) return;
    let cancelled = false;
    const nonce = crypto.randomUUID();

    async function setUp() {
      const id = window.google?.accounts.id;
      if (!id || !slot.current || cancelled) return;
      id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: await sha256Hex(nonce),
        ux_mode: "popup",
        callback: async ({ credential }: { credential: string }) => {
          const { error } = await createClient().auth.signInWithIdToken({ provider: "google", token: credential, nonce });
          if (error) onError(friendly(error.message));
          // A full page load: /auth/finish is a route handler that sets up the profile and redirects.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          else window.location.href = finish;
        },
      });
      id.renderButton(slot.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: Math.min(slot.current.offsetWidth || 360, 400),
      });
      setReady(true);
    }

    if (window.google?.accounts) {
      setUp();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = setUp;
      document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
    };
  }, [finish, onError, useGoogleButton]);

  if (useGoogleButton) {
    return (
      <div className="flex min-h-12 w-full justify-center">
        <div ref={slot} className="w-full max-w-[400px]" />
        {!ready && <span className="sr-only">Loading Google sign-in</span>}
      </div>
    );
  }
  return <GoogleRedirectButton next={next} onError={onError} brand={brand} carry={carry} />;
}

function GoogleRedirectButton({ next, onError, brand, carry }: { next: string; onError: (m: string) => void; brand: boolean; carry: string }) {
  const back = brand ? `as=brand${carry ? `&${carry}` : ""}` : `next=${encodeURIComponent(next)}`;
  async function go() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?${back}` },
    });
    if (error) onError(friendly(error.message));
  }
  return (
    <button type="button" onClick={go} className="btn-secondary h-12 w-full text-base">
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
      Continue with Google
    </button>
  );
}

export function PasswordInput({ value, onChange, isNew }: { value: string; onChange: (v: string) => void; isNew?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id="password"
        type={show ? "text" : "password"}
        required
        minLength={isNew ? 8 : undefined}
        autoComplete={isNew ? "new-password" : "current-password"}
        placeholder={isNew ? "At least 8 characters" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input pr-12"
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

const linkButton = "font-semibold text-brand-ink hover:underline";

/**
 * Creator log in. On /signup it opens straight on the "join" email step (`join`), and its
 * Back button returns to the signup choices (`onBack`) instead of the log-in form.
 */
export function LoginForm({
  next,
  join = false,
  onBack,
  email: sharedEmail,
  onEmail,
}: {
  next: string;
  join?: boolean;
  onBack?: () => void;
  /** Shared with the Brand / Agency form, so switching sides keeps what was typed. */
  email?: string;
  onEmail?: (v: string) => void;
}) {
  const [step, setStep] = useState<Step>(join ? { name: "email", reason: "join" } : { name: "password" });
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
      window.location.assign(next);
    });
  };

  const sendCode = (reason: Reason) => (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOk()) return setError("Please enter your email.");
    void run(async () => {
      const { error } = await createClient().auth.signInWithOtp({ email, options: { shouldCreateUser: reason === "join" } });
      if (error && reason === "signin" && /signups not allowed|not found/i.test(error.message)) {
        return "No Peerpop account with this email yet. Tap Join now below to join.";
      }
      // Someone who tapped "Forgot password?" without an account just gets a code to join instead.
      if (error && reason === "forgot" && /signups not allowed|not found/i.test(error.message)) {
        const retry = await createClient().auth.signInWithOtp({ email });
        if (retry.error) return friendly(retry.error.message);
      } else if (error) return friendly(error.message);
      setCode("");
      go({ name: "code", email, reason });
    });
  };

  const verify = (reason: Reason) => (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return setError("Enter the 6-digit code from the email.");
    void run(async () => {
      const { error } = await createClient().auth.verifyOtp({ email, token: code, type: "email" });
      if (error) return friendly(error.message);
      // A code sign-in goes straight in; no password screen.
      if (reason === "signin") return void window.location.assign(next);
      setPassword("");
      go({ name: "new-password", reason });
    });
  };

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use a longer password, at least 8 characters.");
    void run(async () => {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) return friendly(error.message);
      window.location.assign(next);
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
      placeholder="you@example.com"
      className="input"
    />
  );
  const submit = (label: string, busyLabel: string) => (
    <button type="submit" disabled={busy} className="btn-primary mt-1 h-12 w-full text-base">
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
        {/* One heading per screen: the page already says "Welcome back", so the step is a bold lead-in. */}
        <p className="text-center text-sm text-muted">
          <strong className="text-ink">{step.reason === "forgot" ? "Pick a new password." : "Create a password."}</strong> Next time, just log in with your email and this password.
        </p>
        <label htmlFor="password" className="label mt-2">
          Password
        </label>
        <PasswordInput value={password} onChange={setPassword} isNew />
        {submit("Save and continue", "Saving…")}
        {errorLine}
        <button type="button" onClick={() => window.location.assign(next)} className="text-sm font-medium text-muted hover:text-ink">
          Skip for now
        </button>
      </form>
    );
  }

  if (step.name === "code") {
    return (
      <form noValidate onSubmit={verify(step.reason)} className="flex flex-col gap-4 text-center">
        <EmptyIcon icon={Mail} />
        <div>
          <p className="font-semibold">Check your email</p>
          <p className="mt-1 text-muted">
            We sent a code to <strong className="text-ink">{step.email}</strong>.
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
        <button type="button" onClick={() => go({ name: "email", reason: step.reason })} className="text-sm font-semibold text-muted hover:text-ink">
          Use a different email or send a new code
        </button>
      </form>
    );
  }

  if (step.name === "email") {
    return (
      <form noValidate onSubmit={sendCode(step.reason)} className="flex flex-col gap-3">
        {/* One heading per screen: the page already has one, so the step is a bold lead-in. */}
        <p className="text-center text-sm text-muted">
          {!(join && step.reason === "join") && (
            <strong className="text-ink">{step.reason === "forgot" ? "Forgot your password?" : step.reason === "signin" ? "Sign in with a code." : "Join Peerpop."} </strong>
          )}
          {step.reason === "forgot"
            ? "We'll email you a code, then you can pick a new password."
            : step.reason === "signin"
              ? "We'll email you a 6-digit code. No password needed."
              : "We'll email you a code. No password needed yet."}
        </p>
        <label htmlFor="email" className="label mt-2">
          Email
        </label>
        {emailInput}
        {submit("Email me a code", "Sending…")}
        {errorLine}
        {join && onBack ? (
          <button type="button" onClick={onBack} className="text-sm font-medium text-muted hover:text-ink">
            Back
          </button>
        ) : (
          <button type="button" onClick={() => go({ name: "password" })} className="text-sm font-medium text-muted hover:text-ink">
            Back to log in
          </button>
        )}
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <GoogleButton next={next} onError={setError} />
      <div className="flex items-center gap-3 text-xs font-medium text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <form noValidate onSubmit={signIn} className="flex flex-col gap-3">
        <label htmlFor="email" className="label">
          Email
        </label>
        {emailInput}
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="label">
            Password
          </label>
          <button type="button" onClick={() => go({ name: "email", reason: "forgot" })} className={`text-sm ${linkButton}`}>
            Forgot password?
          </button>
        </div>
        <PasswordInput value={password} onChange={setPassword} />
        {submit("Log in", "Logging in…")}
        {errorLine}
      </form>
      <button type="button" onClick={() => go({ name: "email", reason: "signin" })} className="btn-secondary -mt-2 h-12 w-full text-base">
        <Mail size={18} aria-hidden /> Email me a code instead
      </button>
    </div>
  );
}
