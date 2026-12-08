import { ArrowRight, Calendar, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { CITIES, NICHES, SKILLS, labelFor } from "@/lib/catalog";
import type { Collab } from "@/lib/collabs/data";
import { closesLabel } from "@/lib/collabs/open-days";
import { Avatar } from "./avatar";
import { CollabFacts, CollabTypeTag } from "./collab-facts";
import { FitsYou } from "./fits-you";
import { RepliesFast } from "./replies-fast";
import { updatedLabel } from "./youtube-stats";

export function shootLabel(date: string | null) {
  if (!date) return null;
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * An open collab in the Collabs grid. Reads top to bottom: who and when, what it is, who they need
 * (warm, the part you act on), what kind of content (quiet), then where and when it's shot.
 */
export function CollabCard({
  collab,
  now,
  mine,
  fast,
  fits,
}: {
  collab: Collab;
  now: number;
  /** The poster answers "I'm in" within a few days. */
  fast?: boolean;
  /** The poster asked for someone like the viewer. */
  fits?: boolean;
  /** On "My collabs": the top line shows how it's doing instead of your own name. */
  mine?: { open: boolean; waiting: number };
}) {
  const author = collab.author!;
  const shoot = shootLabel(collab.shoot_date);
  const closes = collab.status === "open" ? closesLabel(collab.closes_at, now) : null;
  return (
    <Link href={`/collabs/${collab.id}`} className="card-link group flex flex-col gap-3 p-5">
      {mine ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className={`flex items-center gap-1.5 font-semibold ${mine.open ? "text-success" : "text-muted"}`}>
            <span className={`h-2 w-2 rounded-full ${mine.open ? "bg-success" : "bg-field"}`} aria-hidden />
            {mine.open ? "Open" : "Closed"}
          </span>
          <span className="text-muted">Posted {updatedLabel(collab.created_at, now)}</span>
          {mine.waiting > 0 && (
            <span className="ml-auto rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-ink">
              {mine.waiting} waiting for your reply
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 text-sm">
          <Avatar path={author.photo_path} name={author.display_name} size={36} />
          <span className="min-w-0 truncate">
            <span className="font-semibold">{author.display_name}</span>
            <span className="text-muted"> · {updatedLabel(collab.created_at, now)}</span>
          </span>
          {fast && <RepliesFast className="ml-auto" />}
        </div>
      )}
      {collab.collab_type ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <CollabTypeTag type={collab.collab_type} />
            {fits && <FitsYou />}
          </div>
          <h3 className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">{collab.title}</h3>
          <CollabFacts collab={collab} />
          {collab.description && <p className="line-clamp-2 text-sm text-muted italic">“{collab.description}”</p>}
        </>
      ) : (
        <>
      <div className="flex flex-col gap-1">
        <h3 className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">{collab.title}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted">{collab.description}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {collab.roles_needed.map((r) => (
          <span key={r} className="chip-brand h-7 px-3 text-sm font-medium">
            Needs {labelFor(SKILLS, r).toLowerCase()}
          </span>
        ))}
        {collab.niches.map((n) => (
          <span key={n} className="chip h-7 px-3 text-sm">
            {labelFor(NICHES, n)}
          </span>
        ))}
      </div>
        </>
      )}
      <div className="mt-auto flex items-center gap-x-4 border-t border-line pt-3 text-xs font-medium text-muted">
        {!collab.collab_type && (
        <span className="flex min-w-0 items-center gap-1">
          <MapPin size={13} className="shrink-0" /> <span className="truncate">{collab.city_slug ? labelFor(CITIES, collab.city_slug) : "Anywhere / online"}</span>
        </span>
        )}
        {shoot && (
          <span className="flex shrink-0 items-center gap-1">
            <Calendar size={13} /> Shoot {shoot}
          </span>
        )}
        {closes && (
          <span className="flex shrink-0 items-center gap-1">
            <Clock size={13} /> {closes}
          </span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1 text-sm font-semibold text-ink">
          View <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
