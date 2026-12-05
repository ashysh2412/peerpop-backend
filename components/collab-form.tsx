"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { createCollab } from "@/app/collabs/actions";
import { CITIES, NICHES, SKILLS } from "@/lib/catalog";
import { COLLAB_TYPES, PARTNER_GENDERS, PARTNER_SIZES, collabTitle, type CollabType } from "@/lib/collabs/structure";
import type { FormState } from "@/lib/profile/types";
import { CollabFacts, CollabTypeTag } from "./collab-facts";

function PostButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Post ho raha hai…" : "Collab post karo"}
    </button>
  );
}

/** "Post a collab": the dropdown form, or "complete your profile first" for members who can't post yet. */
export function CollabForm({ city, missing = [] }: { city: string | null; missing?: readonly string[] }) {
  if (missing.length) return <ProfileFirst missing={missing} />;
  void city;
  return <TickForm />;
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

function Select({
  label,
  name,
  value,
  onChange,
  options,
  placeholder = "Chuno…",
  error,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
  placeholder?: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[15px] font-semibold text-ink">
        {label}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={(ev) => onChange(ev.target.value)}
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

const TYPE_OPTIONS = COLLAB_TYPES.map(([v, label, emoji]) => [v, `${emoji} ${label}`] as const);
const WHERE_OPTIONS = [["online", "🌐 Online / koi bhi city"], ...CITIES] as const;
const ROLE_OPTIONS = SKILLS.filter(([v]) => v !== "content_creator");

/**
 * "Post a collab" as a few dropdowns, so every collab has the same shape: what kind, where, the
 * partner's niche, gender and followers. The title is written from the answers, and a live card
 * shows exactly how the post will look.
 */
function TickForm() {
  const [state, action] = useActionState<FormState, FormData>(createCollab, {});
  const e = state.errors ?? {};
  const [type, setType] = useState("");
  const [where, setWhere] = useState("");
  const [niche, setNiche] = useState("");
  const [role, setRole] = useState("");
  const [gender, setGender] = useState("");
  const [size, setSize] = useState("");
  const ct = (COLLAB_TYPES.find(([v]) => v === type)?.[0] ?? null) as CollabType | null;
  const helper = ct === "helper";
  const niches = niche ? [niche] : [];
  const finalRoles = helper ? (role ? [role] : []) : ["content_creator"];

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="where" value={!where ? "" : where === "online" ? "online" : "city"} />
      {where && where !== "online" && <input type="hidden" name="city_slug" value={where} />}

      <Select label="Kaisa collab chahiye?" name="collab_type" value={type} onChange={setType} options={TYPE_OPTIONS} error={e.collab_type} />
      {helper && <Select label="Kaun chahiye?" name="roles_needed" value={role} onChange={setRole} options={ROLE_OPTIONS} error={e.roles_needed} />}
      <Select label="Kahan?" name="where_pick" value={where} onChange={setWhere} options={WHERE_OPTIONS} placeholder="City chuno…" error={e.city_slug} />
      <Select label={helper ? "Aapka niche" : "Partner ka niche"} name="niches" value={niche} onChange={setNiche} options={NICHES} error={e.niches} />
      <Select
        label={helper ? "Male ya female?" : "Partner male ya female?"}
        name="partner_gender"
        value={gender}
        onChange={setGender}
        options={PARTNER_GENDERS}
        error={e.partner_gender}
      />
      {!helper && (
        <Select
          label="Partner ke kitne followers? (Insta ya YouTube)"
          name="partner_size"
          value={size}
          onChange={setSize}
          options={PARTNER_SIZES}
          error={e.partner_size}
        />
      )}

      {ct && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-muted">Aapka collab aise dikhega</p>
          <div className="flex flex-col gap-2.5 rounded-2xl border border-dashed border-[#cfcbc3] bg-card p-4">
            <CollabTypeTag type={ct} />
            <p className="text-base leading-snug font-semibold">{collabTitle(ct, niches, finalRoles)}</p>
            <CollabFacts
              collab={{
                collab_type: ct,
                platform: null,
                partner_size: helper ? "any" : ((size || null) as never),
                partner_gender: (gender || null) as never,
                timing: null,
                city_slug: where && where !== "online" ? where : null,
                roles_needed: finalRoles as never,
              }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 pt-1">
        {state.message && (
          <p role="status" className={`text-sm font-medium ${state.ok ? "text-success" : "text-danger"}`}>
            {state.message}
          </p>
        )}
        <PostButton />
        <p className="text-center text-xs text-muted">Post 30 din tak khula rahega, ya jab tak aap band na karo.</p>
      </div>
    </form>
  );
}
