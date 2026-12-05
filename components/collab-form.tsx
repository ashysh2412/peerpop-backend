"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { createCollab } from "@/app/collabs/actions";
import { CITIES, NICHES, POPULAR_NICHES, SKILLS, labelFor } from "@/lib/catalog";
import {
  COLLAB_TYPES,
  IDEA_MAX,
  MAX_PARTNER_NICHES,
  PARTNER_SIZES,
  PLATFORMS,
  TIMINGS,
  collabTitle,
  type CollabType,
} from "@/lib/collabs/structure";
import type { FormState } from "@/lib/profile/types";
import { FormMessage, SubmitButton } from "./ui";

// The helpers people ask for most; the rest are behind "More".
const POPULAR_ROLES = ["editor", "videographer", "photographer", "scriptwriter", "thumbnail_designer", "actor", "model", "voiceover"];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors ${
        on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:border-[#c9c5bc]"
      }`}
    >
      {children}
    </button>
  );
}

function Section({ n, title, hint, error, children }: { n: number; title: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="label mb-2">
        {n}. {title}
        {hint && <span className="ml-1.5 font-normal text-muted">{hint}</span>}
      </legend>
      {children}
      {error && <p className="text-sm text-danger">{error}</p>}
    </fieldset>
  );
}

/**
 * "Post a collab" as one page of tick boxes, so every collab has the same shape: what kind, which
 * platform, the partner's niche and size, where, when, and an optional one-line idea. The title is
 * written from the ticks. Values go to the server as hidden inputs (they survive a failed submit).
 */
export function CollabForm({ city }: { city: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(createCollab, {});
  const e = state.errors ?? {};
  const [type, setType] = useState<CollabType | null>(null);
  const [platform, setPlatform] = useState<string | null>(null);
  const [niches, setNiches] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [size, setSize] = useState<string | null>("similar");
  const [where, setWhere] = useState<"online" | "city">("online");
  const [citySlug, setCitySlug] = useState(city ?? "");
  const [timing, setTiming] = useState<string | null>(null);
  const [idea, setIdea] = useState("");
  const [moreNiches, setMoreNiches] = useState(false);
  const [moreRoles, setMoreRoles] = useState(false);
  const helper = type === "helper";

  const toggle = (list: string[], set: (v: string[]) => void, v: string, max?: number) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : max && list.length >= max ? list : [...list, v]);

  const nicheOptions = moreNiches ? NICHES.map(([v]) => v as string) : [...new Set([...POPULAR_NICHES, ...niches])];
  const roleOptions = moreRoles ? SKILLS.map(([v]) => v as string).filter((v) => v !== "content_creator") : [...new Set([...POPULAR_ROLES, ...roles])];
  const preview = type ? collabTitle(type, niches, helper ? roles : ["content_creator"]) : null;
  let n = 0;

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="collab_type" value={type ?? ""} />
      {platform && <input type="hidden" name="platform" value={platform} />}
      {niches.map((v) => (
        <input key={v} type="hidden" name="niches" value={v} />
      ))}
      {helper && roles.map((v) => <input key={v} type="hidden" name="roles_needed" value={v} />)}
      {!helper && size && <input type="hidden" name="partner_size" value={size} />}
      <input type="hidden" name="where" value={where} />
      {where === "city" && <input type="hidden" name="city_slug" value={citySlug} />}
      {timing && <input type="hidden" name="timing" value={timing} />}

      <Section n={++n} title="Kaisa collab chahiye?" error={e.collab_type}>
        <div className="grid gap-2 sm:grid-cols-2">
          {COLLAB_TYPES.map(([v, label, emoji, sub]) => {
            const on = type === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => setType(v)}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  on ? "border-2 border-ink bg-[#fffbea]" : "border-line bg-card hover:border-[#c9c5bc]"
                }`}
              >
                <span className="w-7 text-center text-xl" aria-hidden>
                  {emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-muted">{sub}</span>
                </span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-ink bg-ink text-brand" : "border-[#cfcbc3]"}`}
                  aria-hidden
                >
                  {on && <Check size={12} strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section n={++n} title="Kaunsa platform?" error={e.platform}>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map(([v, label]) => (
            <Chip key={v} on={platform === v} onClick={() => setPlatform(v)}>
              {label}
            </Chip>
          ))}
        </div>
      </Section>

      {helper && (
        <Section n={++n} title="Kaun chahiye?" error={e.roles_needed}>
          <div className="flex flex-wrap gap-2">
            {roleOptions.map((v) => (
              <Chip key={v} on={roles.includes(v)} onClick={() => toggle(roles, setRoles, v, 3)}>
                {labelFor(SKILLS, v)}
              </Chip>
            ))}
            {!moreRoles && (
              <button type="button" onClick={() => setMoreRoles(true)} className="h-9 px-2 text-sm font-semibold text-muted hover:text-ink">
                + Aur
              </button>
            )}
          </div>
        </Section>
      )}

      <Section
        n={++n}
        title={helper ? "Aapka niche" : "Partner ka niche"}
        hint={`${helper ? "optional, " : ""}${MAX_PARTNER_NICHES} tak`}
        error={e.niches}
      >
        <div className="flex flex-wrap gap-2">
          {nicheOptions.map((v) => (
            <Chip key={v} on={niches.includes(v)} onClick={() => toggle(niches, setNiches, v, MAX_PARTNER_NICHES)}>
              {labelFor(NICHES, v)}
            </Chip>
          ))}
          {!moreNiches && (
            <button type="button" onClick={() => setMoreNiches(true)} className="h-9 px-2 text-sm font-semibold text-muted hover:text-ink">
              + Aur
            </button>
          )}
        </div>
      </Section>

      {!helper && (
        <Section n={++n} title="Partner kitna bada?" hint="followers" error={e.partner_size}>
          <div className="flex flex-wrap gap-2">
            {PARTNER_SIZES.map(([v, label]) => (
              <Chip key={v} on={size === v} onClick={() => setSize(v)}>
                {label}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      <Section n={++n} title="Kahan?" error={e.city_slug}>
        <div className="flex flex-wrap gap-2">
          <Chip on={where === "online"} onClick={() => setWhere("online")}>
            Online / koi bhi city
          </Chip>
          <Chip on={where === "city"} onClick={() => setWhere("city")}>
            {city ? `${labelFor(CITIES, city)} mein` : "Kisi city mein"}
          </Chip>
        </div>
        {where === "city" && (
          <select aria-label="City" value={citySlug} onChange={(ev) => setCitySlug(ev.target.value)} className="input">
            <option value="">City chuno</option>
            {CITIES.map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        )}
      </Section>

      <Section n={++n} title="Kab?" error={e.timing}>
        <div className="flex flex-wrap gap-2">
          {TIMINGS.map(([v, label]) => (
            <Chip key={v} on={timing === v} onClick={() => setTiming(v)}>
              {label}
            </Chip>
          ))}
        </div>
      </Section>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="description" className="label">
          {++n}. Apna idea, ek line mein <span className="font-normal text-muted">optional</span>
        </label>
        <input
          id="description"
          name="description"
          value={idea}
          onChange={(ev) => setIdea(ev.target.value)}
          maxLength={IDEA_MAX}
          placeholder="Jaise: Street food reel, Pune vs Indore"
          className="input"
          aria-invalid={!!e.description}
        />
        {e.description && <p className="text-sm text-danger">{e.description}</p>}
      </div>

      {preview && (
        <div className="rounded-xl bg-sunken px-4 py-3 text-sm">
          <span className="text-muted">Aapka collab aise dikhega: </span>
          <span className="font-semibold">{preview}</span>
        </div>
      )}
      <p className="text-sm text-muted">Post 30 din tak khula rahega, ya jab tak aap band na karo.</p>
      <div className="flex items-center gap-4">
        <SubmitButton pendingText="Posting…">Post collab</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
