import Link from "next/link";
import { getStates } from "@/lib/connections/data";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { creatorGroups } from "@/lib/feed/creator-links";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "./avatar";
import { ConnectPanel } from "./connect-panel";
import { CreatorGroupTabs } from "./creator-group-tabs";

type Creator = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  skills: string[] | null;
  niches: string[] | null;
  city_slug: string | null;
};

/**
 * What someone does, in one word. Under a category heading ("✂️ Editors") the matching skill or
 * niche comes first; otherwise their first skill (not the catch-all "Content Creator"), else first niche.
 */
function oneLine(c: Creator, heading: string) {
  const h = heading.toLowerCase();
  const fits = ([, label]: readonly [string, string]) =>
    h.includes(label.toLowerCase().replace(/s$/, ""));
  const skill =
    SKILLS.find((s) => fits(s) && c.skills?.includes(s[0])) ??
    NICHES.find((n) => fits(n) && c.niches?.includes(n[0]));
  if (skill) return skill[1];
  const first = (c.skills ?? []).find((s) => s !== "content_creator");
  if (first) return labelFor(SKILLS, first);
  if (c.niches?.[0]) return labelFor(NICHES, c.niches[0]);
  return null;
}

/**
 * Under a Peerpop-account post that links to creator profiles: a row of those creators,
 * each with a Connect button, so members connect in one tap without leaving the feed.
 * Only for official accounts, so members can't turn their own posts into Connect lists.
 */
export async function PostCreators({
  text,
  authorId,
  me,
}: {
  text: string;
  authorId: string;
  me: string | null;
}) {
  const groups = creatorGroups(text);
  const handles = groups.flatMap((g) => g.handles);
  if (handles.length === 0) return null;
  const supabase = await createClient();
  const [official, found] = await Promise.all([
    supabase
      .from("official_accounts")
      .select("user_id")
      .eq("user_id", authorId)
      .maybeSingle(),
    supabase
      .from("creator_profiles")
      .select(
        "user_id, handle, display_name, photo_path, skills, niches, city_slug",
      )
      .in("handle", handles),
  ]);
  if (!official.data || !found.data?.length) return null;
  const byHandle = new Map((found.data as Creator[]).map((c) => [c.handle, c]));
  const pick = (hs: string[]) =>
    hs
      .map((h) => byHandle.get(h))
      .filter((c): c is Creator => !!c && c.user_id !== authorId);
  const shown = groups
    .map((g) => ({ label: g.label, creators: pick(g.handles) }))
    .filter((g) => g.creators.length > 0);
  const creators = shown.flatMap((g) => g.creators);
  if (creators.length === 0) return null;
  const states = me
    ? await getStates(
        supabase,
        me,
        creators.map((c) => c.user_id),
      )
    : new Map();

  const row = (list: Creator[], heading: string) => (
    <ul className="mx-3 mb-3 divide-y divide-line overflow-hidden rounded-2xl border-2 border-ink bg-white sm:mx-4">
      {list.map((c) => {
        const line = [
          oneLine(c, heading),
          c.city_slug ? labelFor(CITIES, c.city_slug) : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li
            key={c.user_id}
            className="flex items-center gap-2.5 px-2.5 py-2.5"
          >
            <Link
              href={`/creators/${c.handle}`}
              className="shrink-0 rounded-full"
            >
              <Avatar path={c.photo_path} name={c.display_name} size={42} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                href={`/creators/${c.handle}`}
                className="line-clamp-1 text-[15px] font-bold hover:underline"
              >
                {c.display_name}
              </Link>
              {line && (
                <p className="line-clamp-1 text-xs text-muted">{line}</p>
              )}
            </div>
            <div className="w-[104px] shrink-0">
              {!me ? (
                <Link
                  href={`/creators/${c.handle}`}
                  className="btn-secondary btn-sm w-full"
                >
                  View
                </Link>
              ) : me === c.user_id ? (
                <span className="inline-flex h-8 items-center text-xs text-muted">
                  That&apos;s you
                </span>
              ) : (
                <ConnectPanel
                  otherId={c.user_id}
                  name={c.display_name}
                  state={states.get(c.user_id) ?? { kind: "none" }}
                  compact
                  primary
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );

  // Inside the post: a yellow Peerpop card with category chips and a tappable list, like the slides.
  return (
    <section
      data-no-post-click
      className="overflow-hidden rounded-2xl border-2 border-ink bg-brand group-data-[editing]:hidden"
    >
      {shown.length === 1 && shown[0].label && (
        <p className="px-4 pt-3.5 text-2xl leading-tight font-black text-ink">{shown[0].label}</p>
      )}
      <p className={`px-4 text-base font-extrabold text-ink ${shown.length === 1 && shown[0].label ? "pt-0.5" : "pt-3"}`}>
        Tap Connect to collab <span className="text-sm font-semibold">· {creators.length} creators</span>
      </p>
      {shown.length > 1 ? (
        <CreatorGroupTabs labels={shown.map((g) => g.label || "More")}>
          {shown.map((g) => row(g.creators, g.label))}
        </CreatorGroupTabs>
      ) : (
        <div className="pt-2.5">{row(creators, shown[0]?.label ?? "")}</div>
      )}
    </section>
  );
}
