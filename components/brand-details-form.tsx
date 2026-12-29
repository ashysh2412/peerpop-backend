"use client";

import { useActionState, useState } from "react";
import { type DetailsState, saveBrandDetails } from "@/app/brand/actions";
import { ORG_TYPES } from "@/lib/org/catalog";

/** Company details for a brand/agency, asked once before their first brand collab. */
export function BrandDetailsForm({
  next,
  orgType,
  cities,
  industries,
}: {
  next: string;
  /** Already picked (older accounts): not asked again. */
  orgType: string | null;
  cities: [string, string][];
  industries: [string, string][];
}) {
  const [state, action, pending] = useActionState(saveBrandDetails, {} as DetailsState);
  const [type, setType] = useState(orgType ?? "brand");
  const noun = type === "agency" ? "Agency" : "Brand";
  // Every missing field is marked at once, each with its own line (the server still checks everything).
  const [missing, setMissing] = useState<Record<string, string>>({});
  const invalid = (f: string) => (missing[f] || state.field === f ? true : undefined);
  const note = (f: string) => missing[f] && <p className="text-sm text-danger">{missing[f]}</p>;

  function check(e: React.FormEvent<HTMLFormElement>) {
    const v = (k: string) => String(new FormData(e.currentTarget).get(k) ?? "").trim();
    const found: Record<string, string> = {};
    if (v("org_name").length < 2) found.org_name = `Add your ${noun.toLowerCase()} name.`;
    if (v("contact_name").length < 2) found.contact_name = "Add your name.";
    if (!v("industry")) found.industry = "Pick your industry.";
    if (!v("city_slug")) found.city_slug = "Pick your city.";
    if (!v("website") && !v("instagram")) found.website = "Add your website or Instagram (at least one).";
    setMissing(found);
    if (Object.keys(found).length) e.preventDefault();
  }

  return (
    <form action={action} onSubmit={check} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {!orgType && (
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2">You are a</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {ORG_TYPES.map(([value, label, hint]) => {
              const on = type === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 transition ${on ? "border-2 border-ink bg-brand/15" : "border-line hover:border-field"}`}
                >
                  <input type="radio" name="org_type" value={value} checked={on} onChange={() => setType(value)} className="mt-1 h-4 w-4 accent-[#111]" />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">{hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="org_name" className="label">
          {noun} name
        </label>
        <input id="org_name" name="org_name" required maxLength={80} autoComplete="organization" aria-invalid={invalid("org_name")} className="input" />
        {note("org_name")}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact_name" className="label">
          Your name
        </label>
        <input id="contact_name" name="contact_name" required maxLength={80} autoComplete="name" aria-invalid={invalid("contact_name")} className="input" />
        {note("contact_name")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="industry" className="label">
            Industry
          </label>
          <select id="industry" name="industry" required defaultValue="" aria-invalid={invalid("industry")} className="input">
            <option value="">Pick one</option>
            {industries.map(([slug, label]) => (
              <option key={slug} value={slug}>
                {label}
              </option>
            ))}
          </select>
          {note("industry")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="city_slug" className="label">
            City
          </label>
          <select id="city_slug" name="city_slug" required defaultValue="" aria-invalid={invalid("city_slug")} className="input">
            <option value="">Pick one</option>
            {cities.map(([slug, label]) => (
              <option key={slug} value={slug}>
                {label}
              </option>
            ))}
          </select>
          {note("city_slug")}
        </div>
      </div>
      <div className="flex flex-col gap-2.5 rounded-2xl border border-dashed border-line p-3">
        <p className="label">
          Website or Instagram <span className="font-normal text-muted">(at least one)</span>
        </p>
        <input name="website" aria-label="Website" inputMode="url" autoComplete="url" placeholder="yourbrand.com" aria-invalid={invalid("website")} className="input" />
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">@</span>
          <input name="instagram" aria-label="Instagram" autoCapitalize="none" autoCorrect="off" placeholder="yourbrand" aria-invalid={invalid("instagram")} className="input pl-8" />
        </div>
        {note("website")}
      </div>
      <button type="submit" disabled={pending} className="btn-primary mt-1 h-12 w-full text-base">
        {pending ? "Saving…" : "Save and continue"}
      </button>
      {state.error && (
        <p role="alert" className="text-center text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
