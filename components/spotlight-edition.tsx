import { ArrowRight, ArrowUpRight, MapPin, Play, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ConnectionState } from "@/lib/connections/data";
import { avatarUrl } from "@/lib/profile/avatar";
import type { Edition, EditionCreator, EditionSummary } from "@/lib/spotlight/editions";
import { editionLabel } from "@/lib/spotlight/rules";
import { ConnectPanel } from "./connect-panel";
import { SpotlightStar } from "./spotlight-star";
import { SpotlightPageSeen, SpotlightProfileLink, SpotlightTracked } from "./spotlight-track";
import { VideoEmbed } from "./video-embed";

/** "17 December 2026" in India time. */
export function longDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}

function Photo({ c, priority }: { c: EditionCreator; priority: boolean }) {
  const url = avatarUrl(c.photo_path);
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden bg-white/5">
      {url ? (
        <Image
          src={url}
          alt={c.display_name}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 92vw"
          className="object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-7xl font-semibold text-white/30">{c.display_name.charAt(0)}</span>
      )}
      {/* A soft fall-off into the page, like a film still. */}
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0c0c0c] to-transparent" />
    </div>
  );
}

function Video({ c }: { c: EditionCreator }) {
  if (!c.video) return null;
  // Instagram can't play inside Peerpop: a quiet dark link instead of a bright tile.
  if (c.video.platform === "instagram") {
    return (
      <a
        href={c.video.url}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-3 border border-white/15 px-4 py-3 text-sm text-white/85 transition hover:border-brand hover:text-white"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30">
          <Play size={14} className="ml-0.5 fill-current" strokeWidth={0} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 font-medium">{c.video.title ?? "Featured reel"}</span>
          <span className="text-xs text-white/50">Watch on Instagram</span>
        </span>
        <ArrowUpRight size={16} className="shrink-0 text-white/50" />
      </a>
    );
  }
  return <VideoEmbed video={c.video} />;
}

/**
 * One featured creator: equal size for everyone, no ranking and no follower counts.
 * Photo, name, craft, city, a short intro, their featured video, View Profile and Connect.
 */
