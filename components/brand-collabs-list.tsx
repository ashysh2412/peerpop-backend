"use client";

import { BriefcaseBusiness, Check, Globe, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { useModalDialog } from "./use-modal-dialog";
import type { FormState } from "@/lib/profile/types";
import { brandImIn, brandWithdraw } from "@/app/brand/actions";
import { brandCollabFacts } from "@/lib/brand-collabs/catalog";
import type { OpenBrandCollab } from "@/lib/brand-collabs/data";
import { closesLabel } from "@/lib/collabs/open-days";
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { INDUSTRIES, orgTypeLabel } from "@/lib/org/catalog";
import { Avatar } from "./avatar";
import { InstagramIcon } from "./brand-icons";

/** Brand Collabs for creators: what brands and agencies need, with "I'm in" on each. */
export function BrandCollabsList({
  collabs,
  now,
  missing = [],
  heading = "h2",
  title = "Brand Collaborations",
}: {
  /** Opportunities → Brand Deals calls them "Brand Deals on Peerpop". */
  title?: string;
  collabs: OpenBrandCollab[];
  now: number;
  /** Profile details still missing (city, niche, Insta page): asked for in a popup before "I'm in". */
  missing?: readonly string[];
  heading?: "h1" | "h2";
}) {
  const Title = heading;
  return (
    <section className="flex flex-col gap-4">
      <div className="card p-5 sm:p-6">
        <Title className={heading === "h1" ? "page-title" : "text-lg font-semibold"}>{title}</Title>
        <p className="mt-1 text-sm text-muted">Brands and agencies post what they need. Tap &quot;I&apos;m in&quot; and they can chat with you here on Peerpop.</p>
      </div>
      {collabs.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 bg-ink! px-5 py-8 text-center text-white">
          <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-brand text-ink" aria-hidden>
            <BriefcaseBusiness size={22} />
          </span>
          <p className="text-base font-semibold">No brand deals open right now</p>
          <p className="text-sm text-white/75">New ones from brands will show up here.</p>
        </div>
      ) : (
        collabs.map((c) => <BrandCollabCard key={c.id} collab={c} now={now} missing={missing} />)
      )}
    </section>
  );
}

function ImInButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary">
      {pending ? "Sending…" : "I'm in"}
    </button>
  );
}

function SaveButton({ label = "Save and say I'm in" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" data-popup disabled={pending} className="btn-dark h-12 w-full text-base">
      {pending ? "Saving…" : label}
    </button>
  );
}

