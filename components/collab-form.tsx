"use client";

import { useActionState, useEffect, useState } from "react";
import { useModalDialog } from "./use-modal-dialog";
import { useFormStatus } from "react-dom";
import { createCollab } from "@/app/collabs/actions";
import { CITIES, NICHES, SKILLS } from "@/lib/catalog";
import { COLLAB_TYPES, PARTNER_GENDERS, PARTNER_SIZES, collabTitle, type CollabType } from "@/lib/collabs/structure";
import { PAY_AMOUNT_MAX, PAY_TYPES } from "@/lib/pay/pay";
import type { FormState } from "@/lib/profile/types";
import { CollabFacts, CollabTypeTag } from "./collab-facts";

function PostButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Posting…" : "Post project"}
    </button>
  );
}

function PopupButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" data-popup disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Posting…" : "Save and post project"}
    </button>
  );
}

/**
 * "Post a collab": a few dropdowns. Members still missing city, niche or Insta page get a popup
 * asking for just those when they tap "Post collab"; saving it posts the collab too.
 */
export function CollabForm({ city, missing = [] }: { city: string | null; missing?: readonly string[] }) {
  void city;
  return <TickForm missing={missing} />;
}

function Select({
  label,
  name,
  value,
  onChange,
  options,
  placeholder = "Select",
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

const TYPE_OPTIONS = COLLAB_TYPES.map(([v, label]) => [v, label] as const);
const WHERE_OPTIONS = [["online", "Any city (online)"], ...CITIES] as const;
const ROLE_OPTIONS = SKILLS.filter(([v]) => v !== "content_creator");

/**
 * "Post a collab" as a few dropdowns, so every collab has the same shape: what kind, where, the
 * partner's niche, gender and followers. The title is written from the answers, and a live card
 * shows exactly how the post will look.
 */
function TickForm({ missing }: { missing: readonly string[] }) {
  const [state, action] = useActionState<FormState, FormData>(createCollab, {});
  const e = state.errors ?? {};
  const popup = useModalDialog();
  const [type, setType] = useState("");
  const [where, setWhere] = useState("");
  const [niche, setNiche] = useState("");
  const [role, setRole] = useState("");
  const [gender, setGender] = useState("");
  const [size, setSize] = useState("");
  const [pay, setPay] = useState("");
  const [pCity, setPCity] = useState("");
  const [pNiche, setPNiche] = useState("");
  const [pInsta, setPInsta] = useState("");
  const [pFollowers, setPFollowers] = useState("");
  const ct = (COLLAB_TYPES.find(([v]) => v === type)?.[0] ?? null) as CollabType | null;
  const helper = ct === "helper";
  const niches = niche ? [niche] : [];
  const finalRoles = helper ? (role ? [role] : []) : ["content_creator"];
  const collabReady = !!ct && !!where && (helper ? !!role : !!niche && !!size);

  // The server said a profile detail is still wrong: show the popup again with the message.
  useEffect(() => {
    if (Object.keys(state.errors ?? {}).some((k) => k.startsWith("p_")) && !popup.current?.open) popup.current?.showModal();
  }, [state, popup]);

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    const fromPopup = (ev.nativeEvent as SubmitEvent).submitter?.hasAttribute("data-popup");
    if (missing.length && collabReady && !fromPopup) {
      ev.preventDefault();
      popup.current?.showModal();
    }
  };

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-5">
      <input type="hidden" name="where" value={!where ? "" : where === "online" ? "online" : "city"} />
      {where && where !== "online" && <input type="hidden" name="city_slug" value={where} />}

      <Select label="Project type" name="collab_type" value={type} onChange={setType} options={TYPE_OPTIONS} error={e.collab_type} />
      {helper && <Select label="Who do you need?" name="roles_needed" value={role} onChange={setRole} options={ROLE_OPTIONS} error={e.roles_needed} />}
      <Select label={helper ? "City" : "Partner's city"} name="where_pick" value={where} onChange={setWhere} options={WHERE_OPTIONS} error={e.city_slug} />
      <Select label={helper ? "Your niche" : "Partner's niche"} name="niches" value={niche} onChange={setNiche} options={NICHES} error={e.niches} />
      <Select
        label={helper ? "Gender" : "Partner's gender"}
        name="partner_gender"
        value={gender}
        onChange={setGender}
        options={PARTNER_GENDERS}
        error={e.partner_gender}
      />
      {!helper && (
        <Select
          label="Partner's followers (Instagram / YouTube)"
          name="partner_size"
          value={size}
          onChange={setSize}
          options={PARTNER_SIZES}
          error={e.partner_size}
        />
      )}
      <Select label="Compensation (optional)" name="pay_type" value={pay} onChange={setPay} options={PAY_TYPES} placeholder="Not specified" error={e.pay_type} />
      {pay && pay !== "unpaid" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pay_amount" className="text-[15px] font-semibold text-ink">
            Amount or range <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="pay_amount" name="pay_amount" maxLength={PAY_AMOUNT_MAX} placeholder="e.g. ₹2,000 per reel" aria-invalid={!!e.pay_amount} className="input h-12 text-base" />
          {e.pay_amount && <p className="text-sm text-danger">{e.pay_amount}</p>}
        </div>
      )}

      {ct && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-muted">Preview of your project</p>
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
                pay_type: (pay || null) as never,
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
        <p className="text-center text-xs text-muted">Your post stays open for 30 days, or until you close it.</p>
      </div>
      {missing.length > 0 && (
        <dialog
          ref={popup}
          aria-labelledby="profile-first-title"
          onClick={(ev) => ev.target === popup.current && popup.current.close()}
          className="m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100vw-32px))] overflow-y-auto overscroll-contain rounded-2xl bg-card p-0 text-ink shadow-2xl backdrop:bg-black/50"
        >
          <div className="flex flex-col gap-4 p-5">
            <div>
              <p id="profile-first-title" className="text-lg font-semibold">
                Complete your profile first
              </p>
              <p className="text-sm text-muted">Add these details and your project will be posted right away.</p>
            </div>
            {missing.includes("City") && (
              <Select label="Your city" name="p_city" value={pCity} onChange={setPCity} options={CITIES} error={e.p_city} />
            )}
            {missing.includes("Niche") && (
              <Select label="Your niche" name="p_niche" value={pNiche} onChange={setPNiche} options={NICHES} error={e.p_niche} />
            )}
            {missing.includes("Insta page") && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="p_instagram" className="text-[15px] font-semibold text-ink">
                    Instagram page link
                  </label>
                  <input
                    id="p_instagram"
                    name="p_instagram"
                    value={pInsta}
                    onChange={(ev) => setPInsta(ev.target.value)}
                    placeholder="instagram.com/yourname"
                    autoCapitalize="none"
                    autoCorrect="off"
                    className="input h-12 text-base"
                    aria-invalid={!!e.p_instagram}
                  />
                  {e.p_instagram && <p className="text-sm text-danger">{e.p_instagram}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="p_followers" className="text-[15px] font-semibold text-ink">
                    Followers
                  </label>
                  <input
                    id="p_followers"
                    name="p_followers"
                    value={pFollowers}
                    onChange={(ev) => setPFollowers(ev.target.value)}
                    placeholder="e.g. 12,000 or 12K"
                    inputMode="text"
                    className="input h-12 text-base"
                    aria-invalid={!!e.p_followers}
                  />
                  {e.p_followers && <p className="text-sm text-danger">{e.p_followers}</p>}
                </div>
              </>
            )}
            {e.p_form && <p className="text-sm text-danger">{e.p_form}</p>}
            <PopupButton />
            <button type="button" onClick={() => popup.current?.close()} className="text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
              Go back
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
