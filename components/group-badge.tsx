import { Check, Clock, Star } from "lucide-react";
import type { GroupSummary } from "@/lib/groups/data";

/** A black square with the group's first letter in brand yellow: every group, same on-theme look. */
export function GroupBadge({ name, size = 48, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-ink font-extrabold text-brand ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** How you're connected to a group. The cover colour and its label both come from this. */
export type GroupRelation = "own" | "joined" | "requested" | "none";

export function groupRelation(g: Pick<GroupSummary, "my_role" | "my_status">): GroupRelation {
  if (g.my_role === "admin") return "own";
  if (g.my_status === "member") return "joined";
  if (g.my_status === "pending") return "requested";
  return "none";
}

/**
 * The cover says at a glance where you stand, in the brand's black and yellow:
 * yours = yellow, joined = black with yellow dots, requested = grey "waiting" stripes, not joined = plain grey.
 */
const COVER: Record<GroupRelation, string> = {
  own: "bg-brand-gradient",
  joined: "bg-ink bg-[radial-gradient(rgba(240,177,0,0.45)_1px,transparent_1.5px)] bg-[length:14px_14px]",
  requested: "bg-[repeating-linear-gradient(135deg,#ebe9e4_0_10px,#e0ddd6_10px_20px)]",
  none: "bg-sunken",
};

const LABEL: Record<GroupRelation, { text: string; className: string; Icon: typeof Check } | null> = {
  own: { text: "Your group", className: "bg-ink text-white", Icon: Star },
  joined: { text: "Joined", className: "bg-brand text-ink", Icon: Check },
  requested: { text: "Requested", className: "bg-card text-ink ring-1 ring-line", Icon: Clock },
  none: null,
};

/** The coloured strip at the top of a group's card or page, with its "Your group / Joined / Requested" label. */
export function GroupCover({ relation, className = "h-16" }: { relation: GroupRelation; className?: string }) {
  const label = LABEL[relation];
  return (
    <div className={`relative ${COVER[relation]} ${className}`}>
      {label && (
        <span className={`absolute top-3 right-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${label.className}`}>
          <label.Icon size={12} className={relation === "own" ? "fill-current" : ""} /> {label.text}
        </span>
      )}
    </div>
  );
}
