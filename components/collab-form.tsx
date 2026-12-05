"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { createCollab } from "@/app/collabs/actions";
import { CITIES, NICHES, POPULAR_NICHES, SKILLS, labelFor } from "@/lib/catalog";
import {
  COLLAB_TYPES,
  IDEA_MAX,
  MAX_PARTNER_NICHES,
  PARTNER_GENDERS,
  PARTNER_SIZES,
  collabTitle,
  type CollabType,
  type PartnerSize,
} from "@/lib/collabs/structure";
import type { FormState } from "@/lib/profile/types";
import { CollabFacts, CollabTypeTag } from "./collab-facts";

// The helpers people ask for most; the rest are behind "Aur dekho".
const POPULAR_ROLES = ["editor", "videographer", "photographer", "scriptwriter", "thumbnail_designer", "model"];
// Fewer niche chips up front keeps the form short; "Aur dekho" shows the rest.
const FIRST_NICHES = POPULAR_NICHES.slice(0, 8) as readonly string[];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-1 rounded-full border px-3.5 text-sm font-medium transition-colors ${
        on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:border-[#c9c5bc]"
      }`}
    >
      {on && <Check size={14} strokeWidth={3} aria-hidden />}
      {children}
    </button>
  );
}

/** A row of equal buttons where exactly one is on (like a phone's segmented switch). */
function Segmented<T extends string>({
  value,
  onPick,
  options,
  cols = 3,
}: {
  value: T | null;
  onPick: (v: T) => void;
  options: readonly (readonly [T, React.ReactNode])[];
  cols?: 2 | 3;
}) {
  return (
    <div className={`grid gap-1 rounded-xl bg-sunken p-1 ${cols === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
      {options.map(([v, label]) => {
        const on = value === v;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(v)}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-sm transition-colors ${
              on ? "bg-card font-semibold text-ink shadow-[0_1px_3px_rgba(16,15,25,0.12)] ring-1 ring-ink" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function Block({ title, hint, error, children }: { title: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[15px] font-semibold text-ink">
        {title}
        {hint && <span className="ml-1.5 text-sm font-normal text-muted">{hint}</span>}
      </legend>
      {children}
      {error && <p className="text-sm text-danger">{error}</p>}
    </fieldset>
  );
}

function PostButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Post ho raha hai…" : "Collab post karo"}
    </button>
  );
}

/**
 * "Post a collab" as one short page of taps. Pick the kind of collab first; the rest opens below it.
 * Every answer is from a fixed list, the title is written for the poster, and a live card shows
 * exactly how the post will look. Values go to the server as hidden inputs (they survive a failed submit).
 */
export function CollabForm({ city, missing = [] }: { city: string | null; missing?: readonly string[] }) {
  if (missing.length) return <ProfileFirst missing={missing} />;
  return <TickForm city={city} />;
}

const MISSING_HI: Record<string, string> = { Photo: "Photo", City: "City", Niche: "Niche", Followers: "Followers (Insta ya YouTube)" };

/** Shown instead of the form until the member has what a partner looks at: photo, city, niche, followers. */
function ProfileFirst({ missing }: { missing: readonly string[] }) {
  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <span className="text-4xl" aria-hidden>
        🙋
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold">Pehle apni profile complete karo</p>
        <p className="text-sm text-muted">Partner pehle aapki profile dekhte hain. Bas yeh add karo, phir collab post karo:</p>
      </div>
      <ul className="flex w-full max-w-xs flex-col gap-2 text-left">
        {missing.map((m) => (
          <li key={m} className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-3 py-2.5 text-sm font-medium">
            <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[#cfcbc3]" aria-hidden />
            {MISSING_HI[m] ?? m}
          </li>
        ))}
      </ul>
      <a href="/settings/profile" className="btn-dark h-12 w-full max-w-xs text-base">
        Profile complete karo
      </a>
      <p className="text-xs text-muted">Sirf 1 minute ka kaam 🙏</p>
    </div>
  );
}

function TickForm({ city }: { city: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(createCollab, {});
  const e = state.errors ?? {};
  const [type, setType] = useState<CollabType | null>(null);
  const [niches, setNiches] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [size, setSize] = useState<PartnerSize>("similar");
  const [gender, setGender] = useState<(typeof PARTNER_GENDERS)[number][0]>("any");
  const [where, setWhere] = useState<"online" | "city">("online");
  const [citySlug, setCitySlug] = useState(city ?? "");
  const [idea, setIdea] = useState("");
  const [moreNiches, setMoreNiches] = useState(false);
  const [moreRoles, setMoreRoles] = useState(false);
  const helper = type === "helper";

  const toggle = (list: string[], set: (v: string[]) => void, v: string, max: number) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v]);

  const nicheOptions = moreNiches ? NICHES.map(([v]) => v as string) : [...new Set([...FIRST_NICHES, ...niches])];
  const roleOptions = moreRoles ? SKILLS.map(([v]) => v as string).filter((v) => v !== "content_creator") : [...new Set([...POPULAR_ROLES, ...roles])];
  const finalRoles = helper ? roles : ["content_creator"];

  return (
    <form action={action} className="flex flex-col gap-7">
      <input type="hidden" name="collab_type" value={type ?? ""} />
      {niches.map((v) => (
        <input key={v} type="hidden" name="niches" value={v} />
      ))}
      {helper && roles.map((v) => <input key={v} type="hidden" name="roles_needed" value={v} />)}
      {!helper && <input type="hidden" name="partner_size" value={size} />}
      <input type="hidden" name="partner_gender" value={gender} />
      <input type="hidden" name="where" value={where} />
      {where === "city" && <input type="hidden" name="city_slug" value={citySlug} />}

      <Block title="Kaisa collab chahiye?" error={e.collab_type}>
        <div className="grid grid-cols-2 gap-2">
          {COLLAB_TYPES.map(([v, label, emoji, sub], i) => {
            const on = type === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => setType(v)}
                className={`relative flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors ${
                  i === COLLAB_TYPES.length - 1 ? "col-span-2" : ""
                } ${on ? "border-ink bg-[#fff6cc] ring-1 ring-ink" : "border-line bg-card hover:border-[#c9c5bc]"}`}
              >
                <span className="text-2xl leading-none" aria-hidden>
                  {emoji}
                </span>
                <span className="pr-5 text-sm leading-tight font-semibold">{label}</span>
                <span className="text-xs leading-snug text-muted">{sub}</span>
                {on && (
                  <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-brand" aria-hidden>
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Block>

      {!type ? (
        <p className="-mt-3 text-center text-sm text-muted">👆 Upar se ek chuno, baaki sawaal yahin khulenge.</p>
      ) : (
        <>
          <Block title="Kahan?" hint="kis city mein" error={e.city_slug}>
            <Segmented
              cols={2}
              value={where}
              onPick={setWhere}
              options={[
                ["online", "Online"],
                ["city", city ? labelFor(CITIES, city) : "City mein"],
              ]}
            />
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
          </Block>

          <div className="flex flex-col gap-6 rounded-2xl bg-sunken/70 p-4">
            {helper && (
              <Block title="Kaun chahiye?" hint="3 tak" error={e.roles_needed}>
                <div className="flex flex-wrap gap-2">
                  {roleOptions.map((v) => (
                    <Chip key={v} on={roles.includes(v)} onClick={() => toggle(roles, setRoles, v, 3)}>
                      {labelFor(SKILLS, v)}
                    </Chip>
                  ))}
                  {!moreRoles && (
                    <button type="button" onClick={() => setMoreRoles(true)} className="h-9 px-2 text-sm font-semibold text-ink underline underline-offset-4">
                      Aur dekho
                    </button>
                  )}
                </div>
              </Block>
            )}
            <Block title={helper ? "Aapka niche" : "Partner ka niche"} hint={`${helper ? "optional · " : ""}${MAX_PARTNER_NICHES} tak`} error={e.niches}>
              <div className="flex flex-wrap gap-2">
                {nicheOptions.map((v) => (
                  <Chip key={v} on={niches.includes(v)} onClick={() => toggle(niches, setNiches, v, MAX_PARTNER_NICHES)}>
                    {labelFor(NICHES, v)}
                  </Chip>
                ))}
                {!moreNiches && (
                  <button type="button" onClick={() => setMoreNiches(true)} className="h-9 px-2 text-sm font-semibold text-ink underline underline-offset-4">
                    Aur dekho
                  </button>
                )}
              </div>
            </Block>
            <Block title={helper ? "Male ya female?" : "Partner male ya female?"} error={e.partner_gender}>
              <Segmented value={gender} onPick={setGender} options={PARTNER_GENDERS} />
            </Block>
            {!helper && (
              <Block title="Partner ke kitne followers?" hint="Insta ya YouTube" error={e.partner_size}>
                <Segmented value={size} onPick={setSize} options={PARTNER_SIZES} />
              </Block>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="description" className="text-[15px] font-semibold text-ink">
              Apna idea, ek line mein <span className="text-sm font-normal text-muted">optional</span>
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

          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-muted">Aapka collab aise dikhega</p>
            <div className="flex flex-col gap-2.5 rounded-2xl border border-dashed border-[#cfcbc3] bg-card p-4">
              <CollabTypeTag type={type} />
              <p className="text-base leading-snug font-semibold">{collabTitle(type, niches, finalRoles)}</p>
              <CollabFacts
                collab={{
                  collab_type: type,
                  platform: null,
                  partner_size: helper ? "any" : size,
                  partner_gender: gender,
                  timing: null,
                  city_slug: where === "city" && citySlug ? citySlug : null,
                  roles_needed: finalRoles as never,
                }}
              />
              {idea.trim() && <p className="text-sm text-muted italic">“{idea.trim()}”</p>}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {state.message && (
              <p role="status" className={`text-sm font-medium ${state.ok ? "text-success" : "text-danger"}`}>
                {state.message}
              </p>
            )}
            <PostButton />
            <p className="text-center text-xs text-muted">Post 30 din tak khula rahega, ya jab tak aap band na karo.</p>
          </div>
        </>
      )}
    </form>
  );
}
