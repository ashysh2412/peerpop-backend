import { escapeHtml } from "@/lib/email/templates";

/** Posts the next queued idea by itself (daily run, 11:30 AM IST) and emails it. Off until the founder says go live. */
export const REEL_IDEAS_ON = false;
/** A new idea every 3 days. The daily run allows 2 hours of slack so 11:30 AM doesn't drift to the next day. */
export const IDEA_EVERY_DAYS = 3;
const SLACK_MS = 2 * 3600_000;

export type ReelIdea = {
  id: string;
  title: string;
  idea: string;
  hook: string;
  position: number;
  published_at: string | null;
  emailed_at: string | null;
  created_at: string;
};

/** True when the last idea went out at least 3 days ago (or none has yet). */
export function nextIdeaDue(lastPublishedAt: string | null, now: number) {
  if (!lastPublishedAt) return true;
  return now - Date.parse(lastPublishedAt) >= IDEA_EVERY_DAYS * 86_400_000 - SLACK_MS;
}

/** When the next idea goes out: the next 11:30 AM IST run at least 3 days after the last one. */
export function nextIdeaAt(lastPublishedAt: string | null, now: number) {
  const earliest = lastPublishedAt ? Math.max(now, Date.parse(lastPublishedAt) + IDEA_EVERY_DAYS * 86_400_000 - SLACK_MS) : now;
  const d = new Date(earliest);
  // 11:30 AM IST = 06:00 UTC.
  const run = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 6, 0);
  return new Date(run >= earliest ? run : run + 86_400_000);
}

/** A clean Instagram reel/post link, or null. Keeps only https://www.instagram.com/reel/<code>/. */
export function cleanReelUrl(raw: string) {
  const m = raw.trim().match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reel|reels|p)\/([A-Za-z0-9_-]{5,40})/i);
  if (!m) return null;
  const kind = m[1].toLowerCase() === "p" ? "p" : "reel";
  return `https://www.instagram.com/${kind}/${m[2]}/`;
}

export function firstName(name: string | null | undefined) {
  return (name ?? "").trim().split(/\s+/)[0] || "there";
}

/** The one email per idea: short, Hinglish, Peerpop yellow and black, one-tap off. */
export function reelIdeaEmail({ name, idea, url, unsubscribe }: { name: string; idea: Pick<ReelIdea, "title" | "idea" | "hook">; url: string; unsubscribe?: string }) {
  const subject = `Naya reel idea: ${idea.title}`;
  const hi = `Hi ${firstName(name)},`;
  const text = [
    hi,
    "",
    "Aapke liye naya reel idea aaya hai 🎬",
    "",
    idea.title.toUpperCase(),
    idea.idea,
    ...(idea.hook ? ["", `Hook: "${idea.hook}"`] : []),
    "",
    "Reel banao, Instagram pe daalo, @officialpeerpop ko tag karo aur link Peerpop pe share karo.",
    "",
    `See the idea: ${url}`,
    "",
    "– Team Peerpop",
    "Ek reel. Do audience.",
    ...(unsubscribe ? ["", `Stop reel idea emails: ${unsubscribe}`] : []),
  ].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#111111;max-width:520px">
<p style="margin:0 0 12px">${escapeHtml(hi)}</p>
<p style="margin:0 0 16px">Aapke liye naya reel idea aaya hai &#127916;</p>
<div style="background:#111111;color:#ffffff;border-radius:16px;padding:20px 22px;margin:0 0 16px">
<div style="color:#f0b100;font-weight:800;letter-spacing:2px;font-size:12px;margin:0 0 8px">PEERPOP REEL IDEA</div>
<div style="font-size:20px;font-weight:800;margin:0 0 8px">${escapeHtml(idea.title)}</div>
<div style="margin:0">${escapeHtml(idea.idea)}</div>
${idea.hook ? `<div style="margin:14px 0 0;padding:10px 14px;background:#f0b100;color:#111111;border-radius:10px;font-weight:700">Hook: &ldquo;${escapeHtml(idea.hook)}&rdquo;</div>` : ""}
</div>
<p style="margin:0 0 18px">Reel banao, Instagram pe daalo, <b>@officialpeerpop</b> ko tag karo aur link Peerpop pe share karo.</p>
<p style="margin:0 0 20px"><a href="${url}" style="display:inline-block;background:#f0b100;color:#111111;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">See the idea</a></p>
<p style="margin:0">&ndash; Team Peerpop<br><b>Ek reel. Do audience.</b></p>
${unsubscribe ? `<p style="font-size:12px;color:#71717a;margin-top:18px"><a href="${unsubscribe}" style="color:#71717a">Stop reel idea emails</a></p>` : ""}
</div>`;
  return { subject, text, html };
}
