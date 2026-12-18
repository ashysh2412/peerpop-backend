"use client";

import { Check, Lock } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { type BasicsState, saveBasics } from "@/app/home/basics-actions";
import { ideaCompleteStarted } from "@/app/creative-ideas/actions";
import { CITIES, NICHES } from "@/lib/catalog";
import type { Basic } from "@/lib/profile/basics";

const LABELS: Record<Basic, string> = { link: "Instagram / YouTube ID", category: "Content category", city: "City" };

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Saving…" : "Save and unlock the idea"}
    </button>
  );
}

function Pick({ name, options, placeholder, error }: { name: Basic; options: readonly (readonly [string, string])[]; placeholder: string; error?: string }) {
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`idea-${name}`} className="text-[15px] font-semibold text-ink">
        {LABELS[name]}
      </label>
      <select
        id={`idea-${name}`}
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
 * The lock on a Creative Idea for creators whose profile is missing Instagram/YouTube, category or city:
 * a bottom sheet on phones, a centred box on laptops. "Complete My Profile" shows the same three questions
 * as the Home pop-up (only the missing ones), saves them to the profile, and comes back here with the idea open.
 */
export function CreativeIdeaGate({ edition, after, missing, done, preview = false }: { edition: number; after: string; missing: Basic[]; done: { field: Basic; value: string }[]; preview?: boolean }) {
  const [step, setStep] = useState<"ask" | "form">("ask");
  const [state, action] = useActionState<BasicsState, FormData>(saveBasics, {});
  const e = state.errors ?? {};
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="idea-gate-title">
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-card px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-md sm:rounded-3xl sm:p-6">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden />
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-brand">
          <Lock size={20} />
        </span>
        <h2 id="idea-gate-title" className="mt-3 text-xl leading-tight font-bold tracking-tight">
          Your next creative idea awaits.
        </h2>
        <p className="mt-1.5 text-[15px] text-muted">Complete your creator profile to unlock this idea and all future creative ideas.</p>
        {step === "ask" ? (
          <button
            type="button"
            className="btn-primary mt-5 h-12 w-full text-base"
            onClick={() => {
              if (!preview) ideaCompleteStarted(edition).catch(() => {});
              setStep("form");
            }}
          >
            Complete My Profile
          </button>
        ) : (
          <form action={action} className="mt-5 flex flex-col gap-4">
            <input type="hidden" name="after" value={after} />
            {preview && <input type="hidden" name="preview" value="1" />}
            {done.length > 0 && (
              <ul className="flex flex-col gap-1.5 rounded-2xl bg-sunken px-4 py-3 text-sm">
                {done.map((d) => (
                  <li key={d.field} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink text-brand">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="text-muted">{LABELS[d.field]}:</span>
                    <span className="min-w-0 truncate font-semibold">{d.value}</span>
                  </li>
                ))}
              </ul>
            )}
            {missing.includes("link") && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="idea-link" className="text-[15px] font-semibold text-ink">
                  {LABELS.link}
                </label>
                <input
                  id="idea-link"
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
            {missing.includes("category") && <Pick name="category" options={NICHES} placeholder="Choose your category" error={e.category} />}
            {missing.includes("city") && <Pick name="city" options={CITIES} placeholder="Choose your city" error={e.city} />}
            {e.form && <p className="text-sm text-danger">{e.form}</p>}
            <Submit />
          </form>
        )}
      </div>
    </div>
  );
}
