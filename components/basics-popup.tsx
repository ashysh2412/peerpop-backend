"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { type BasicsState, basicsShown, basicsSkipped, saveBasics } from "@/app/home/basics-actions";
import { CITIES, NICHES } from "@/lib/catalog";
import type { Basic } from "@/lib/profile/basics";
import { useModalDialog } from "./use-modal-dialog";

/** Set when the member taps "Skip for now": the popup stays away until the browser tab is closed. */
const SKIP_KEY = "pp-basics-skipped";

/** Where "Skip for now" goes when the creator came from the "Unlock My Collaborations" email. */
const AFTER_EMAIL_SKIP = "/collabs?from=email";

const FIELDS: Record<Basic, { label: string; why: string }> = {
  link: { label: "Instagram / YouTube ID", why: "So other creators can see your work" },
  category: { label: "Content category", why: "To find relevant collaborations" },
  city: { label: "City", why: "To connect you with creators nearby" },
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Saving…" : "Find My Collaborations"}
    </button>
  );
}

function Label({ field, htmlFor }: { field: Basic; htmlFor: string }) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col">
      <span className="text-[15px] font-semibold text-ink">{FIELDS[field].label}</span>
      <span className="text-sm text-muted">{FIELDS[field].why}</span>
    </label>
  );
}

function Select({ name, options, placeholder, error }: { name: Basic; options: readonly (readonly [string, string])[]; placeholder: string; error?: string }) {
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-col gap-1.5">
      <Label field={name} htmlFor={`basics-${name}`} />
      <select
        id={`basics-${name}`}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={!!error}
        className={`input h-12 text-base ${value ? "text-ink" : "text-muted"}`}
      >
        <option value="">{placeholder}</option>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

/**
 * "Let's find your next collaboration!": shown on Home to creators missing their Instagram/YouTube,
 * content category or city. Asks only for what's missing and shows what's already filled in.
 * "Skip for now" hides it for the rest of the visit. `preview` (admins only) shows all three fields and saves nothing.
 * `fromEmail` (opened from the "Unlock My Collaborations" email): shows even if skipped earlier, and skipping opens collabs.
 */
export function BasicsPopup({
  missing,
  done,
  preview = false,
  fromEmail = false,
}: {
  missing: Basic[];
  done: { field: Basic; value: string }[];
  preview?: boolean;
  fromEmail?: boolean;
}) {
  const ref = useModalDialog();
  const router = useRouter();
  const [state, action] = useActionState<BasicsState, FormData>(saveBasics, {});
  const e = state.errors ?? {};

  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    if (!preview && !fromEmail) {
      try {
        if (sessionStorage.getItem(SKIP_KEY)) return;
      } catch {}
    }
    d.showModal();
    if (!preview) basicsShown().catch(() => {});
  }, [ref, preview, fromEmail]);

  function skip() {
    if (!preview) {
      try {
        sessionStorage.setItem(SKIP_KEY, "1");
      } catch {}
      basicsSkipped().catch(() => {});
    }
    ref.current?.close();
    if (fromEmail && !preview) router.push(AFTER_EMAIL_SKIP);
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="basics-title"
      onCancel={(ev) => {
        // Escape counts as "Skip for now".
        ev.preventDefault();
        skip();
      }}
      className="m-auto max-h-[calc(100dvh-24px)] w-[min(440px,calc(100vw-24px))] overflow-y-auto overscroll-contain rounded-3xl bg-card p-0 text-ink shadow-2xl backdrop:bg-black/60"
    >
      {/* Focus lands on the heading, not the first box, so phones don't open the keyboard straight away. */}
      <div className="bg-brand px-6 pt-6 pb-5 outline-none" tabIndex={-1} autoFocus>
        <h2 id="basics-title" className="text-2xl leading-tight font-bold tracking-tight text-ink">
          Let&apos;s find your next collaboration!
        </h2>
        <p className="mt-1.5 text-[15px] text-ink/80">Just a few quick details to help you find the right creators.</p>
      </div>
      <form action={action} className="flex flex-col gap-4 px-6 pt-5 pb-6">
        {preview && <input type="hidden" name="preview" value="1" />}
        {done.length > 0 && (
          <ul className="flex flex-col gap-1.5 rounded-2xl bg-sunken px-4 py-3 text-sm">
            {done.map((d) => (
              <li key={d.field} className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-brand">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span className="text-muted">{FIELDS[d.field].label}:</span>
                <span className="min-w-0 truncate font-semibold">{d.value}</span>
              </li>
            ))}
          </ul>
        )}
        {missing.includes("link") && (
          <div className="flex flex-col gap-1.5">
            <Label field="link" htmlFor="basics-link" />
            <input
              id="basics-link"
              name="link"
              placeholder="@yourname or YouTube link"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={!!e.link}
              className="input h-12 text-base"
            />
            {e.link && <p className="text-sm text-danger">{e.link}</p>}
          </div>
        )}
        {missing.includes("category") && <Select name="category" options={NICHES} placeholder="Choose your category" error={e.category} />}
        {missing.includes("city") && <Select name="city" options={CITIES} placeholder="Choose your city" error={e.city} />}
        {e.form && <p className="text-sm text-danger">{e.form}</p>}
        <div className="flex flex-col gap-2 pt-1">
          <SubmitButton />
          <button type="button" onClick={skip} className="h-10 text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
            Skip for now
          </button>
        </div>
      </form>
    </dialog>
  );
}
