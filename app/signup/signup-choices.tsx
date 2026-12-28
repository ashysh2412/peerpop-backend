"use client";

import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { type Kind, KindSwitch, authHref, rememberKind } from "@/app/login/account-switch";
import { GoogleButton, friendly } from "@/app/login/login-form";
import { AuthHeading } from "@/components/auth-heading";
import { createClient } from "@/lib/supabase/client";

const CODE_LENGTH = 6;
const TICK_FIRST = "Please tick the box to confirm you're 18 or older.";

/**
 * Joining in two screens: (1) Creator or Brand / Agency, Google or email + the 18+ box, (2) the 6-digit code.
 * Brands and agencies go on to the existing /brands/join registration (it needs their company details).
 */
export function SignupChoices({ initial, next, carry }: { initial: Kind; next: string; carry: [string, string][] }) {
  const [kind, setKind] = useState<Kind>(initial);
  // Must be ticked before Google, Send code or brand registration. Not saved anywhere.
  const [adult, setAdult] = useState(false);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pick(k: Kind) {
    setKind(k);
    setError(null);
    rememberKind(k);
  }

  async function sendCode(to: string) {
    const { error } = await createClient().auth.signInWithOtp({ email: to, options: { shouldCreateUser: true } });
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
    setSentTo(to);
  }

  function toBrandRegistration() {
    if (!adult) return setError(TICK_FIRST);
    const q = new URLSearchParams(carry).toString();
    window.location.assign(q ? `/brands/join?${q}` : "/brands/join");
  }

  if (sentTo) {
    return <VerifyCode email={sentTo} next={next} resend={() => sendCode(sentTo)} onChangeEmail={() => setSentTo(null)} />;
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
        I am 18 or older and agree to the{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-brand-ink">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-brand-ink">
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

  return (
    <div className="flex flex-col gap-5">
      {heading}
      <KindSwitch kind={kind} onPick={pick} />
      {kind === "creator" ? (
        <div className="flex flex-col gap-4">
          {/* Google's own button can't be paused, so until the box is ticked a see-through cover takes the tap. */}
          <div className="relative">
            <GoogleButton next={next} onError={setError} />
            {!adult && <button type="button" onClick={() => setError(TICK_FIRST)} className="absolute inset-0 rounded-full" aria-label="Continue with Google (tick the 18+ box first)" />}
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-muted" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={onSend} className="flex flex-col gap-3" noValidate>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input"
            />
            <div className="mt-1">{ageBox}</div>
            <button type="submit" disabled={busy} className="btn-primary mt-1 h-12 w-full text-base">
              {busy ? "Sending…" : "Send code"}
            </button>
            {errorLine}
          </form>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Google makes creator accounts, so brands and agencies register with a work email and company details. */}
          {ageBox}
          <button type="button" onClick={toBrandRegistration} className="btn-primary h-12 w-full text-base">
            <Mail size={19} aria-hidden />
            Continue with work email
          </button>
          {errorLine}
        </div>
      )}
      <p className="text-center text-sm text-muted">
        Already a member?{" "}
        <Link href={authHref("/login", kind, next)} className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink">
          Sign in
        </Link>
      </p>
    </div>
  );
}

/** "Verify your email": six boxes for the code, then straight in (no password step). */
function VerifyCode({ email, next, resend, onChangeEmail }: { email: string; next: string; resend: () => Promise<string | null>; onChangeEmail: () => void }) {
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
    if (token.length < CODE_LENGTH) return setError("Enter all 6 digits from the email.");
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.verifyOtp({ email, token, type: "email" });
    if (error) {
      setBusy(false);
      return setError(friendly(error.message));
    }
    // Same finish as Google: sets up the profile, and sends new members to Home's welcome.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/auth/finish?next=${encodeURIComponent(next)}`);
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
      <button type="button" onClick={onChangeEmail} aria-label="Back" className="-mt-2 -mb-4 self-start rounded-full p-1.5 text-ink hover:bg-sunken">
        <ArrowLeft size={22} />
      </button>
      <AuthHeading title="Verify your email" />
      <div className="-mt-3 text-center">
        <p className="text-muted">
          Enter the 6-digit code sent to <strong className="block break-words text-ink">{email}</strong>
        </p>
      </div>
      <div className="flex justify-between gap-2" role="group" aria-label="6-digit code">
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
              if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < CODE_LENGTH - 1) boxes.current[i + 1]?.focus();
            }}
            className="input h-14 w-full min-w-0 px-0 text-center text-2xl font-semibold"
          />
        ))}
      </div>
      <button type="submit" disabled={busy} className="btn-primary h-12 w-full text-base">
        {busy ? "Checking…" : "Verify and join"}
      </button>
      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}
      {note && <p className="text-center text-sm text-muted">{note}</p>}
      <div className="flex flex-col items-center gap-3 text-sm font-semibold">
        <button type="button" onClick={onResend} className="text-ink hover:underline">
          Resend code
        </button>
        <button type="button" onClick={onChangeEmail} className="text-ink hover:underline">
          Change email
        </button>
      </div>
    </form>
  );
}
