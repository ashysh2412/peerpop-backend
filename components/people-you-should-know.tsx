import { ArrowRight, Briefcase, Eye, Languages, MapPin, Pencil, Sparkles, Users, Wrench } from "lucide-react";
import Link from "next/link";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import type { Joiner } from "@/lib/people/data";
import type { PersonToKnow, Reason } from "@/lib/people/reasons";
import type { Profile } from "@/lib/profile/types";
import { Avatar } from "./avatar";
import { ConnectPanel } from "./connect-panel";

/** What someone does, in a few words: their first skill, else "<niche> creator". */
function profession(p: { skills: string[]; niches: string[] }) {
  if (p.skills[0]) return labelFor(SKILLS, p.skills[0]);
  if (p.niches[0]) return `${labelFor(NICHES, p.niches[0])} creator`;
  return "Creator";
}

/** "Just joined" inside the greeting card: newest creators who filled in their city and what they do. Swipe on phones. */
export function JustJoinedCards({ people }: { people: Joiner[] }) {
  if (people.length === 0) return null;
  return (
    <div className="py-4">
      <div className="flex items-center justify-between px-5">
        <h2 className="text-sm font-semibold">Just joined</h2>
        <Link href="/creators?sort=newest" className="text-sm font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <div className="mt-2 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
        {people.map((p) => (
          <div key={p.user_id} className="flex w-[140px] shrink-0 snap-start flex-col items-center gap-1 rounded-2xl border border-line p-3 text-center">
            <Link href={`/creators/${p.handle}`} className="group flex w-full flex-col items-center gap-1">
              <Avatar path={p.photo_path} name={p.display_name} size={52} />
              <span className="mt-1 w-full truncate text-sm font-semibold group-hover:underline">{p.display_name}</span>
              <span className="w-full truncate text-xs text-ink/80">{profession(p)}</span>
              {p.city_slug && (
                <span className="flex w-full items-center justify-center gap-0.5 truncate text-xs text-muted">
                  <MapPin size={11} className="shrink-0" /> {labelFor(CITIES, p.city_slug)}
                </span>
              )}
            </Link>
            <div className="mt-1.5 w-full">
              <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const ICONS: Record<Reason["kind"], typeof MapPin> = {
  mutual: Users,
  city: MapPin,
  industry: Briefcase,
  skill: Wrench,
  language: Languages,
  active: Sparkles,
  new: Sparkles,
};

/** "People You Should Know" (replaced "Your collab Jodi", 23 Dec): up to 6 people, each with up to 2 true reasons. */
export function PeopleYouShouldKnow({ people, title = "People You Should Know" }: { people: PersonToKnow[]; title?: string }) {
  if (people.length === 0) return null;
  return (
    <section className="card overflow-hidden py-4">
      <div className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">Creators and makers to add to your network.</p>
        </div>
        <Link href="/creators" className="shrink-0 text-sm font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      {/* Phones: swipe sideways. Laptops: the top 3 side by side. */}
      <div className="mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:grid lg:grid-cols-3 lg:overflow-visible">
        {people.map((p, i) => (
          <div
            key={p.user_id}
            className={`flex w-[172px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-2xl border border-line p-3 text-center lg:w-auto ${i >= 3 ? "lg:hidden" : ""}`}
          >
            <Link href={`/creators/${p.handle}`} className="group flex w-full flex-col items-center gap-1.5">
              <Avatar path={p.photo_path} name={p.display_name} size={56} />
              <span className="mt-1 w-full truncate text-sm font-semibold group-hover:underline">{p.display_name}</span>
              <span className="-mt-1 w-full truncate text-xs text-muted">
                {[profession(p), p.city_slug ? labelFor(CITIES, p.city_slug) : null].filter(Boolean).join(" · ")}
              </span>
            </Link>
            <ul className="flex w-full flex-col gap-1 rounded-xl bg-brand-soft px-2.5 py-2 text-left text-xs text-ink">
              {p.reasons.slice(0, 2).map((r) => {
                const Icon = ICONS[r.kind];
                return (
                  <li key={r.kind} className="flex items-start gap-1.5 leading-snug">
                    <Icon size={12} className="mt-0.5 shrink-0" /> <span>{r.text}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-auto w-full pt-1">
              <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Network page with no connections yet (23 Dec brief): no big empty message, just people to connect
 * with right here: photo, name, profession, city, the true reason, and Connect.
 */
export function BuildYourNetwork({ people }: { people: PersonToKnow[] }) {
  if (people.length === 0) return null;
  return (
    <section className="card flex flex-col gap-1 p-4 sm:p-5" aria-labelledby="build-network">
      <h2 id="build-network" className="text-base font-semibold">
        Build your network
      </h2>
      <ul className="flex flex-col divide-y divide-line">
        {people.map((p) => {
          const r = p.reasons[0];
          const Icon = ICONS[r.kind];
          return (
            <li key={p.user_id} className="flex items-center gap-3 py-3">
              <Link href={`/creators/${p.handle}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <Avatar path={p.photo_path} name={p.display_name} size={48} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold group-hover:underline">{p.display_name}</span>
                  <span className="block truncate text-xs text-muted">
                    {[profession(p), p.city_slug ? labelFor(CITIES, p.city_slug) : null].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-ink/80">
                    <Icon size={12} className="shrink-0" /> <span className="truncate">{r.text}</span>
                  </span>
                </span>
              </Link>
              <div className="w-[104px] shrink-0">
                <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The profile card's four numbers: Connections, Profile views, Portfolio items (profile videos), Posts. */
export function ProfileStats({
  connections,
  views,
  portfolio,
  posts,
  handle,
}: {
  connections: number;
  views: { total: number; fresh: number } | null;
  portfolio: number;
  posts: number;
  handle: string;
}) {
  const cell = "flex flex-col-reverse py-2.5 transition-colors hover:bg-sunken";
  return (
    <dl className="grid grid-cols-2 border-t border-line">
      <Link href="/network" className={cell}>
        <dt className="text-xs text-muted">Connections</dt>
        <dd className="text-lg font-semibold tabular-nums">{connections}</dd>
      </Link>
      {views ? (
        <Link href="/profile-views" className={`${cell} border-l border-line`}>
          <dt className="flex items-center justify-center gap-1 text-xs text-muted">
            <Eye size={11} /> Profile views
          </dt>
          <dd className="flex items-center justify-center gap-1.5 text-lg font-semibold tabular-nums">
            {views.total}
            {views.fresh > 0 && <span className="rounded-full bg-ink px-1.5 py-0.5 text-xs leading-none font-semibold text-brand">{views.fresh} new</span>}
          </dd>
        </Link>
      ) : (
        <span className={`${cell} border-l border-line`} />
      )}
      <Link href={`/creators/${handle}`} className={`${cell} border-t border-line`}>
        <dt className="text-xs text-muted">Portfolio items</dt>
        <dd className="text-lg font-semibold tabular-nums">{portfolio}</dd>
      </Link>
      <Link href={`/creators/${handle}`} className={`${cell} border-t border-l border-line`}>
        <dt className="text-xs text-muted">Posts</dt>
        <dd className="text-lg font-semibold tabular-nums">{posts}</dd>
      </Link>
    </dl>
  );
}

/** The one profile tip, only while something is missing. Completed profiles never see it. */
export function profileTip(p: Pick<Profile, "photo_path" | "city_slug" | "niches" | "skills">): string | null {
  if (!p.niches.length && !p.skills.length) return "Add what you do so the right people find you";
  if (!p.city_slug) return "Add your city to meet creators near you";
  if (!p.photo_path) return "Add a profile photo so people recognise you";
  return null;
}

export function ProfileTip({ text, card }: { text: string | null; card?: boolean }) {
  if (!text) return null;
  return (
    <Link
      href="/settings/profile"
      className={`flex items-center gap-2 px-4 py-2.5 text-left text-sm font-medium transition-colors ${card ? "rounded-2xl bg-card shadow-sm hover:bg-sunken" : "border-t border-line bg-brand/15 hover:bg-brand/25"}`}
    >
      <Pencil size={14} className="shrink-0" /> <span className="flex-1">{text}</span> <ArrowRight size={14} className="shrink-0" />
    </Link>
  );
}

/** Laptops: People You Should Know as a short list under the profile card (left column). */
export function PeopleRail({ people }: { people: PersonToKnow[] }) {
  if (people.length === 0) return null;
  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">People You Should Know</h2>
        <Link href="/creators" className="text-xs font-semibold text-brand-ink hover:underline">
          See all
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {people.slice(0, 4).map((p) => {
          const r = p.reasons[0];
          const Icon = ICONS[r.kind];
          return (
            <li key={p.user_id} className="flex flex-col gap-2">
              <Link href={`/creators/${p.handle}`} className="group flex min-w-0 items-center gap-2.5">
                <Avatar path={p.photo_path} name={p.display_name} size={36} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold group-hover:underline">{p.display_name}</span>
                  <span className="block truncate text-xs text-muted">{profession(p)}</span>
                </span>
              </Link>
              <span className="flex items-center gap-1.5 text-xs text-ink/80">
                <Icon size={12} className="shrink-0" /> <span className="truncate">{r.text}</span>
              </span>
              <ConnectPanel otherId={p.user_id} name={p.display_name} state={{ kind: "none" }} compact />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Someone new viewed your profile: one strip on Home (the total is always on the profile card and in your photo menu). */
export function ViewsStrip({ fresh }: { fresh: number }) {
  if (fresh <= 0) return null;
  return (
    <Link href="/profile-views" className="flex items-center gap-3 rounded-2xl bg-brand px-3 py-2.5 text-sm font-semibold text-ink transition hover:brightness-95">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-brand">
        <Eye size={14} />
      </span>
      <span className="min-w-0 flex-1 truncate">{fresh === 1 ? "1 new person viewed your profile" : `${fresh} new people viewed your profile`}</span>
      <span className="shrink-0">See who</span>
    </Link>
  );
}
