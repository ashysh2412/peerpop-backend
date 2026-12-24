import { BadgeCheck, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CITIES, NICHES, labelFor, type Niche } from "@/lib/catalog";
import type { ConnectionState } from "@/lib/connections/data";
import { compactNumber } from "@/lib/format";
import { CARD_MAX, availabilityLabels } from "@/lib/profile/availability";
import { avatarUrl } from "@/lib/profile/avatar";
import { tintFor } from "@/lib/tint";
import { ConnectPanel } from "./connect-panel";

export type CreatorRow = {
  user_id: string;
  handle: string;
  display_name: string;
  photo_path: string | null;
  city_slug: string | null;
  niches: Niche[];
  open_to_collab: boolean;
  /** What they picked as open to (SQL 41); cards show at most two. */
  availability?: string[] | null;
  max_followers: number | null;
  max_followers_verified: boolean;
  has_verified: boolean;
  avg_views: number | null;
  avg_views_verified: boolean;
  /** Did something on Peerpop in the last 7 days (SQL 38). Missing before that SQL is run. */
  active_week?: boolean;
  /** The number shown is from YouTube itself or was checked by Peerpop (SQL 39). */
  followers_checked?: boolean;
  total_count: number;
};

/**
 * A creator as a big photo card: the face first (people pick collab partners by how they look on
 * camera), with name, city and audience over the bottom of the photo, then niches and one action.
 * `viewer` is null when signed out, "me" on your own card, or how you're connected.
 */
export function CreatorCard({ row, viewer }: { row: CreatorRow; viewer: ConnectionState | "me" | "brand" | null }) {
  const url = avatarUrl(row.photo_path);
  const audience =
    row.max_followers === null ? null : `${compactNumber(row.max_followers)} ${row.max_followers_verified ? "subs" : "followers"}`;
  const niches = row.niches.map((n) => labelFor(NICHES, n)).join(" · ");
  // At most two, so a card never fills with badges; "Active this week" counts as one.
  const open = availabilityLabels(row.availability, viewer && viewer !== "me" && row.active_week ? 1 : CARD_MAX);
  return (
    <div className="card flex flex-col overflow-hidden transition-shadow hover:shadow-[0_8px_24px_rgba(16,15,25,0.08)]">
      <Link href={`/creators/${row.handle}`} className="group relative block aspect-[4/5] overflow-hidden">
        {url ? (
          <Image
            src={url}
            alt={row.display_name}
            fill
            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className={`absolute inset-0 flex items-center justify-center ${tintFor(row.display_name)}`}>
            <span className="-mt-8 text-5xl font-semibold text-ink/40 sm:text-7xl">{row.display_name.charAt(0).toUpperCase()}</span>
          </span>
        )}
        {/* Dark fade only over a photo; on the plain colour tile the text is dark instead. */}
        {url && <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />}
        {(open.length > 0 || (viewer && viewer !== "me" && row.active_week)) && (
          <span className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
            {open.map((t) => (
              <span key={t} className="rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-success shadow-sm">
                {t}
              </span>
            ))}
            {/* Signed-in members only: who's likely to answer. Never an "inactive" label. */}
            {viewer && viewer !== "me" && row.active_week && <ActiveThisWeek />}
          </span>
        )}
        <span className={`absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3 sm:p-4 ${url ? "text-white" : "text-ink"}`}>
          <span className="flex items-center gap-1.5 text-base leading-tight font-semibold sm:text-lg">
            <span className="truncate">{row.display_name}</span>
            {row.has_verified && <BadgeCheck size={17} className="shrink-0" aria-label="Verified YouTube channel" />}
          </span>
          <span className={`flex flex-wrap items-center gap-x-3 text-xs sm:text-sm ${url ? "text-white/90" : "text-ink/70"}`}>
            {row.city_slug && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPin size={13} className="shrink-0" /> <span className="truncate">{labelFor(CITIES, row.city_slug)}</span>
              </span>
            )}
            {audience && (
              <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 font-semibold">
                {audience}
                <FollowersBadge checked={!!row.followers_checked} onPhoto={!!url} />
              </span>
            )}
          </span>
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
        <p className="truncate text-sm text-muted">{niches || "Creator"}</p>
        <div className="mt-auto">
          {viewer === "me" ? (
            <Link href="/settings/profile" className="btn-secondary btn-sm w-full">
              Edit profile
            </Link>
          ) : viewer === "brand" ? (
            <Link href={`/creators/${row.handle}`} className="btn-dark btn-sm w-full">
              View profile
            </Link>
          ) : viewer ? (
            <ConnectPanel otherId={row.user_id} name={row.display_name} state={viewer} compact primary />
          ) : (
            <Link href="/login?next=/creators" className="btn-primary btn-sm w-full">
              Sign in to connect
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/** Black pill with a yellow dot: this creator did something on Peerpop in the last 7 days. */
export function ActiveThisWeek({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white shadow-sm ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
      Active this week
    </span>
  );
}

/**
 * Whether a follower number was checked: yellow "Verified" when it came from YouTube itself or
 * Peerpop checked it by hand, a quiet "Unverified" when the creator typed it and nobody checked yet.
 */
export function FollowersBadge({ checked, onPhoto = false, className = "" }: { checked: boolean; onPhoto?: boolean; className?: string }) {
  return checked ? (
    <span className={`inline-flex items-center gap-0.5 rounded-full bg-brand px-1.5 py-0.5 text-xs leading-none font-semibold text-ink ${className}`}>
      <BadgeCheck size={12} aria-hidden /> Verified
    </span>
  ) : (
    <span
      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs leading-none font-medium ${onPhoto ? "bg-white/20 text-white/90" : "bg-ink/10 text-ink/70"} ${className}`}
      title="Typed by the creator, not checked by Peerpop yet"
    >
      Unverified
    </span>
  );
}
