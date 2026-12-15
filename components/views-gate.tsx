"use client";

import { Check, Lock } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { type BasicsState, saveBasics } from "@/app/home/basics-actions";
import { CITIES, NICHES } from "@/lib/catalog";
import type { Basic } from "@/lib/profile/basics";

const LABELS: Record<Basic, string> = {
  link: "Instagram / YouTube ID",
  category: "Content category",
  city: "City",
};

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Saving…" : "Save and see who viewed me"}
    </button>
  );
}

function Pick({ name, options, placeholder, error }: { name: Basic; options: readonly (readonly [string, string])[]; placeholder: string; error?: string }) {
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`views-${name}`} className="text-[15px] font-semibold text-ink">
        {LABELS[name]}
      </label>
      <select
        id={`views-${name}`}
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
 * "Complete your profile to see who": shown on the views page in place of the names until the
 * creator has Instagram/YouTube, category and city. Asks only for what's missing, saves to the
 * profile (same as the Home pop-up) and comes back here with the names showing. Sends nothing.
 */
export function ViewsGate({ total, missing, done }: { total: number; missing: Basic[]; done: { field: Basic; value: string }[] }) {
  const [state, action] = useActionState<BasicsState, FormData>(saveBasics, {});
  const e = state.errors ?? {};
  return (
    <section className="card overflow-hidden">
      <div className="bg-brand px-5 pt-5 pb-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink/80">
          <Lock size={15} /> Names are hidden
        </p>
        <h2 className="mt-1 text-xl leading-tight font-bold tracking-tight text-ink">
          {total > 0 ? `Complete your profile to see who viewed you` : "Complete your profile so creators can find you"}
        </h2>
        <p className="mt-1 text-sm text-ink/80">
          {missing.length === 1 ? "Just 1 detail left." : `Just ${missing.length} quick details.`} Creators with a complete profile get more views and collabs.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4 px-5 pt-4 pb-5">
        <input type="hidden" name="after" value="/profile-views" />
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
            <label htmlFor="views-link" className="text-[15px] font-semibold text-ink">
              {LABELS.link}
            </label>
            <input
              id="views-link"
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
    </section>
  );
}
