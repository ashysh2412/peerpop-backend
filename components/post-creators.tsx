import Link from "next/link";
import { getStates } from "@/lib/connections/data";
import { NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { creatorHandles } from "@/lib/feed/creator-links";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "./avatar";
import { ConnectPanel } from "./connect-panel";

type Creator = { user_id: string; handle: string; display_name: string; photo_path: string | null; skills: string[] | null; niches: string[] | null };

/** What someone does, in one word: their first skill (not the catch-all "Content Creator"), else their first niche. */
function oneLine(c: Creator) {
  const skill = (c.skills ?? []).find((s) => s !== "content_creator");
  if (skill) return labelFor(SKILLS, skill);
  if (c.niches?.[0]) return labelFor(NICHES, c.niches[0]);
  return null;
}

/**
 * Under a Peerpop-account post that links to creator profiles: a row of those creators,
 * each with a Connect button, so members connect in one tap without leaving the feed.
 * Only for official accounts, so members can't turn their own posts into Connect lists.
 */
export async function PostCreators({ text, authorId, me }: { text: string; authorId: string; me: string | null }) {
  const handles = creatorHandles(text);
  if (handles.length === 0) return null;
  const supabase = await createClient();
  const [official, found] = await Promise.all([
    supabase.from("official_accounts").select("user_id").eq("user_id", authorId).maybeSingle(),
    supabase.from("creator_profiles").select("user_id, handle, display_name, photo_path, skills, niches").in("handle", handles),
  ]);
  if (!official.data || !found.data?.length) return null;
  const byHandle = new Map((found.data as Creator[]).map((c) => [c.handle, c]));
  const creators = handles.map((h) => byHandle.get(h)).filter((c): c is Creator => !!c && c.user_id !== authorId);
  if (creators.length === 0) return null;
  const states = me ? await getStates(supabase, me, creators.map((c) => c.user_id)) : new Map();

  return (
    <section data-no-post-click className="-mx-4 border-t border-line pt-3 sm:-mx-5 group-data-[editing]:hidden">
      <p className="px-4 text-sm font-bold sm:px-5">
        Connect with creators in this post <span className="font-medium text-muted">· {creators.length}</span>
      </p>
      <ul className="flex snap-x gap-2.5 overflow-x-auto px-4 pt-2.5 pb-3 sm:px-5 [scrollbar-width:thin]">
        {creators.map((c) => {
          const line = oneLine(c);
          return (
            <li key={c.user_id} className="flex w-[150px] shrink-0 snap-start flex-col items-center gap-1 rounded-2xl border border-line bg-surface p-3 text-center">
              <Link href={`/creators/${c.handle}`} className="rounded-full">
                <Avatar path={c.photo_path} name={c.display_name} size={56} />
              </Link>
              <Link href={`/creators/${c.handle}`} className="mt-1 line-clamp-1 w-full text-sm font-bold hover:underline">
                {c.display_name}
              </Link>
              <span className="line-clamp-1 h-4 w-full text-xs text-muted">{line}</span>
              <div className="mt-auto w-full pt-1.5">
                {!me ? (
                  <Link href={`/creators/${c.handle}`} className="btn-secondary btn-sm w-full">
                    View
                  </Link>
                ) : me === c.user_id ? (
                  <span className="inline-flex h-8 items-center text-xs text-muted">That&apos;s you</span>
                ) : (
                  <ConnectPanel otherId={c.user_id} name={c.display_name} state={states.get(c.user_id) ?? { kind: "none" }} compact primary />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
