import { ArrowRight, BadgeCheck, Pin } from "lucide-react";
import Link from "next/link";
import { getStates } from "@/lib/connections/data";
import { NICHES, labelFor } from "@/lib/catalog";
import type { SpotlightBlock, SpotlightCreator } from "@/lib/spotlight/data";
import { PIN_DAYS, PLATFORM_LABEL, editionLabel, shortCount, shortTitle } from "@/lib/spotlight/rules";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "./avatar";
import { ConnectPanel } from "./connect-panel";
import { ShareLinkButton } from "./share-link-button";
import { SpotlightStar } from "./spotlight-star";
import { SpotlightProfileLink, SpotlightSeen } from "./spotlight-track";

/**
 * The inside of a Peerpop Spotlight feed post: a black banner, then every featured creator as an
 * equal card (no ranking) with their photo, niche, count and a Connect button.
 */
export async function SpotlightPost({
  block,
  postId,
  me,
  now,
  preview = false,
}: {
  block: SpotlightBlock;
  postId: string | null;
  me: string | null;
  now: number;
  /** Admin preview: no tracking, no live Connect buttons. */
  preview?: boolean;
}) {
  const states = me && !preview ? await getStates(await createClient(), me, block.creators.map((c) => c.user_id)) : new Map();
  const published = block.published_at ? Date.parse(block.published_at) : null;
  const pinned = published !== null && now - published < PIN_DAYS * 86400000;
  // Everyone the same size, no ranking: one row of 1-3, then rows of 2 or 3.
  const n = block.creators.length;
  const cols = n === 1 ? "grid-cols-1" : n === 2 || n === 4 ? "grid-cols-2" : "grid-cols-3";
  const checked = block.kind !== "edition" && block.creators.some((c) => c.count_source === "admin_checked" && c.follower_count);
  const size = n === 3 || n > 4 ? 76 : 92;
  // Weekly editions celebrate a craft: no counts, and a link to the full Spotlight page.
  const edition = block.kind === "edition" && !!block.edition;
  const day = block.published_at
    ? new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(block.published_at))
    : null;
  // A small star medal on each photo's yellow ring.
  const photo = (c: SpotlightCreator) => (
    <span className="relative inline-block rounded-full bg-brand p-1">
      <span className="block rounded-full border-[3px] border-ink">
        <Avatar path={c.photo_path} name={c.display_name} size={size} />
      </span>
      <span className="absolute -right-0.5 bottom-0 rounded-full border-[3px] border-ink">
        <SpotlightStar size={26} />
      </span>
    </span>
  );
  return (
    // The "black stage": an award-night look in Peerpop yellow and black only.
    <div className="relative overflow-hidden rounded-2xl bg-ink text-white" data-no-post-click>
      {!preview && <SpotlightSeen eventId={block.id} />}
      <span aria-hidden className="absolute top-4 left-5 text-lg text-brand">✦</span>
      <span aria-hidden className="absolute top-12 right-6 text-sm text-brand">✦</span>
      <span aria-hidden className="absolute top-20 left-10 text-[10px] text-brand">✦</span>
      <span aria-hidden className="absolute top-4 right-16 text-[10px] text-brand">✦</span>
      <div className="px-5 pt-6 pb-1 text-center">
        <p className="flex items-center justify-center gap-2 text-xs font-extrabold tracking-[0.2em] text-brand">
          <SpotlightStar size={20} /> PEERPOP SPOTLIGHT
          {edition && <span className="text-white/60">· EDITION {editionLabel(block.edition)}</span>}
        </p>
        {edition ? (
          <>
            <p className="mt-3 text-[32px] leading-none font-semibold tracking-tight sm:text-[40px]">{block.category}</p>
            {block.tagline && <p className="mt-2 text-lg font-light text-brand italic">{block.tagline}</p>}
          </>
        ) : (
          <p className="mt-3 text-2xl leading-tight font-black sm:text-[28px]">
            Celebrating our
            <br />
            <span className="text-brand">{shortTitle(block.title)}</span>
          </p>
        )}
        {(day || pinned) && (
          <p className="mt-1.5 flex items-center justify-center gap-2 text-xs text-white/60">
            {day}
            {pinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 font-semibold text-ink">
                <Pin size={11} /> Pinned
              </span>
            )}
          </p>
        )}
        {block.description.trim() && <p className="mx-auto mt-3 max-w-md text-sm text-white/80">{block.description}</p>}
      </div>
      <ul className={`grid gap-x-2 gap-y-5 px-3 pt-5 pb-4 ${cols}`}>
        {block.creators.map((c) => {
          const niche = edition && c.specialisation ? c.specialisation : c.niches[0] ? labelFor(NICHES, c.niches[0]) : null;
          const count = edition ? null : shortCount(c.follower_count);
          const href = `/creators/${c.handle}`;
          const state = states.get(c.user_id) ?? { kind: "none" as const };
          return (
            <li key={c.award_id} className="flex min-w-0 flex-col items-center gap-0.5 text-center">
              {preview ? (
                photo(c)
              ) : (
                <SpotlightProfileLink eventId={block.id} userId={c.user_id} href={href} className="rounded-full">
                  {photo(c)}
                </SpotlightProfileLink>
              )}
              {preview ? (
                <span className="mt-2 line-clamp-2 text-sm leading-tight font-extrabold sm:text-[15px]">{c.display_name}</span>
              ) : (
                <SpotlightProfileLink eventId={block.id} userId={c.user_id} href={href} className="mt-2 line-clamp-2 text-sm leading-tight font-extrabold hover:underline sm:text-[15px]">
                  {c.display_name}
                </SpotlightProfileLink>
              )}
              {niche && <span className="text-xs text-white/60">{niche}</span>}
              {count && (
                <span className="mt-0.5 inline-flex items-center gap-1 text-lg leading-tight font-black text-brand">
                  {count}
                  {c.count_source === "verified" && <BadgeCheck size={15} aria-label="Verified" />}
                  <span className="text-[11px] font-semibold text-white/60">{c.platform ? PLATFORM_LABEL[c.platform] : ""}</span>
                </span>
              )}
              <div className="mt-auto w-full max-w-[150px] pt-2">
                {preview ? (
                  <span className="btn-primary btn-sm pointer-events-none w-full">Connect</span>
                ) : me && me !== c.user_id ? (
                  <ConnectPanel otherId={c.user_id} name={c.display_name} state={state} compact primary />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {edition && (
        <div className="flex justify-center px-4 pb-5">
          <Link href={preview ? "#" : `/spotlight/edition/${block.edition}`} className="btn-primary">
            Meet This Week&apos;s Creators <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <div className="border-t border-white/10 px-4 py-3 text-center">
        <p className="text-sm text-white/85">{edition ? "Every Thursday, Peerpop celebrates the craft behind great content." : "Discover their work and connect. Your spotlight could be next ✨"}</p>
        {checked && <p className="mt-1 text-[11px] text-white/50">Counts checked by Peerpop on the day.</p>}
      </div>
      {!preview && postId && (
        <div className="flex justify-center border-t border-white/10 py-1 [&_button]:text-white">
          <ShareLinkButton path={`/posts/${postId}`} title={`Peerpop Spotlight: ${block.title}`} />
        </div>
      )}
    </div>
  );
}
