import { Eye, MapPin, Pencil } from "lucide-react";
import { CITIES, labelFor } from "@/lib/catalog";
import Link from "next/link";
import type { PlatformAccount, Profile } from "@/lib/profile/types";
import { AvatarZoom } from "./avatar-zoom";
import { SocialIcons } from "./social-links";
import { StickyRail } from "./sticky-rail";

/** The left-hand column on Home for laptop and wider screens: who you are at a glance, and shortcuts. */
export function ProfileSummary({
  profile,
  connections,
  posts,
  platforms,
  views,
  children,
  stats,
  tip,
}: {
  /** Home: the four numbers (Connections, Profile views, Portfolio items, Posts) instead of the two rows. */
  stats?: React.ReactNode;
  /** Home: one profile tip, only while something is missing. */
  tip?: React.ReactNode;
  /** "Who viewed your profile" numbers; the row is left out where a page doesn't pass them. */
  views?: { total: number; fresh: number };
  profile: Profile;
  connections: number;
  posts: number;
  platforms: PlatformAccount[];
  /** More cards under the profile card (Home adds who just joined). */
  children?: React.ReactNode;
}) {
  // Kept short beside the feed: photo, name, city, a few lines of bio and channels. What you do is on your profile page.
  return (
    <StickyRail className="hidden lg:block">
      <aside className="flex flex-col gap-3">
        <section className="card overflow-hidden text-center">
          <div className="h-16 bg-brand-gradient" />
          <div className="-mt-10 flex flex-col items-center px-5 pb-4">
            <AvatarZoom path={profile.photo_path} name={profile.display_name} size={80} className="ring-4 ring-card" />
            <Link href={`/creators/${profile.handle}`} className="mt-2 max-w-full truncate text-lg font-semibold hover:underline">
              {profile.display_name}
            </Link>
            {profile.city_slug && (
              <p className="flex items-center gap-1 text-xs text-muted">
                <MapPin size={12} className="shrink-0" /> {labelFor(CITIES, profile.city_slug)}
              </p>
            )}
            {profile.bio && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink/80">{profile.bio}</p>}
            <SocialIcons platforms={platforms} addHref="/settings/profile#platforms" className="mt-3 justify-center" />
          </div>
          {stats}
          {tip}
          {!stats && (
            <>
          <dl className="grid grid-cols-2 border-t border-line">
            <Link href="/network" className="flex flex-col-reverse py-3 transition-colors hover:bg-sunken">
              <dt className="text-xs text-muted">Connections</dt>
              <dd className="text-lg font-semibold tabular-nums">{connections}</dd>
            </Link>
            <Link href={`/creators/${profile.handle}`} className="flex flex-col-reverse border-l border-line py-3 transition-colors hover:bg-sunken">
              <dt className="text-xs text-muted">Posts</dt>
              <dd className="text-lg font-semibold tabular-nums">{posts}</dd>
            </Link>
          </dl>
          {views && (
            <Link href="/profile-views" className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-left text-sm transition-colors hover:bg-sunken">
              <Eye size={15} className="shrink-0 text-muted" />
              <span className="flex-1 text-muted">Profile views</span>
              {views.fresh > 0 && <span className="rounded-full bg-ink px-1.5 py-0.5 text-xs leading-none font-semibold text-brand">{views.fresh} new</span>}
              <span className="font-semibold tabular-nums">{views.total}</span>
            </Link>
          )}
            </>
          )}
          <div className="border-t border-line p-3">
            <Link href="/settings/profile" className="btn-secondary btn-sm w-full">
              <Pencil size={14} /> Edit profile
            </Link>
          </div>
        </section>
        {children}
      </aside>
    </StickyRail>
  );
}
