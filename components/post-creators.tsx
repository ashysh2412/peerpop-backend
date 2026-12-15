import Link from "next/link";
import { BadgeCheck, ChevronRight } from "lucide-react";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import { creatorGroups } from "@/lib/feed/creator-links";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "./avatar";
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
 * Under a Peerpop-account post that links to creator profiles: the list of those creators
 * (featured for having complete profiles), ending with a button to complete your own.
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
  // Inside the post: a yellow Peerpop card. The point is "these profiles are complete, finish yours":
  // each creator opens their profile, and the card ends with a button to complete your own.
  const row = (list: Creator[], heading: string) => (
    <ul className="mx-3 divide-y divide-line overflow-hidden rounded-2xl border-2 border-ink bg-white sm:mx-4">
      {list.map((c) => {
        const line = [
          oneLine(c, heading),
          c.city_slug ? labelFor(CITIES, c.city_slug) : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li key={c.user_id}>
            <Link
              href={`/creators/${c.handle}`}
              className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface"
            >
              <Avatar path={c.photo_path} name={c.display_name} size={42} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[15px] font-bold">
                  <span className="line-clamp-1">{c.display_name}</span>
                  <BadgeCheck
                    size={16}
                    className="shrink-0 fill-brand text-ink"
                    aria-label="Profile complete"
                  />
                </span>
                {line && (
                  <span className="line-clamp-1 text-xs text-muted">
                    {line}
                  </span>
                )}
              </span>

              <ChevronRight size={16} className="shrink-0 text-muted" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
  const single = shown.length === 1 ? shown[0] : null;

  return (
    <section
      data-no-post-click
      className="overflow-hidden rounded-2xl border-2 border-ink bg-brand group-data-[editing]:hidden"
    >
      {single?.label && (
        <p className="px-4 pt-3.5 text-2xl leading-tight font-black text-ink">
          {single.label}
        </p>
      )}
      <p
        className={`px-4 text-sm font-bold text-ink ${single?.label ? "pt-0.5" : "pt-3"}`}
      >
        ✅ Profile poori, isliye list mein
      </p>
      {single ? (
        <div className="pt-2.5">{row(single.creators, single.label)}</div>
      ) : (
        <CreatorGroupTabs labels={shown.map((g) => g.label || "More")}>
          {shown.map((g) => row(g.creators, g.label))}
        </CreatorGroupTabs>
      )}
      <div className="px-3 pt-3 pb-3.5 sm:px-4">
        <p className="mb-2 text-center text-sm font-bold text-ink">
          Agli list mein aap? Photo, city, niche aur followers add karo.
        </p>
        <Link
          href={me ? "/settings/profile" : "/login"}
          className="btn-dark btn-sm w-full text-brand"
        >
          Apni profile poori karo <ChevronRight size={16} />
        </Link>
      </div>
    </section>
  );
}
