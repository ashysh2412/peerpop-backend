import { BadgeCheck, Pin } from "lucide-react";
import { getStates } from "@/lib/connections/data";
import { NICHES, labelFor } from "@/lib/catalog";
import type { SpotlightBlock } from "@/lib/spotlight/data";
import { PIN_DAYS, PLATFORM_LABEL, shortCount, shortTitle, spotlightDate } from "@/lib/spotlight/rules";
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
  const checked = block.creators.some((c) => c.count_source === "admin_checked" && c.follower_count);
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-ink" data-no-post-click>
      {!preview && <SpotlightSeen eventId={block.id} />}
      <div className="bg-ink px-4 py-3.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-extrabold tracking-wider text-brand">
            <SpotlightStar size={22} /> PEERPOP SPOTLIGHT
          </span>
          {pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-ink">
              <Pin size={11} /> Pinned
            </span>
          )}
        </div>
        <p className="mt-2 text-lg leading-snug font-bold">{shortTitle(block.title)}</p>
        <p className="text-xs text-white/70">
          {[shortTitle(block.title) !== block.category ? block.category : null, block.published_at ? spotlightDate(block.published_at) : null].filter(Boolean).join(" · ")}
        </p>
      </div>
      {block.description.trim() && <p className="px-4 pt-3 text-sm">{block.description}</p>}
      <ul className={`grid gap-2 p-3 ${cols}`}>
        {block.creators.map((c) => {
          const niche = c.niches[0] ? labelFor(NICHES, c.niches[0]) : null;
          const count = shortCount(c.follower_count);
          const href = `/creators/${c.handle}`;
          const state = states.get(c.user_id) ?? { kind: "none" as const };
          return (
            <li key={c.award_id} className="flex min-w-0 flex-col items-center gap-1 rounded-xl border border-line bg-card px-1.5 py-3 text-center sm:px-3">
              {preview ? (
                <Avatar path={c.photo_path} name={c.display_name} size={n >= 3 ? 56 : 64} />
              ) : (
                <SpotlightProfileLink eventId={block.id} userId={c.user_id} href={href} className="rounded-full ring-2 ring-brand ring-offset-2">
                  <Avatar path={c.photo_path} name={c.display_name} size={n >= 3 ? 56 : 64} />
                </SpotlightProfileLink>
              )}
              {preview ? (
                <span className="mt-1 line-clamp-2 text-[13px] leading-tight font-semibold sm:text-sm">{c.display_name}</span>
              ) : (
                <SpotlightProfileLink eventId={block.id} userId={c.user_id} href={href} className="mt-1 line-clamp-2 text-[13px] leading-tight font-semibold sm:text-sm hover:underline">
                  {c.display_name}
                </SpotlightProfileLink>
              )}
              {niche && <span className="text-xs text-muted">{niche}</span>}
              {count && (
                <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold">
                  {count}
                  {c.count_source === "verified" && <BadgeCheck size={13} aria-label="Verified" />}
                  <span className="text-xs font-normal text-muted">{PLATFORM_LABEL[block.platform]}</span>
                </span>
              )}
              <div className="mt-auto w-full pt-1.5">
                {preview ? (
                  <span className="btn-secondary btn-sm pointer-events-none w-full">Connect</span>
                ) : me && me !== c.user_id ? (
                  <ConnectPanel otherId={c.user_id} name={c.display_name} state={state} compact />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {checked && <p className="-mt-1 px-4 pb-2 text-xs text-muted">Counts checked by Peerpop on the day.</p>}
      {!preview && postId && (
        <div className="flex justify-end border-t border-line px-2 py-1">
          <ShareLinkButton path={`/posts/${postId}`} title={`Peerpop Spotlight: ${block.title}`} />
        </div>
      )}
    </div>
  );
}
