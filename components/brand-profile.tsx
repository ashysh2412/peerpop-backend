import { BriefcaseBusiness, Eye, Globe, Link2, MapPin, MessageCircle, Pencil, Plus, Search } from "lucide-react";
import Link from "next/link";
import { CITIES, labelFor } from "@/lib/catalog";
import { INDUSTRIES, orgTypeLabel } from "@/lib/org/catalog";
import type { PlatformAccount } from "@/lib/profile/types";
import { AvatarZoom } from "./avatar-zoom";
import { SocialIcons, SocialLinks } from "./social-links";
import { StickyRail } from "./sticky-rail";

/** The brand fields these parts show. Works for the brand's own row and for its public page. */
export type BrandLook = {
  handle: string | null;
  /** Empty for a brand/agency that hasn't added its company details yet (SQL 46). */
  org_type: string | null;
  org_name: string | null;
  industry: string | null;
  city_slug: string | null;
  website_url: string | null;
  instagram_handle: string | null;
  youtube_url: string | null;
  linkedin_url: string | null;
  about: string | null;
  logo_path: string | null;
};

/** The brand's Instagram and YouTube in the shape the creator buttons use, so they look the same. */
export function brandPlatforms(b: Pick<BrandLook, "instagram_handle" | "youtube_url">): PlatformAccount[] {
  const base = { id: "", user_id: "", source: "self_reported" as const, self_followers: null, self_avg_views: null, self_updated_at: null };
  return [
    ...(b.instagram_handle ? [{ ...base, id: "ig", platform: "instagram" as const, handle: b.instagram_handle, url: `https://instagram.com/${b.instagram_handle}` }] : []),
    ...(b.youtube_url ? [{ ...base, id: "yt", platform: "youtube" as const, handle: null, url: b.youtube_url }] : []),
  ];
}

export function brandHref(b: Pick<BrandLook, "handle">) {
  return b.handle ? `/b/${b.handle}` : "/brand/profile";
}

function shortSite(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

/** Left column for brand logins, like the creator one on Home: logo, name, what they do, and shortcuts. */
export function BrandSummary({
  brand,
  collabs,
  chats,
}: {
  brand: BrandLook;
  /** Open brand collabs and chats with creators: the two numbers under the card. */
  collabs: number;
  chats: number;
}) {
  return (
    <StickyRail className="hidden lg:block">
      <aside className="flex flex-col gap-3">
        <section className="card overflow-hidden text-center">
          <div className="h-16 bg-brand-gradient" />
          <div className="-mt-10 flex flex-col items-center px-5 pb-4">
            <AvatarZoom path={brand.logo_path} name={brand.org_name ?? "Brand"} size={80} className="ring-4 ring-card" />
            <Link href={brandHref(brand)} className="mt-2 max-w-full truncate text-lg font-semibold hover:underline">
              {brand.org_name ?? "Your brand"}
            </Link>
            <p className="flex items-center gap-1 text-xs text-muted">
              <span className="rounded-full bg-brand px-2 py-0.5 font-semibold text-ink">{orgTypeLabel(brand.org_type)}</span>
              {brand.city_slug && (
                <>
                  <MapPin size={12} className="ml-1 shrink-0" /> {labelFor(CITIES, brand.city_slug)}
                </>
              )}
            </p>
            {!brand.org_name ? (
              <Link href="/brand/details" className="mt-2 text-sm font-medium text-brand-ink hover:underline">
                + Add your company details
              </Link>
            ) : brand.about ? (
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink/80">{brand.about}</p>
            ) : (
              <Link href="/brand/profile" className="mt-2 text-sm font-medium text-brand-ink hover:underline">
                + Add a line about your {orgTypeLabel(brand.org_type).toLowerCase()}
              </Link>
            )}
            <SocialIcons platforms={brandPlatforms(brand)} className="mt-3 justify-center" />
          </div>
          <dl className="grid grid-cols-2 border-t border-line">
            <Link href="/brand?tab=brands" className="flex flex-col-reverse py-3 transition-colors hover:bg-sunken">
              <dt className="text-xs text-muted">Brand deals</dt>
              <dd className="text-lg font-semibold tabular-nums">{collabs}</dd>
            </Link>
            <Link href="/brand#chats" className="flex flex-col-reverse border-l border-line py-3 transition-colors hover:bg-sunken">
              <dt className="text-xs text-muted">Chats</dt>
              <dd className="text-lg font-semibold tabular-nums">{chats}</dd>
            </Link>
          </dl>
          <div className="flex flex-col gap-2 border-t border-line p-3">
            <Link href="/brand/profile" className="btn-secondary btn-sm w-full">
              <Pencil size={14} /> Edit profile
            </Link>
            {brand.handle && (
              <Link href={brandHref(brand)} className="btn-ghost btn-sm w-full">
                <Eye size={14} /> See how creators see you
              </Link>
            )}
          </div>
        </section>
        <nav className="card flex flex-col p-2 text-sm">
          {[
            ["/brand?tab=brands", BriefcaseBusiness, "My brand deals"],
            ["/creators", Search, "Find creators"],
            ["/brand#chats", MessageCircle, "Chats with creators"],
          ].map(([href, Icon, label]) => {
            const I = Icon as typeof Plus;
            return (
              <Link key={href as string} href={href as string} className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium hover:bg-sunken">
                <I size={16} className="text-muted" /> {label as string}
              </Link>
            );
          })}
        </nav>
      </aside>
    </StickyRail>
  );
}

/** The top of a brand's page: logo, name, Brand/Agency, industry and city, about, and links. */
export function BrandHero({ brand, actions }: { brand: BrandLook; actions?: React.ReactNode }) {
  const industry = labelFor(INDUSTRIES, brand.industry);
  return (
    <section className="card overflow-hidden">
      <div className="h-16 bg-brand-gradient sm:h-20" />
      <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6 md:flex-row md:items-start md:gap-8">
        <div className="min-w-0 flex-1">
          <div className="-mt-10 flex items-end gap-4">
            <AvatarZoom path={brand.logo_path} name={brand.org_name ?? "Brand"} size={96} className="shrink-0 ring-4 ring-card" />
            <div className="min-w-0 pb-1">
              <h1 className="truncate text-2xl font-semibold tracking-tight">{brand.org_name ?? "Your brand"}</h1>
              <p className="flex items-center gap-1.5 text-sm text-ink">
                <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-ink">{orgTypeLabel(brand.org_type)}</span>
                <BriefcaseBusiness size={14} className="text-muted" /> {industry}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="flex items-center gap-1">
              <MapPin size={14} /> {labelFor(CITIES, brand.city_slug)}
            </span>
            {brand.website_url && (
              <a href={brand.website_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-medium text-ink hover:underline">
                <Globe size={14} /> {shortSite(brand.website_url)}
              </a>
            )}
            {brand.linkedin_url && (
              <a href={brand.linkedin_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-medium text-ink hover:underline">
                <Link2 size={14} /> LinkedIn
              </a>
            )}
          </div>
          {brand.about && <p className="mt-3 max-w-2xl text-sm leading-relaxed whitespace-pre-line">{brand.about}</p>}
          <SocialLinks platforms={brandPlatforms(brand)} size="sm" className="mt-3 sm:justify-start" />
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 md:justify-end md:pt-4">{actions}</div>}
      </div>
    </section>
  );
}
