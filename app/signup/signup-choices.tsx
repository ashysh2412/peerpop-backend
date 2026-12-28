"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type Kind, KindSwitch, authHref, rememberKind } from "@/app/login/account-switch";
import { GoogleButton, LoginForm } from "@/app/login/login-form";

/**
 * The first screen of joining: Creator or Brand / Agency, then Google or email.
 * Creators' email join is the same code-then-password flow as before; brands go on to /brands/join.
 */
export function SignupChoices({ initial, next, carry }: { initial: Kind; next: string; carry: [string, string][] }) {
  const [kind, setKind] = useState<Kind>(initial);
  const [withEmail, setWithEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Must be ticked before Google or email. Not saved anywhere: it only unlocks the buttons.
  const [adult, setAdult] = useState(false);
  const needTick = () => setError("Please tick the box to confirm you're 18 or older.");

  function pick(k: Kind) {
    setKind(k);
    setError(null);
    rememberKind(k);
  }

  function continueWithEmail() {
    if (!adult) return needTick();
    if (kind === "creator") {
      setWithEmail(true);
      return;
    }
    const q = new URLSearchParams(carry).toString();
    window.location.assign(q ? `/brands/join?${q}` : "/brands/join");
  }

  if (withEmail) {
    return <LoginForm next={next} join onBack={() => setWithEmail(false)} />;
  }

  return (
    <div className="flex flex-col gap-5">
      <KindSwitch kind={kind} onPick={pick} />
      <div className="flex flex-col gap-3">
        {/* Google sign-in makes a creator account, so brands and agencies join with their work email. */}
        {kind === "creator" && (
          <>
            {/* Google's own button can't be paused, so until the box is ticked a see-through cover takes the tap. */}
            <div className="relative">
              <div className={adult ? "" : "pointer-events-none opacity-60"} aria-hidden={!adult}>
                <GoogleButton next={next} onError={setError} />
              </div>
              {!adult && (
                <button type="button" onClick={needTick} className="absolute inset-0 rounded-full" aria-label="Continue with Google (tick the age box first)" />
              )}
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-muted" aria-hidden>
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}
        <button type="button" onClick={continueWithEmail} aria-disabled={!adult} className={`btn-primary h-12 w-full text-base ${adult ? "" : "opacity-60"}`}>
          <Mail size={19} aria-hidden />
          Continue with email
        </button>
        <label className="mt-1 flex cursor-pointer items-start gap-3 text-left text-sm leading-snug text-ink">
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
            I confirm that I am 18 years or older and agree to the{" "}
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
        {error && (
          <p role="alert" className="text-center text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      <p className="text-center text-xs text-muted">{kind === "brand" ? "Free to join. Brands and agencies join with a work email." : "Free to join."}</p>
      <p className="-mt-2 text-center text-sm text-muted">
        Already a member?{" "}
        <Link href={authHref("/login", kind, next)} className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink">
          Sign in
        </Link>
      </p>
    </div>
  );
}
