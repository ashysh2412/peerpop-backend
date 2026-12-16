"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { postBrandCollab } from "@/app/brand/actions";
import { BRAND_FOLLOWERS, REQUIREMENT_MAX } from "@/lib/brand-collabs/catalog";
import { CITIES, NICHES } from "@/lib/catalog";
import type { FormState } from "@/lib/profile/types";

function Select({ name, label, options, any, error }: { name: string; label: string; options: readonly (readonly [string, string])[]; any: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[15px] font-semibold text-ink">
        {label}
      </label>
      <select id={name} name={name} required defaultValue="" aria-invalid={!!error} className="input h-12 text-base">
        <option value="" disabled>
          Select
        </option>
        <option value="any">{any}</option>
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

function Post() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark btn-lg w-full">
      {pending ? "Posting…" : "Post brand collab"}
    </button>
  );
}

/** "Post a brand collab": Requirement, City, Niche, Followers. */
export function BrandCollabForm() {
  const [state, action] = useActionState<FormState, FormData>(postBrandCollab, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="requirement" className="text-[15px] font-semibold text-ink">
          Requirement
        </label>
        <input
          id="requirement"
          name="requirement"
          required
          minLength={5}
          maxLength={REQUIREMENT_MAX}
          placeholder="e.g. Unboxing reels for our new phone"
          aria-invalid={!!e.requirement}
          className="input h-12 text-base"
        />
        {e.requirement && <p className="text-sm text-danger">{e.requirement}</p>}
      </div>
      <Select name="city" label="City" options={CITIES} any="Anywhere in India" error={e.city} />
      <Select name="niche" label="Niche" options={NICHES} any="Any niche" error={e.niche} />
      <Select name="followers" label="Followers" options={BRAND_FOLLOWERS.filter(([v]) => v !== "any")} any="Any size" error={e.followers} />
      <div className="flex flex-col gap-2">
        <Post />
        <p className="text-center text-xs text-muted">Your brand collab stays open for 14 days.</p>
        {state.message && !state.ok && <p className="text-center text-sm font-medium text-danger">{state.message}</p>}
      </div>
    </form>
  );
}
