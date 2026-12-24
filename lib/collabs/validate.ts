import { CITIES, LANGUAGES, NICHES, SKILLS, type Language, type Niche, type Skill } from "@/lib/catalog";
import {
  COLLAB_TYPES,
  IDEA_MAX,
  MAX_PARTNER_NICHES,
  PARTNER_GENDERS,
  PARTNER_SIZES,
  PLATFORMS,
  TIMINGS,
  collabTitle,
  type CollabType,
  type PartnerGender,
  type PartnerSize,
  type Platform,
  type Timing,
} from "./structure";
import { type PayType, validatePay } from "@/lib/pay/pay";

export type CollabInput = {
  title: string;
  description: string;
  city_slug: string | null;
  niches: Niche[];
  roles_needed: Skill[];
  languages: Language[];
  shoot_date: string | null;
  collab_type?: CollabType;
  platform?: Platform | null;
  partner_size?: PartnerSize;
  timing?: Timing | null;
  partner_gender?: PartnerGender;
  /** Optional on projects. Left out entirely when not picked. */
  pay_type?: PayType;
  pay_amount?: string;
};

type Result = { ok: true; data: CollabInput } | { ok: false; errors: Record<string, string> };

function str(form: FormData, key: string) {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function pick<T extends string>(form: FormData, key: string, allowed: readonly (readonly [T, string])[]) {
  const values = new Set(allowed.map(([v]) => v));
  return [...new Set(form.getAll(key).filter((v): v is T => typeof v === "string" && values.has(v as T)))];
}

function one<T extends string>(form: FormData, key: string, allowed: readonly (readonly [T, ...string[]])[]) {
  const v = str(form, key);
  return allowed.some(([k]) => k === v) ? (v as T) : null;
}

/**
 * The tick-box "Post a collab" form: every answer is picked from a fixed list, the title is written
 * for the poster, and the one-line idea is the only free text.
 */
export function validateStructuredCollab(form: FormData): Result {
  const errors: Record<string, string> = {};
  const type = one<CollabType>(form, "collab_type", COLLAB_TYPES);
  const platform = one<Platform>(form, "platform", PLATFORMS);
  const size = one<PartnerSize>(form, "partner_size", PARTNER_SIZES);
  const timing = one<Timing>(form, "timing", TIMINGS);
  const gender = one<PartnerGender>(form, "partner_gender", PARTNER_GENDERS) ?? "any";
  const niches = pick(form, "niches", NICHES);
  const roles = pick(form, "roles_needed", SKILLS);
  const where = str(form, "where");
  const city = str(form, "city_slug");
  const idea = str(form, "description").replace(/\s+/g, " ");

  if (!type) errors.collab_type = "Select a project type.";
  if (type !== "helper" && niches.length === 0) errors.niches = "Select a niche.";
  if (niches.length > MAX_PARTNER_NICHES) errors.niches = `Select up to ${MAX_PARTNER_NICHES} niches.`;
  if (type === "helper" && roles.length === 0) errors.roles_needed = "Select who you need.";
  if (type !== "helper" && !size) errors.partner_size = "Select the partner's followers.";
  if (where !== "online" && where !== "city") errors.city_slug = "Select a city.";
  else if (where === "city" && !CITIES.some(([c]) => c === city)) errors.city_slug = "Select a city.";
  if (idea.length > IDEA_MAX) errors.description = `Keep it under ${IDEA_MAX} characters.`;
  const pay = validatePay({ type: form.get("pay_type"), amount: form.get("pay_amount") }, false);
  if (!pay.ok) Object.assign(errors, pay.errors);

  if (Object.keys(errors).length || !type || !pay.ok) return { ok: false, errors };
  const finalRoles: Skill[] = type === "helper" ? roles : ["content_creator"];
  return {
    ok: true,
    data: {
      title: collabTitle(type, niches, finalRoles),
      description: idea,
      city_slug: where === "city" ? city : null,
      niches,
      roles_needed: finalRoles,
      languages: [],
      shoot_date: null,
      collab_type: type,
      platform,
      partner_size: type === "helper" ? "any" : size!,
      timing,
      partner_gender: gender,
      ...(pay.value.pay_type ? { pay_type: pay.value.pay_type } : {}),
      ...(pay.value.pay_amount ? { pay_amount: pay.value.pay_amount } : {}),
    },
  };
}

/** `today` is YYYY-MM-DD, so a shoot date can't be in the past. */
export function validateCollab(form: FormData, today: string): Result {
  if (form.has("collab_type")) return validateStructuredCollab(form);
  const errors: Record<string, string> = {};
  const title = str(form, "title");
  const description = str(form, "description");
  const city = str(form, "city_slug");
  const shoot = str(form, "shoot_date");

  if (title.length < 5) errors.title = "Give it a title of at least 5 characters.";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";
  if (!description) errors.description = "Describe the collab.";
  else if (description.length > 1500) errors.description = "Keep it under 1,500 characters.";
  if (city && !CITIES.some(([c]) => c === city)) errors.city_slug = "Pick a city from the list.";
  const roles = pick(form, "roles_needed", SKILLS);
  if (roles.length === 0) errors.roles_needed = "Pick at least one role you need.";
  if (shoot && (!/^\d{4}-\d{2}-\d{2}$/.test(shoot) || Number.isNaN(Date.parse(shoot)))) {
    errors.shoot_date = "Pick a valid date.";
  } else if (shoot && shoot < today) errors.shoot_date = "Pick today or a later date.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      description,
      city_slug: city || null,
      niches: pick(form, "niches", NICHES),
      roles_needed: roles,
      languages: pick(form, "languages", LANGUAGES),
      shoot_date: shoot || null,
    },
  };
}
