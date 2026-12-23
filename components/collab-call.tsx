import { ArrowRight, Calendar, MapPin } from "lucide-react";
import { CollabIcon } from "./brand-icons";
import Link from "next/link";
import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import type { Collab } from "@/lib/collabs/data";
import { Avatar } from "./avatar";
import { shootLabel } from "./collab-card";
import { CollabFacts, CollabTypeTag } from "./collab-facts";
import { FitsYou } from "./fits-you";

/**
 * An open collab on Home (in the Collabs tab and between posts). Built like a post card, so it sits
 * calmly in the feed: who's asking, what it is, who they need, and one white button.
 */
export function CollabCall({ collab, mine = false, fits = false, viewOnly = false }: { collab: Collab; mine?: boolean; fits?: boolean; viewOnly?: boolean }) {
  const author = collab.author!;
  const shoot = shootLabel(collab.shoot_date);
  return (
    <Link href={`/collabs/${collab.id}`} className="card flex flex-col gap-3 p-5 transition-shadow hover:shadow-[0_6px_20px_rgba(16,15,25,0.08)]">
      <div className="flex items-center gap-3">
        <Avatar path={author.photo_path} name={author.display_name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{author.display_name}</p>
          <p className="flex flex-wrap gap-x-3 text-xs text-muted">
            <span className="flex items-center gap-1">
              <MapPin size={12} /> {collab.city_slug ? labelFor(CITIES, collab.city_slug) : "Online"}
            </span>
            {shoot && (
              <span className="flex items-center gap-1">
                <Calendar size={12} /> {shoot}
              </span>
            )}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-ink">
          <CollabIcon size={14} /> {mine ? "Your project" : "Project"}
        </span>
      </div>
      {collab.collab_type && (
        <div className="flex flex-wrap items-center gap-2">
          <CollabTypeTag type={collab.collab_type} />
          {fits && <FitsYou />}
        </div>
      )}
      <h3 className="text-lg leading-snug font-semibold tracking-tight">{collab.title}</h3>
      {collab.collab_type && <CollabFacts collab={collab} />}
      {collab.collab_type && collab.description && <p className="line-clamp-2 text-sm text-muted italic">“{collab.description}”</p>}
      <div className="flex flex-wrap items-center gap-2">
        {!collab.collab_type && collab.roles_needed.map((r) => (
          <span key={r} className="chip border border-line bg-card text-ink">
            Needs {labelFor(SKILLS, r).toLowerCase()}
          </span>
        ))}
        <span className={`${mine || viewOnly ? "btn-secondary" : "btn-primary"} btn-sm ml-auto`}>
          {mine || viewOnly ? "View" : <>I&apos;m in</>} <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
