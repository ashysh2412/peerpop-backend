// Ready first lines for a chat, built from both profiles (and the collab that matched them, if any).
// The member taps one to fill the box and still presses Send themselves: nothing is sent for them.
// Pure, so it can be tested.
import { CITIES, NICHES, labelFor } from "@/lib/catalog";
import { relatedNiche } from "@/lib/jodi/match";

export type StarterSide = { name: string | null; city: string | null; niches: string[] };
export type StarterCollab = { title: string; mine: boolean };

const first = (name: string | null) => name?.trim().split(/\s+/)[0] || "";
const niche = (n: string) => labelFor(NICHES, n).toLowerCase();
const city = (c: string) => labelFor(CITIES, c);
const clip = (t: string, max = 40) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

/** Up to 3 short Hinglish lines, most personal first. Always returns at least 2. */
export function chatStarters(me: StarterSide, other: StarterSide, collab?: StarterCollab | null): string[] {
  const hi = first(other.name) ? `Hi ${first(other.name)}! ` : "Hi! ";
  const lines: string[] = [];

  if (collab) {
    lines.push(
      collab.mine
        ? `${hi}"${clip(collab.title)}" join karne ke liye thanks. Plan discuss karein?`
        : `${hi}"${clip(collab.title)}" ke liye excited hoon. Shoot kab karein?`,
    );
  }

  const mine = me.niches.filter((n) => n !== "other");
  const theirs = other.niches.filter((n) => n !== "other");
  const shared = mine.find((n) => theirs.includes(n));
  const pair = !shared ? mine.flatMap((x) => theirs.filter((y) => relatedNiche(x, y)).map((y) => [x, y] as const))[0] : undefined;

  if (me.city && other.city && me.city === other.city) {
    lines.push(`${lines.length ? "" : hi}Hum dono ${city(me.city)} se hain! Is weekend ek reel saath mein shoot karein?`);
  } else if (shared) {
    lines.push(`${lines.length ? "" : hi}Dono ${niche(shared)} creators! Ek Collab reel banayein? Aapki audience + meri audience.`);
  } else if (pair) {
    lines.push(`${lines.length ? "" : hi}Aap ${niche(pair[1])}, main ${niche(pair[0])}. Dono mix karke ek mazedaar reel?`);
  }

  if (me.city && other.city && me.city !== other.city && lines.length < 3) {
    lines.push(`Aap ${city(other.city)}, main ${city(me.city)}. Ek reel se dono shehron tak pahunchein?`);
  } else if (shared && me.city === other.city && me.city && lines.length < 3) {
    lines.push(`Dono ${niche(shared)} creators! Ek Collab reel banayein?`);
  }

  const fallbacks = [`${lines.length ? "" : hi}Aapka content accha laga. Collab karein?`, "Ek reel. Do audience. Saath mein try karein?"];
  for (const f of fallbacks) if (lines.length < 3) lines.push(f);
  return lines.slice(0, 3);
}
