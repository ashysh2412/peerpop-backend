"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandLoginForm } from "./brand-login-form";
import { LoginForm } from "./login-form";

export type Kind = "creator" | "brand";

const KINDS: [Kind, string][] = [
  ["creator", "I'm a Creator"],
  ["brand", "I'm a Brand / Agency"],
];

/**
 * "I'm a Creator | I'm a Brand / Agency", shared by /signup and /login.
 * The picked side is Peerpop yellow, the other plain white. Arrow keys move between the two.
 */
export function KindSwitch({ kind, onPick }: { kind: Kind; onPick: (k: Kind) => void }) {
  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const other: Kind = kind === "creator" ? "brand" : "creator";
    onPick(other);
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-kind="${other}"]`)?.focus();
  }

  return (
    <div role="radiogroup" aria-label="Account type" onKeyDown={onKeyDown} className="flex gap-1 rounded-full border border-line bg-card p-1">
      {KINDS.map(([k, label]) => {
        const on = kind === k;
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            data-kind={k}
            onClick={() => onPick(k)}
            className={`flex-1 rounded-full px-1 py-2.5 text-[13px] leading-tight font-semibold transition-colors sm:px-2 sm:text-sm ${
              on ? "bg-brand text-ink shadow-[0_1px_2px_rgba(16,15,25,0.18)]" : "bg-card text-ink/70 hover:bg-sunken hover:text-ink"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Keep ?as=brand in the address, so a refresh or a shared link opens the same side. */
export function rememberKind(k: Kind) {
  const url = new URL(window.location.href);
  if (k === "brand") url.searchParams.set("as", "brand");
  else url.searchParams.delete("as");
  window.history.replaceState(null, "", url);
}

/** Address of /signup (or /login) that keeps where the person was going and the side they picked. */
export function authHref(path: "/signup" | "/login", kind: Kind, next: string) {
  const params = new URLSearchParams();
  if (kind === "brand") params.set("as", "brand");
  if (next !== "/home" && kind === "creator") params.set("next", next);
  const q = params.toString();
  return q ? `${path}?${q}` : path;
}

/** The sign-in page body: the switch, that side's log in, and "New to Peerpop? Join now". */
export function AccountSwitch({ initial, next }: { initial: Kind; next: string }) {
  const [kind, setKind] = useState<Kind>(initial);
  // The email typed on one side stays when switching to the other.
  const [email, setEmail] = useState("");

  function pick(k: Kind) {
    setKind(k);
    rememberKind(k);
  }

  return (
    <>
      <KindSwitch kind={kind} onPick={pick} />
      {kind === "creator" ? <LoginForm next={next} email={email} onEmail={setEmail} /> : <BrandLoginForm email={email} onEmail={setEmail} />}
      <p className="text-center text-sm text-muted">
        New to Peerpop?{" "}
        <Link href={authHref("/signup", kind, next)} className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink">
          Join now
        </Link>
      </p>
    </>
  );
}
