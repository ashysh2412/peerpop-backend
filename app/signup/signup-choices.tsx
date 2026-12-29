"use client";

import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  type Kind,
  KindSwitch,
  authHref,
  rememberKind,
} from "@/app/login/account-switch";
import { GoogleButton, friendly } from "@/app/login/login-form";
import { trackSignupStep, verifyBrandCode } from "@/app/brands/join/actions";
import { AuthHeading } from "@/components/auth-heading";
import { createClient } from "@/lib/supabase/client";

const CODE_LENGTH = 6;
const TICK_FIRST = "Please tick the box to continue.";

/**
 * Joining in two screens: (1) Creator or Brand / Agency, Google or email + the 18+ box, (2) the 6-digit code.
 * Brands and agencies go on to the existing /brands/join registration (it needs their company details).
 */
export function SignupChoices({
  initial,
  next,
  carry,
}: {
  initial: Kind;
  next: string;
  carry: [string, string][];
}) {
  const [kind, setKind] = useState<Kind>(initial);
  // Must be ticked before Google, Send code or brand registration. Not saved anywhere.
  const [adult, setAdult] = useState(false);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  // Brand / Agency "Continue with email" opens the work-email box (the creator side shows it straight away).
  const [brandEmail, setBrandEmail] = useState(false);
  const visit = useRef<string | null>(null);
  const source =
    new URLSearchParams(carry).get("utm_source") ??
    new URLSearchParams(carry).get("source") ??
    new URLSearchParams(carry).get("ref");

  // Admin → Brands & agencies counts visits to the brand side, codes sent and joins (no personal data).
  useEffect(() => {
    if (kind !== "brand" || visit.current) return;
    visit.current = crypto.randomUUID();
    void trackSignupStep("opened", { visitId: visit.current, source });
  }, [kind, source]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pick(k: Kind) {
    setKind(k);
    setError(null);
    rememberKind(k);
  }

  async function sendCode(to: string) {
    const { error } = await createClient().auth.signInWithOtp({
      email: to,
      options: { shouldCreateUser: true },
    });
    return error ? friendly(error.message) : null;
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    if (!adult) return setError(TICK_FIRST);
    const to = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(to)) return setError("Please enter your email.");
    setBusy(true);
    setError(null);
    const problem = await sendCode(to);
    setBusy(false);
    if (problem) return setError(problem);
    if (kind === "brand" && visit.current)
      void trackSignupStep("code_sent", { visitId: visit.current, source });
    setSentTo(to);
  }

  // Creators: check the code in the browser, then /auth/finish sets up their profile.
  // Brands: the server checks the code and makes the brand account together, so it never becomes a creator one.
  async function checkCode(to: string, token: string) {
    if (kind === "brand") {
      const joined = await verifyBrandCode({
        email: to,
        code: token,
        visitId: visit.current ?? "",
        source,
      });
      if (!joined.ok) return joined.error;
      window.location.assign("/brand");
      return null;
    }
    const { error } = await createClient().auth.verifyOtp({
      email: to,
      token,
      type: "email",
    });
    if (error) return friendly(error.message);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/auth/finish?next=${encodeURIComponent(next)}`);
    return null;
  }

  if (sentTo) {
    return (
      <VerifyCode
        email={sentTo}
        check={(token) => checkCode(sentTo, token)}
        resend={() => sendCode(sentTo)}
        onChangeEmail={() => setSentTo(null)}
      />
    );
  }
  const heading = <AuthHeading title="Join Peerpop" />;

  const ageBox = (
    <label className="flex cursor-pointer items-start gap-3 text-left text-sm leading-snug text-ink">
      <input
        type="checkbox"
        checked={adult}
        onChange={(e) => {
          setAdult(e.target.checked);
          setError(null);
        }}
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-[var(--brand)]"
      />
      <span>
        {kind === "brand"
          ? "I am 18 or older, authorised to represent my organisation, and agree to the"
          : "I am 18 or older and agree to the"}{" "}
        <Link
          href="/terms"
          className="underline underline-offset-2 hover:text-brand-ink"
        >
          Terms
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="underline underline-offset-2 hover:text-brand-ink"
        >
          Privacy Policy
        </Link>
        .
      </span>
    </label>
  );
  const errorLine = error && (
    <p role="alert" className="text-center text-sm text-danger">
      {error}
    </p>
  );
  const emailForm = (
    <form onSubmit={onSend} className="flex flex-col gap-3" noValidate>
      <label htmlFor="email" className="label">
        {kind === "brand" ? "Work email" : "Email"}
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={kind === "brand" ? "you@yourbrand.com" : "you@example.com"}
        className="input"
      />
      <div className="mt-1">{ageBox}</div>
      <button
        type="submit"
        disabled={busy}
        className="btn-primary mt-1 h-12 w-full text-base"
      >
        {busy ? "Sending…" : "Send code"}
      </button>
      {errorLine}
    </form>
  );

  return (
    <div className="flex flex-col gap-5">
      {heading}
      <KindSwitch kind={kind} onPick={pick} />
      {kind === "creator" ? (
        <div className="flex flex-col gap-4">
          {/* Google's own button can't be paused, so until the box is ticked a see-through cover takes the tap. */}
          <div className="relative">
            <GoogleButton next={next} onError={setError} />
            {!adult && (
              <button
                type="button"
                onClick={() => setError(TICK_FIRST)}
                className="absolute inset-0 rounded-full"
                aria-label="Continue with Google (tick the 18+ box first)"
              />
            )}
          </div>
          <div
            className="flex items-center gap-3 text-xs font-medium text-muted"
            aria-hidden
          >
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          {emailForm}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Brands' Google sign-in finishes on /auth/brand: a brand account, never a creator one. Company details come before their first brand collab. */}
          <div className="relative">
            <GoogleButton
              next="/brand"
              onError={setError}
              brand
              carry={new URLSearchParams(carry).toString()}
            />
            {!adult && (
              <button
                type="button"
                onClick={() => setError(TICK_FIRST)}
                className="absolute inset-0 rounded-full"
                aria-label="Continue with Google (tick the box first)"
              />
            )}
          </div>
          <div
            className="flex items-center gap-3 text-xs font-medium text-muted"
            aria-hidden
          >
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          {brandEmail ? (
            emailForm
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  adult ? setBrandEmail(true) : setError(TICK_FIRST)
                }
                className="btn-primary h-12 w-full text-base"
              >
                <Mail size={19} aria-hidden />
                Continue with email
              </button>
              {ageBox}
              {errorLine}
            </>
          )}
        </div>
      )}
      <p className="text-center text-sm text-muted">
        Already a member?{" "}
        <Link
          href={authHref("/login", kind, next)}
          className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

/** "Verify your email": six boxes for the code, then straight in (no password step). */
function VerifyCode({
  email,
  check,
  resend,
  onChangeEmail,
}: {
  email: string;
  /** Checks the code and goes on into Peerpop; returns a problem to show, or null. */
  check: (token: string) => Promise<string | null>;
  resend: () => Promise<string | null>;
  onChangeEmail: () => void;
}) {
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  function fill(from: number, text: string) {
    const clean = text.replace(/\D/g, "").slice(0, CODE_LENGTH - from);
    if (!clean) return;
    const nextDigits = [...digits];
    [...clean].forEach((d, i) => (nextDigits[from + i] = d));
    setDigits(nextDigits);
    setError(null);
    boxes.current[Math.min(from + clean.length, CODE_LENGTH - 1)]?.focus();
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const token = digits.join("");
    if (token.length < CODE_LENGTH)
      return setError("Enter all 6 digits from the email.");
    setBusy(true);
    setError(null);
    const problem = await check(token);
    if (problem) {
      setBusy(false);
      setError(problem);
    }
  }

  async function onResend() {
    setNote(null);
    setError(null);
    const problem = await resend();
    if (problem) setError(problem);
    else setNote("New code sent. Check your inbox (and Spam).");
  }

  return (
    <form onSubmit={verify} className="flex flex-col gap-5">
      <button
        type="button"
        onClick={onChangeEmail}
        aria-label="Back"
        className="-mt-2 -mb-4 self-start rounded-full p-1.5 text-ink hover:bg-sunken"
      >
        <ArrowLeft size={22} />
      </button>
      <AuthHeading title="Verify your email" />
      <div className="-mt-3 text-center">
        <p className="text-muted">
          Enter the 6-digit code sent to{" "}
          <strong className="block break-words text-ink">{email}</strong>
        </p>
      </div>
      <div
        className="flex justify-between gap-2"
        role="group"
        aria-label="6-digit code"
      >
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            aria-label={`Digit ${i + 1}`}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            autoFocus={i === 0}
            maxLength={i === 0 ? CODE_LENGTH : 1}
            value={d}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) {
                setDigits((ds) => ds.map((x, j) => (j === i ? "" : x)));
                return;
              }
              fill(i, v.length > 1 && i > 0 ? v.slice(-1) : v);
            }}
            onPaste={(e) => {
              e.preventDefault();
              fill(0, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0)
                boxes.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < CODE_LENGTH - 1)
                boxes.current[i + 1]?.focus();
            }}
            className="input h-14 w-full min-w-0 px-0 text-center text-2xl font-semibold"
          />
        ))}
      </div>
      <button
        type="submit"
        disabled={busy}
        className="btn-primary h-12 w-full text-base"
      >
        {busy ? "Checking…" : "Verify and join"}
      </button>
      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}
      {note && <p className="text-center text-sm text-muted">{note}</p>}
      <div className="flex flex-col items-center gap-3 text-sm font-semibold">
        <button
          type="button"
          onClick={onResend}
          className="text-ink hover:underline"
        >
          Resend code
        </button>
        <button
          type="button"
          onClick={onChangeEmail}
          className="text-ink hover:underline"
        >
          Change email
        </button>
      </div>
    </form>
  );
}