function BrandCollabCard({ collab: c, now, missing }: { collab: OpenBrandCollab; now: number; missing: readonly string[] }) {
  const [state, action] = useActionState<FormState, FormData>(brandImIn, {});
  // The "I'm in" answer that was taken back (a new tap gives a new answer, so it shows as in again).
  const [takenFor, setTakenFor] = useState<FormState | null>(null);
  const [pending, start] = useTransition();
  const popup = useModalDialog();
  const inn = (c.i_am_in || !!state.ok) && takenFor !== state;
  const closes = closesLabel(c.closes_at, now);
  const others = c.interested - (c.i_am_in ? 1 : 0) + (inn ? 1 : 0);
  const e = state.errors ?? {};

  // The server still needs a profile detail: show the popup again with the message.
  useEffect(() => {
    if (e.p_needed && !popup.current?.open) popup.current?.showModal();
    if (state.ok) popup.current?.close();
  }, [state, e.p_needed, popup]);

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    const fromPopup = (ev.nativeEvent as SubmitEvent).submitter?.hasAttribute("data-popup");
    if (missing.length && !fromPopup) {
      ev.preventDefault();
      popup.current?.showModal();
    }
  };

  function withdraw() {
    start(async () => {
      await brandWithdraw(c.id);
      setTakenFor(state);
    });
  }

  return (
    <article id={`deal-${c.id}`} className="card flex scroll-mt-24 flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        {c.org_handle ? (
          <Link href={`/b/${c.org_handle}`} className="shrink-0" aria-label={`${c.org_name}'s page`}>
            <Avatar path={c.org_logo ?? null} name={c.org_name} size={44} />
          </Link>
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-base font-bold text-brand" aria-hidden>
            {c.org_name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          {c.org_handle ? (
            <Link href={`/b/${c.org_handle}`} className="block truncate font-semibold hover:underline">
              {c.org_name}
            </Link>
          ) : (
            <p className="truncate font-semibold">{c.org_name}</p>
          )}
          <p className="truncate text-xs text-muted">
            {orgTypeLabel(c.org_type)} · {labelFor(INDUSTRIES, c.industry)}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-brand">
          <BriefcaseBusiness size={12} /> Brand Deal
        </span>
      </div>
      <h3 className="text-lg leading-snug font-semibold tracking-tight">{c.requirement}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {brandCollabFacts(c).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0 truncate font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {closes && <span>{closes}</span>}
        {others > 0 && <span>{others} interested</span>}
        {c.website_url && (
          <a href={c.website_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-ink">
            <Globe size={12} /> Website
          </a>
        )}
        {c.instagram_handle && (
          <a href={`https://www.instagram.com/${c.instagram_handle}/`} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-ink">
            <InstagramIcon size={12} /> @{c.instagram_handle}
          </a>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {inn ? (
          <>
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-soft px-4 text-sm font-semibold text-brand-ink">
              <Check size={16} strokeWidth={3} /> You&apos;re in
            </span>
            <Link href={`/messages/brand/${c.org_id}`} className="btn-secondary">
              <MessageCircle size={16} /> Message {c.org_type === "agency" ? "agency" : "brand"}
            </Link>
            <button type="button" onClick={withdraw} disabled={pending} className="ml-auto text-sm font-medium text-muted hover:text-ink">
              Take back
            </button>
          </>
        ) : (
          <form action={action} onSubmit={onSubmit} className="contents">
            <input type="hidden" name="collab_id" value={c.id} />
            <ImInButton />
            {missing.length > 0 && <ProfileFirst popup={popup} missing={missing} errors={e} />}
          </form>
        )}
        {state.message && !state.ok && !e.p_needed && <p className="w-full text-sm text-danger">{state.message}</p>}
      </div>
    </article>
  );
}

function Pick({ label, name, options, error }: { label: string; name: string; options: readonly (readonly [string, string])[]; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[15px] font-semibold text-ink">
        {label}
      </label>
      <select id={name} name={name} defaultValue="" aria-invalid={!!error} className="input h-12 text-base">
        <option value="">Select</option>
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

/** "Complete your profile first": only the missing details, inside the I'm in form so saving also says I'm in. */
export function ProfileFirst({
  popup,
  missing,
  errors: e,
  why = "Brands check your profile before they pick you. Add these and your \"I'm in\" is sent right away.",
  save,
}: {
  popup: React.RefObject<HTMLDialogElement | null>;
  missing: readonly string[];
  errors: Record<string, string>;
  /** The grey line under the title. */
  why?: string;
  /** The save button's words. */
  save?: string;
}) {
  return (
    <dialog
      ref={popup}
      aria-label="Complete your profile first"
      onClick={(ev) => ev.target === popup.current && popup.current.close()}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100vw-32px))] overflow-y-auto overscroll-contain rounded-2xl bg-card p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4 p-5">
        <div>
          <p className="text-lg font-semibold">Complete your profile first</p>
          <p className="text-sm text-muted">{why}</p>
        </div>
        {missing.includes("City") && <Pick label="Your city" name="p_city" options={CITIES} error={e.p_city} />}
        {missing.includes("Niche") && <Pick label="Your niche" name="p_niche" options={NICHES} error={e.p_niche} />}
        {missing.includes("Insta page") && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="p_instagram" className="text-[15px] font-semibold text-ink">
                Instagram page link
              </label>
              <input id="p_instagram" name="p_instagram" placeholder="instagram.com/yourname" autoCapitalize="none" autoCorrect="off" className="input h-12 text-base" aria-invalid={!!e.p_instagram} />
              {e.p_instagram && <p className="text-sm text-danger">{e.p_instagram}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="p_followers" className="text-[15px] font-semibold text-ink">
                Followers
              </label>
              <input id="p_followers" name="p_followers" placeholder="e.g. 12,000 or 12K" className="input h-12 text-base" aria-invalid={!!e.p_followers} />
              {e.p_followers && <p className="text-sm text-danger">{e.p_followers}</p>}
            </div>
          </>
        )}
        {e.p_form && <p className="text-sm text-danger">{e.p_form}</p>}
        <SaveButton label={save} />
        <button type="button" onClick={() => popup.current?.close()} className="text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
          Go back
        </button>
      </div>
    </dialog>
  );
}