function Creator({
  c,
  eventId,
  me,
  state,
  preview,
  index,
}: {
  c: EditionCreator;
  eventId: string;
  me: string | null;
  state: ConnectionState;
  preview: boolean;
  index: number;
}) {
  const href = `/creators/${c.handle}`;
  const delay = { animationDelay: `${300 + index * 140}ms` };
  const photo = preview ? (
    <Photo c={c} priority={index < 3} />
  ) : (
    <SpotlightProfileLink eventId={eventId} userId={c.user_id} href={href} className="block">
      <Photo c={c} priority={index < 3} />
    </SpotlightProfileLink>
  );
  return (
    <article className="group flex animate-rise flex-col" style={delay}>
      {photo}
      <div className="flex flex-1 flex-col gap-4 pt-5">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.18em] text-brand">{c.craft.toUpperCase()}</p>
          <h3 className="mt-1.5 text-3xl leading-[1.05] font-semibold tracking-tight text-white sm:text-[34px]">{c.display_name}</h3>
          {c.city && (
            <p className="mt-1.5 flex items-center gap-1 text-sm text-white/55">
              <MapPin size={13} /> {c.city}
            </p>
          )}
        </div>
        {c.blurb && <p className="text-[15px] leading-relaxed text-white/75">{c.blurb}</p>}
        {c.video && (preview ? <Video c={c} /> : (
          <SpotlightTracked eventId={eventId} userId={c.user_id} kind="video_play">
            <Video c={c} />
          </SpotlightTracked>
        ))}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          {preview ? (
            <span className="btn btn-sm pointer-events-none border border-white/30 text-white">View Profile</span>
          ) : (
            <SpotlightProfileLink
              eventId={eventId}
              userId={c.user_id}
              href={href}
              className="btn btn-sm border border-white/30 text-white transition hover:border-white hover:bg-white hover:text-ink"
            >
              View Profile
            </SpotlightProfileLink>
          )}
          {preview ? (
            <span className="btn-primary btn-sm pointer-events-none">
              <UserPlus size={15} /> Connect
            </span>
          ) : me === c.user_id ? (
            <span className="flex items-center justify-center text-sm text-white/50">That&apos;s you!</span>
          ) : me ? (
            <SpotlightTracked eventId={eventId} userId={c.user_id} kind="connect" className="[&_.text-muted]:text-white/60 [&_.text-success]:text-brand">
              <ConnectPanel otherId={c.user_id} name={c.display_name} state={state} compact primary />
            </SpotlightTracked>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(href)}`} className="btn-primary btn-sm">
              <UserPlus size={15} /> Connect
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * A Peerpop Spotlight edition as an editorial page: dark, cinematic type, large photographs,
 * a fine film grain and Peerpop yellow only as an accent.
 */
export function SpotlightEdition({
  edition: e,
  me,
  states,
  preview = false,
  archive = [],
}: {
  edition: Edition;
  me: string | null;
  states: Map<string, ConnectionState>;
  /** Admin preview of a draft: no tracking and no live buttons. */
  preview?: boolean;
  archive?: EditionSummary[];
}) {
  const n = e.creators.length;
  const cols = n === 1 ? "sm:grid-cols-1 max-w-md" : n === 2 ? "sm:grid-cols-2 max-w-4xl" : n === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";
  const date = longDate(e.published_at) || (preview ? "Not published yet" : "");
  const older = archive.filter((a) => a.id !== e.id);
  return (
    <div className="film-grain overflow-hidden bg-[#0c0c0c] text-white">
      {!preview && <SpotlightPageSeen eventId={e.id} />}
      <header className="relative mx-auto w-full max-w-6xl px-5 pt-14 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
        {/* A single beam of Peerpop yellow, like a stage light. */}
        <span aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[46rem] -translate-x-1/2 animate-fade rounded-full bg-brand/15 blur-3xl" />
        <div className="relative flex animate-rise flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/15 pb-4 text-[12px] font-semibold tracking-[0.2em] text-white/60">
          <span className="flex items-center gap-2 text-brand">
            <SpotlightStar size={18} /> PEERPOP SPOTLIGHT
          </span>
          {e.edition && <span>EDITION {editionLabel(e.edition)}</span>}
          {date && <span className="ml-auto tracking-[0.12em]">{date.toUpperCase()}</span>}
        </div>
        <h1 className="relative mt-10 animate-rise text-[56px] leading-[0.92] font-semibold tracking-[-0.035em] sm:text-[104px] lg:text-[128px]" style={{ animationDelay: "120ms" }}>
          {e.category}
        </h1>
        {e.tagline && (
          <p className="relative mt-5 animate-rise text-2xl font-light tracking-tight text-brand italic sm:text-3xl" style={{ animationDelay: "200ms" }}>
            {e.tagline}
          </p>
        )}
        {e.description.trim() && (
          <p className="relative mt-6 max-w-2xl animate-rise text-base leading-relaxed text-white/70 sm:text-lg" style={{ animationDelay: "260ms" }}>
            {e.description}
          </p>
        )}
      </header>

      <section aria-label="Featured creators" className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
        <div className={`mx-auto grid grid-cols-1 gap-x-8 gap-y-16 ${cols}`}>
          {e.creators.map((c, i) => (
            <Creator key={c.award_id} c={c} eventId={e.id} me={me} state={states.get(c.user_id) ?? { kind: "none" }} preview={preview} index={i} />
          ))}
        </div>
        {n === 0 && <p className="text-white/60">No creators picked yet.</p>}
      </section>

      <section className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-12 sm:px-8">
          <p className="text-[12px] font-semibold tracking-[0.2em] text-brand">EVERY THURSDAY</p>
          <p className="max-w-2xl text-xl leading-snug font-medium tracking-tight sm:text-2xl">
            Peerpop Spotlight celebrates the craft behind great content, whatever the follower count. Your spotlight could be next.
          </p>
        </div>
      </section>

      {older.length > 0 && (
        <section className="border-t border-white/10">
          <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
            <h2 className="text-[12px] font-semibold tracking-[0.2em] text-white/60">PREVIOUS EDITIONS</h2>
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {older.map((a) => (
                <li key={a.id} className="border border-white/10">
                  <Link href={`/spotlight/edition/${a.edition}`} className="group flex h-full flex-col gap-3 p-5 transition hover:bg-white/[0.04]">
                    <span className="text-[11px] font-semibold tracking-[0.2em] text-white/50">
                      EDITION {editionLabel(a.edition)} · {longDate(a.published_at).toUpperCase()}
                    </span>
                    <span className="text-2xl font-semibold tracking-tight">{a.category}</span>
                    {a.tagline && <span className="text-sm text-brand italic">{a.tagline}</span>}
                    <span className="mt-auto flex items-center justify-between pt-2">
                      <span className="flex -space-x-2">
                        {a.photos.slice(0, 5).map((p, i) => {
                          const url = avatarUrl(p.photo_path);
                          return (
                            <span key={i} className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-[#0c0c0c] bg-white/10">
                              {url && <Image src={url} alt={p.name} fill sizes="36px" className="object-cover" />}
                            </span>
                          );
                        })}
                      </span>
                      <ArrowRight size={18} className="text-white/40 transition group-hover:translate-x-1 group-hover:text-brand" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
