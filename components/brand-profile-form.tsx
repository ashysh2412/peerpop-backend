"use client";

import { useActionState } from "react";
import { saveBrandProfile, setBrandLogo } from "@/app/brand/actions";
import { CITIES } from "@/lib/catalog";
import { INDUSTRIES } from "@/lib/org/catalog";
import { ABOUT_MAX } from "@/lib/org/validate";
import type { FormState } from "@/lib/profile/types";
import type { BrandLook } from "./brand-profile";
import { PhotoUpload } from "./photo-upload";
import { SaveBar } from "./save-bar";

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error ? <p className="text-sm text-danger">{error}</p> : hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Edit profile for brands and agencies: the same look as the creator settings, with brand fields. */
export function BrandProfileForm({ userId, brand }: { userId: string; brand: BrandLook }) {
  const [state, action] = useActionState(saveBrandProfile, {} as FormState);
  const err = (f: string) => state.errors?.[f];
  const kind = brand.org_type === "agency" ? "agency" : "brand";
  return (
    <div className="flex flex-col gap-5">
      <section className="card flex flex-col gap-4 p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Logo</h2>
        <PhotoUpload userId={userId} initialPath={brand.logo_path} name="logo" noun="logo" onUploaded={setBrandLogo} />
        <p className="text-xs text-muted">Creators see it on your brand collabs and your page. A square image works best.</p>
      </section>

      <form action={action} className="card flex flex-col gap-4 p-5 sm:p-6">
        <h2 className="text-lg font-semibold">About your {kind}</h2>
        <Field id="org_name" label={kind === "agency" ? "Agency name" : "Brand name"} error={err("org_name")}>
          <input id="org_name" name="org_name" defaultValue={brand.org_name} required maxLength={80} className="input" aria-invalid={!!err("org_name")} />
        </Field>
        <Field id="about" label="About" hint={`What you make or do, and the creators you like to work with. Up to ${ABOUT_MAX} letters.`} error={err("about")}>
          <textarea id="about" name="about" defaultValue={brand.about ?? ""} maxLength={ABOUT_MAX} rows={4} className="input min-h-28 py-3" placeholder={kind === "agency" ? "We run Instagram campaigns for D2C brands across India." : "Affordable phones and accessories, made in India."} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="industry" label="Industry" error={err("industry")}>
            <select id="industry" name="industry" defaultValue={brand.industry} required className="input">
              {INDUSTRIES.map(([slug, label]) => (
                <option key={slug} value={slug}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="city_slug" label="City" error={err("city_slug")}>
            <select id="city_slug" name="city_slug" defaultValue={brand.city_slug} required className="input">
              {CITIES.map(([slug, label]) => (
                <option key={slug} value={slug}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <h2 className="mt-2 text-lg font-semibold">Links</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="website" label="Website" error={err("website")}>
            <input id="website" name="website" defaultValue={brand.website_url ?? ""} placeholder="yourbrand.com" className="input" aria-invalid={!!err("website")} />
          </Field>
          <Field id="instagram" label="Instagram" error={err("instagram")}>
            <input id="instagram" name="instagram" defaultValue={brand.instagram_handle ? `@${brand.instagram_handle}` : ""} placeholder="@yourbrand" className="input" aria-invalid={!!err("instagram")} />
          </Field>
          <Field id="youtube" label="YouTube" error={err("youtube")}>
            <input id="youtube" name="youtube" defaultValue={brand.youtube_url ?? ""} placeholder="youtube.com/@yourbrand" className="input" aria-invalid={!!err("youtube")} />
          </Field>
          <Field id="linkedin" label="LinkedIn" error={err("linkedin")}>
            <input id="linkedin" name="linkedin" defaultValue={brand.linkedin_url ?? ""} placeholder="linkedin.com/company/yourbrand" className="input" aria-invalid={!!err("linkedin")} />
          </Field>
        </div>
        <p className="text-xs text-muted">Your email stays private. Creators talk to you only in Peerpop chat.</p>
        <SaveBar state={state} />
      </form>
    </div>
  );
}
