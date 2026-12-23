import { escapeHtml } from "@/lib/email/templates";

/**
 * One-time "New on Peerpop: Creator News" email to every member (23 Dec 2026, owner approved the words).
 * Pure, so it can be tested. Sending lives in ./news-email-run.ts. Same tracking as the win-back email:
 * each button is a private /c/<id> link, so clicks and returns are counted per member.
 */
export const NEWS_CAMPAIGN = "creator-news-2026-12";
export const NEWS_SUBJECT = "New on Peerpop: Creator News, every day";
/** Where the button lands (open to everyone, no sign-in needed). */
export const NEWS_LANDING = "/news?from=email";

export function newsEmail({ name, url, unsubscribe }: { name: string | null; url: string; unsubscribe?: string }) {
  const hi = name ? `Hi ${name},` : "Hi there,";
  const points = [
    ["Instagram & YouTube changes", " (like the new Shorts earning rule from 1 Feb)"],
    ["Upcoming creator events", " (near you first)"],
    ["Brand deals", " you can apply to"],
  ] as const;
  const reason = "You're getting this because you have a Peerpop account.";
  const text = [
    hi,
    "",
    "Something new on Peerpop: Creator News.",
    "",
    "Every day we pick what matters for creators like you:",
    ...points.map(([b, rest]) => `- ${b}${rest}`),
    "",
    "Each one in 1-2 simple lines, with a link to the full story.",
    "",
    `See today's Creator News: ${url}`,
    "",
    "– Team Peerpop",
    "Ek reel. Do audience.",
    "",
    reason,
    ...(unsubscribe ? [`Turn off these emails: ${unsubscribe}`] : []),
  ].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#111111;max-width:520px">
<div style="background:#111111;color:#f0b100;border-radius:16px 16px 0 0;padding:16px 22px;font-weight:800;letter-spacing:2px;font-size:14px">PEERPOP</div>
<div style="background:#ffffff;border:1px solid #e6e3dc;border-top:4px solid #f0b100;border-radius:0 0 16px 16px;padding:22px">
<p style="margin:0 0 14px">${escapeHtml(hi)}</p>
<p style="margin:0 0 12px;font-weight:700;font-size:17px">Something new on Peerpop: Creator News.</p>
<p style="margin:0 0 8px">Every day we pick what matters for creators like you:</p>
<ul style="margin:0 0 14px;padding-left:20px">${points.map(([b, rest]) => `<li style="margin:0 0 4px"><b>${escapeHtml(b)}</b>${escapeHtml(rest)}</li>`).join("")}</ul>
<p style="margin:0 0 18px">Each one in 1-2 simple lines, with a link to the full story.</p>
<p style="margin:0 0 20px"><a href="${url}" style="display:inline-block;background:#f0b100;color:#111111;padding:13px 24px;border-radius:999px;text-decoration:none;font-weight:700">See today's Creator News</a></p>
<p style="margin:0">– Team Peerpop<br><b>Ek reel. Do audience.</b></p>
</div>
<p style="font-size:12px;color:#71717a;margin:12px 4px 0">${escapeHtml(reason)}${unsubscribe ? ` <a href="${unsubscribe}" style="color:#71717a">Turn off these emails</a>` : ""}</p>
</div>`;
  return { subject: NEWS_SUBJECT, text, html };
}
