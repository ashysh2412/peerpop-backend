/** Who gets a message from the official Peerpop account. Pure, so it can be tested. */
export type BroadcastAudience = "new" | "basics" | "incomplete" | "everyone" | "picked";

export type BroadcastPerson = { id: string; name: string | null; handle: string | null; gaps: string[] };

export function pickRecipients(
  people: BroadcastPerson[],
  audience: BroadcastAudience,
  officialId: string,
  blocked: Set<string>,
  messaged: Set<string> = new Set(),
  picked: Set<string> = new Set(),
): BroadcastPerson[] {
  return people.filter((p) => {
    if (p.id === officialId || !p.handle || blocked.has(p.id)) return false;
    if (audience === "picked") return picked.has(p.handle.toLowerCase());
    if (audience === "everyone") return true;
    if (audience === "new") return p.gaps.length > 0 && !messaged.has(p.id);
    if (audience === "basics") return p.gaps.includes("City") || p.gaps.includes("Niches");
    return p.gaps.length > 0;
  });
}

/**
 * Handles typed or pasted by the admin: one per line or separated by commas or spaces.
 * Accepts "@name" and profile links like www.peerpop.in/c/name. Lower-case, no repeats, at most 50.
 */
export function parseHandles(text: string): string[] {
  const out = new Set<string>();
  for (const raw of text.split(/[\s,]+/)) {
    const handle = raw.trim().replace(/\/+$/, "").split("/").pop()!.replace(/^@/, "").toLowerCase();
    if (/^[a-z0-9_]{3,30}$/.test(handle)) out.add(handle);
  }
  return [...out].slice(0, 50);
}

/** Fills {name} with the person's first name ("there" when unknown). */
export function personalise(text: string, name: string | null): string {
  const first = name?.trim().split(/\s+/)[0] || "there";
  return text.replace(/\{name\}/gi, first);
}

/** The Peerpop welcome: the default on Message members, and what new members get automatically on the evening they join. */
export const WELCOME_TEXT = `Hi {name}! 👋 Welcome to Peerpop.

Collab with creators your size and grow together.

Add your photo, niche and followers so creators can find you: www.peerpop.in/settings/profile

– Team Peerpop
Ek reel. Do audience.`;

/** The default message for members who haven't added their city or niche yet. */
export const BASICS_TEXT = `Hi {name}! 👋

Bas 30 second ka kaam 🙏 Apni profile mein add karo:
📍 Aapki city
🎯 Aapka niche (food, comedy, fashion...)

Isse aapke shehar aur type ke creators aapko collab ke liye dhoondh paayenge.

Yahan add karo: www.peerpop.in/settings/profile

– Team Peerpop
Ek reel. Do audience.`;

/** A blank start for a message to hand-picked creators. */
export const PICKED_TEXT = `Hi {name}!

– Team Peerpop`;

/** The message each audience starts with on Message members. */
export function defaultText(audience: BroadcastAudience): string {
  if (audience === "picked") return PICKED_TEXT;
  return audience === "basics" ? BASICS_TEXT : WELCOME_TEXT;
}
