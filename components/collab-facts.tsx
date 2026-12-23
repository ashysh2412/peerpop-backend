import { CITIES, SKILLS, labelFor } from "@/lib/catalog";
import { CollabIcon } from "./brand-icons";
import type { Collab } from "@/lib/collabs/data";
import { payLabel } from "@/lib/pay/pay";
import { PARTNER_GENDERS, PARTNER_SIZES, PLATFORMS, TIMINGS, typeTag } from "@/lib/collabs/structure";

type Structured = Pick<Collab, "collab_type" | "platform" | "partner_size" | "timing" | "city_slug" | "roles_needed"> & {
  partner_gender?: Collab["partner_gender"];
  pay_type?: Collab["pay_type"];
  pay_amount?: Collab["pay_amount"];
};

/** The black "Instagram Collab post" tag (with the Peerpop collab icon) at the top of a structured collab. */
export function CollabTypeTag({ type, className = "" }: { type: Collab["collab_type"]; className?: string }) {
  const tag = typeTag(type);
  if (!tag) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 self-start rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-brand ${className}`}>
      <CollabIcon size={13} />
      {tag}
    </span>
  );
}

/** The same rows on every structured project: compensation, platform, partner (or who's needed), where, when. */
export function collabFacts(c: Structured): [string, string][] {
  // Never guessed: older projects show "Compensation not specified".
  const facts: [string, string][] = [["Compensation", payLabel(c, "Not specified")]];
  if (c.platform) facts.push(["Platform", labelFor(PLATFORMS, c.platform)]);
  if (c.collab_type === "helper") facts.push(["Needs", c.roles_needed.map((r) => labelFor(SKILLS, r)).join(", ")]);
  else if (c.partner_size) facts.push(["Followers", labelFor(PARTNER_SIZES, c.partner_size)]);
  if (c.partner_gender && c.partner_gender !== "any") facts.push(["Gender", labelFor(PARTNER_GENDERS, c.partner_gender)]);
  facts.push(["City", c.city_slug ? labelFor(CITIES, c.city_slug) : "Any city (online)"]);
  if (c.timing) facts.push(["When", labelFor(TIMINGS, c.timing)]);
  return facts;
}

export function CollabFacts({ collab, className = "" }: { collab: Structured; className?: string }) {
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm ${className}`}>
      {collabFacts(collab).map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 truncate font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
