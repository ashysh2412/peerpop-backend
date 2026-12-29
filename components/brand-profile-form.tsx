"use client";

import { BriefcaseBusiness, Check, Eye, Globe, Link2, MapPin, Sparkles, Store } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveBrandProfile, setBrandLogo } from "@/app/brand/actions";
import { CITIES, labelFor } from "@/lib/catalog";
import { INDUSTRIES, orgTypeLabel } from "@/lib/org/catalog";
import { ABOUT_MAX } from "@/lib/org/validate";
import type { FormState } from "@/lib/profile/types";
import { Avatar } from "./avatar";
import { InstagramIcon, YouTubeIcon } from "./brand-icons";
import type { BrandLook } from "./brand-profile";
import { PhotoUpload } from "./photo-upload";
import { SaveBar } from "./save-bar";

type Values = { org_name: string; about: string; industry: string; city_slug: string; website: string; instagram: string; youtube: string; linkedin: string };

function Section({ icon: Icon, title, hint, children }: { icon: typeof Store; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-ink" aria-hidden>
          <Icon size={17} />
        </span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error ? <p className="text-sm text-danger">{error}</p> : hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

/** A link field with its icon inside the box on the left. */
function LinkInput({ id, icon, value, onChange, placeholder, error }: { id: string; icon: React.ReactNode; value: string; onChange: (v: string) => void; placeholder: string; error?: string }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 flex -translate-y-1/2 text-muted">{icon}</span>
      <input id={id} name={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-10" aria-invalid={!!error} />
    </div>
  );
}

/**
 * Edit profile for brands and agencies: a yellow header with the logo, then About / What and where /
 * Links cards, and beside them a live preview of how creators see the brand plus what's still missing.
 */
export function BrandProfileForm({ userId, brand }: { userId: string; brand: BrandLook }) {
  const [state, action] = useActionState(saveBrandProfile, {} as FormState);
  const [logo, setLogo] = useState(brand.logo_path);
  const [v, setV] = useState<Values>({
    org_name: brand.org_name ?? "",
    about: brand.about ?? "",
    industry: brand.industry ?? "",
    city_slug: brand.city_slug ?? "",
    website: brand.website_url ?? "",
    instagram: brand.instagram_handle ? `@${brand.instagram_handle}` : "",
    youtube: brand.youtube_url ?? "",
    linkedin: brand.linkedin_url ?? "",
  });
  const set = (k: keyof Values) => (val: string) => setV((cur) => ({ ...cur, [k]: val }));
  const err = (f: string) => state.errors?.[f];
  const kind = orgTypeLabel(brand.org_type);
  const steps: [string, boolean][] = [
    ["Logo", !!logo],
    ["A line about you", v.about.trim().length >= 20],
    ["Website", !!v.website.trim()],
    ["Instagram", !!v.instagram.trim()],
    ["YouTube or LinkedIn", !!(v.youtube.trim() || v.linkedin.trim())],
  ];
  const done = steps.filter(([, ok]) => ok).length;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
        {/* The same yellow cover and round picture as a creator's card, with the logo upload on it. */}
        <section className="card overflow-hidden">
          <div className="h-20 bg-brand-gradient sm:h-24" />
          <div className="-mt-10 flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
            <div className="[&>div>div:first-child]:ring-4 [&>div>div:first-child]:ring-card">
              <PhotoUpload
                userId={userId}
                initialPath={brand.logo_path}
                name="logo"
                noun="logo"
                onUploaded={async (path) => {
                  const r = await setBrandLogo(path);
                  if (r.ok) setLogo(path);
                  return r;
                }}
              />
            </div>
            <p className="text-xs text-muted sm:max-w-[220px] sm:text-right">A square logo works best. Creators see it on your brand deals and your page.</p>
          </div>
        </section>

        <form action={action} className="flex flex-col gap-5">
          <Section icon={Store} title={`About your ${kind.toLowerCase()}`} hint="The first thing creators read on your page.">
            <Field id="org_name" label={`${kind} name`} error={err("org_name")}>
              <input id="org_name" name="org_name" value={v.org_name} onChange={(e) => set("org_name")(e.target.value)} required maxLength={80} className="input" aria-invalid={!!err("org_name")} />
            </Field>
            <Field
              id="about"
              label="About"
              error={err("about")}
              hint={
                <span className="flex justify-between gap-3">
                  <span>What you make or do, and the creators you like to work with.</span>
                  <span className="tabular-nums">
                    {v.about.length}/{ABOUT_MAX}
                  </span>
                </span>
              }
            >
              <textarea
                id="about"
                name="about"
                value={v.about}
                onChange={(e) => set("about")(e.target.value)}
                maxLength={ABOUT_MAX}
                rows={4}
                className="input min-h-28 py-3"
                placeholder={brand.org_type === "agency" ? "We run Instagram campaigns for D2C brands across India." : "Affordable phones and accessories, made in India."}
              />
            </Field>
          </Section>

          <Section icon={MapPin} title="What and where" hint="Helps the right creators find you.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="industry" label="Industry" error={err("industry")}>
                <select id="industry" name="industry" value={v.industry} onChange={(e) => set("industry")(e.target.value)} required className="input">
                  {INDUSTRIES.map(([slug, label]) => (
                    <option key={slug} value={slug}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="city_slug" label="City" error={err("city_slug")}>
                <select id="city_slug" name="city_slug" value={v.city_slug} onChange={(e) => set("city_slug")(e.target.value)} required className="input">
                  {CITIES.map(([slug, label]) => (
                    <option key={slug} value={slug}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Section>

          <Section icon={Link2} title="Links" hint="Creators check these before they say I'm in.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="website" label="Website" error={err("website")}>
                <LinkInput id="website" icon={<Globe size={16} />} value={v.website} onChange={set("website")} placeholder="yourbrand.com" error={err("website")} />
              </Field>
              <Field id="instagram" label="Instagram" error={err("instagram")}>
                <LinkInput id="instagram" icon={<InstagramIcon size={16} />} value={v.instagram} onChange={set("instagram")} placeholder="@yourbrand" error={err("instagram")} />
              </Field>
              <Field id="youtube" label="YouTube" error={err("youtube")}>
                <LinkInput id="youtube" icon={<YouTubeIcon size={16} />} value={v.youtube} onChange={set("youtube")} placeholder="youtube.com/@yourbrand" error={err("youtube")} />
              </Field>
              <Field id="linkedin" label="LinkedIn" error={err("linkedin")}>
                <LinkInput id="linkedin" icon={<BriefcaseBusiness size={16} />} value={v.linkedin} onChange={set("linkedin")} placeholder="linkedin.com/company/yourbrand" error={err("linkedin")} />
              </Field>
            </div>
            <p className="rounded-xl bg-sunken px-3.5 py-2.5 text-xs text-muted">Your email stays private. Creators talk to you only in Peerpop chat.</p>
          </Section>
          <SaveBar state={state} />
        </form>
      </div>

      {/* Live preview and what's left. */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
        <section className="card overflow-hidden">
          <p className="flex items-center gap-1.5 border-b border-line px-4 py-2.5 text-xs font-semibold text-muted">
            <Eye size={14} /> How creators see you
          </p>
          <div className="h-12 bg-brand-gradient" />
          <div className="-mt-7 flex flex-col gap-2 px-4 pb-4">
            <span className="w-fit rounded-full ring-4 ring-card">
              <Avatar path={logo} name={v.org_name || kind} size={56} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{v.org_name || `Your ${kind.toLowerCase()} name`}</p>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <span className="rounded-full bg-brand px-2 py-0.5 font-semibold text-ink">{kind}</span>
                {labelFor(INDUSTRIES, v.industry)} · {labelFor(CITIES, v.city_slug)}
              </p>
            </div>
            <p className={`line-clamp-4 text-sm leading-relaxed ${v.about.trim() ? "text-ink/85" : "text-muted italic"}`}>{v.about.trim() || "Add a line about what you do."}</p>
            <div className="flex flex-wrap gap-1.5">
              {v.website.trim() && (
                <span className="chip h-7 gap-1 px-2.5 text-xs">
                  <Globe size={12} /> Website
                </span>
              )}
              {v.instagram.trim() && (
                <span className="inline-flex h-7 items-center gap-1 rounded-full bg-gradient-to-br from-amber-400 via-pink-500 to-violet-600 px-2.5 text-xs font-semibold text-white">
                  <InstagramIcon size={12} /> Instagram
                </span>
              )}
              {v.youtube.trim() && (
                <span className="chip h-7 gap-1 px-2.5 text-xs">
                  <YouTubeIcon color size={13} /> YouTube
                </span>
              )}
              {v.linkedin.trim() && (
                <span className="chip h-7 gap-1 px-2.5 text-xs">
                  <BriefcaseBusiness size={12} /> LinkedIn
                </span>
              )}
            </div>
          </div>
          {brand.handle && (
            <Link href={`/b/${brand.handle}`} className="flex items-center justify-center gap-1.5 border-t border-line py-2.5 text-sm font-semibold hover:bg-sunken">
              Open your page
            </Link>
          )}
        </section>

        <section className="card flex flex-col gap-3 bg-ink! p-5 text-white">
          <p className="flex items-center gap-2 font-semibold">
            <Sparkles size={16} className="text-brand" /> Profile {done}/{steps.length} done
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
          </div>
          <ul className="flex flex-col gap-1.5 text-sm">
            {steps.map(([label, ok]) => (
              <li key={label} className={`flex items-center gap-2 ${ok ? "text-white/55" : "text-white"}`}>
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${ok ? "bg-brand text-ink" : "border border-white/40"}`}>{ok && <Check size={11} strokeWidth={3} />}</span>
                {label}
              </li>
            ))}
          </ul>
          <p className="text-xs text-white/60">A full profile helps creators trust your brand deal.</p>
        </section>
      </aside>
    </div>
  );
}
