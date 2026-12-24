// The three emails from the owner's 24 Dec brief, word for word. Pure, so they can be tested and previewed.
import { escapeHtml } from "@/lib/email/templates";
import { type NewsItem, dateRange, shortDate } from "@/lib/news/rules";
import { type Digest, shortLine } from "./rules";

export const LOGO_URL = "https://www.peerpop.in/email-logo.png";
const YELLOW = "#f0b100";
const INK = "#111111";
const MUTED = "#5b6270";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,Helvetica,Arial,sans-serif";

export type Links = {
  /** The main yellow button. */
  cta: string;
  /** My profile → Emails. */
  preferences: string;
  /** Turns "Peerpop updates" off in one click (no sign-in). */
  unsubscribe?: string;
};

type Rendered = { subject: string; html: string; text: string };

const p = (html: string, extra = "") => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:${INK};${extra}">${html}</p>`;

function button(text: string, url: string) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 24px"><tr><td style="background:${YELLOW};border-radius:999px">
<a href="${url}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:16px;font-weight:700;color:${INK};text-decoration:none;border-radius:999px">${escapeHtml(text)}</a>
</td></tr></table>`;
}

/** White page, logo on top, black text, readable on phones; footer with preferences + unsubscribe. */
function layout({ preheader, body, links, reason }: { preheader: string; body: string; links: Links; reason: string }) {
  const unsub = links.unsubscribe ? ` · <a href="${links.unsubscribe}" style="color:${MUTED};text-decoration:underline">Unsubscribe</a>` : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>Peerpop</title></head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;font-family:${FONT};color:${INK}">
<tr><td style="padding:0 0 24px">
<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
<td style="vertical-align:middle"><img src="${LOGO_URL}" width="36" height="36" alt="" style="display:block;border:0;border-radius:8px"></td>
<td style="vertical-align:middle;padding-left:10px;font-size:20px;font-weight:700;color:${INK};letter-spacing:-0.2px">Peerpop</td>
</tr></table>
</td></tr>
<tr><td>
${body}
</td></tr>
<tr><td style="border-top:1px solid #e5e7eb;padding-top:16px;font-size:12px;line-height:1.5;color:${MUTED}">
${escapeHtml(reason)}<br>
<a href="${links.preferences}" style="color:${MUTED};text-decoration:underline">Email preferences</a>${unsub}<br>
Peerpop · www.peerpop.in
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function textFooter(links: Links, reason: string) {
  return ["", "--", reason, `Email preferences: ${links.preferences}`, ...(links.unsubscribe ? [`Unsubscribe: ${links.unsubscribe}`] : [])];
}

/** 2. Sent right after sign-up, once per account. */
export function welcomeEmail(name: string | null, links: Links): Rendered {
  const subject = name ? `Welcome to Peerpop, ${name}!` : "Welcome to Peerpop!";
  const hey = name ? `Hey ${name},` : "Hey there,";
  const lines = [
    "Welcome to Peerpop — a network built for creators like you!",
    "Connect with other creators, share your work, discover brand deals and creative projects, and stay updated with creator news and events.",
    "Whether you have 100 followers or 100,000, you belong here.",
    "Let's start by building your creator profile.",
  ];
  const reason = "You're getting this once because you just joined Peerpop.";
  const body = [
    p(escapeHtml(hey)),
    ...lines.map((l) => p(escapeHtml(l))),
    button("Get Started on Peerpop", links.cta),
    p(`<b>Your talent. Your network. Your future.</b><br>Team Peerpop`),
  ].join("\n");
  const text = [hey, "", ...lines.flatMap((l) => [l, ""]), `Get Started on Peerpop: ${links.cta}`, "", "Your talent. Your network. Your future.", "Team Peerpop", ...textFooter(links, reason)].join("\n");
  return { subject, html: layout({ preheader: "Your creator network starts here.", body, links, reason }), text };
}

/** 3. Once, 72 hours after sign-up, only while the profile is still incomplete. */
export function reminderEmail(name: string | null, links: Links): Rendered {
  const subject = "Let other creators discover you!";
  const hey = name ? `Hey ${name},` : "Hey there,";
  const lines = [
    "Your Peerpop profile helps other creators and brands understand who you are and what you create.",
    "Add your photo, tell us about yourself and showcase your work.",
    "It only takes a few minutes.",
  ];
  const reason = "You're getting this once because your Peerpop profile isn't finished yet.";
  const body = [p(escapeHtml(hey)), ...lines.map((l) => p(escapeHtml(l))), button("Complete My Profile", links.cta), p("Team Peerpop")].join("\n");
  const text = [hey, "", ...lines.flatMap((l) => [l, ""]), `Complete My Profile: ${links.cta}`, "", "Team Peerpop", ...textFooter(links, reason)].join("\n");
  return { subject, html: layout({ preheader: "Creators and brands look at profiles first.", body, links, reason }), text };
}

export const WEEKLY_SUBJECT = "This Week in the Creator World | Peerpop";

/** Small grey line under an item: source and date, deadline or place. */
function meta(item: NewsItem, now: number) {
  if (item.kind === "event") return [dateRange(item.item_date, item.end_date), item.place].filter(Boolean).join(" · ");
  if (item.kind === "deal") return [item.tag, item.end_date ? `Apply by ${shortDate(item.end_date, now)}` : null, item.place].filter(Boolean).join(" · ");
  return [item.source_name, shortDate(item.item_date ?? item.published_at?.slice(0, 10) ?? null, now)].filter(Boolean).join(" · ");
}

/** 4. Weekly Creator Industry email. `link(section)` gives the tracked link for News / Brand Deals / Events. */
export function weeklyEmail(
  name: string | null,
  digest: Digest,
  now: number,
  links: Links & { section: (s: "news" | "deals" | "events") => string },
): Rendered {
  const hey = name ? `Hi ${name},` : "Hi there,";
  const intro = "Here's what's happening in the creator world this week.";
  const parts: { title: string; key: "news" | "deals" | "events"; items: NewsItem[] }[] = [
    { title: "Creator News", key: "news" as const, items: digest.news },
    { title: "Brand Deals", key: "deals" as const, items: digest.deals },
    { title: "Upcoming Events", key: "events" as const, items: digest.events },
  ].filter((s) => s.items.length > 0);

  const item = (i: NewsItem, url: string) => `<tr><td style="padding:0 0 14px">
<a href="${url}" style="font-size:16px;font-weight:700;line-height:1.4;color:${INK};text-decoration:none">${escapeHtml(i.title)}</a>
${shortLine(i.summary) ? `<div style="font-size:15px;line-height:1.5;color:${INK};margin-top:4px">${escapeHtml(shortLine(i.summary)!)}</div>` : ""}
<div style="font-size:13px;line-height:1.4;color:${MUTED};margin-top:4px">${escapeHtml(meta(i, now))}${meta(i, now) ? " · " : ""}<a href="${url}" style="color:${INK};font-weight:600">Read more</a></div>
</td></tr>`;

  const sections = parts
    .map(
      (s) => `<div style="font-size:13px;font-weight:700;color:${INK};margin:8px 0 12px;padding-left:10px;border-left:4px solid ${YELLOW}">${s.title}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${s.items.map((i) => item(i, links.section(s.key))).join("")}</table>`,
    )
    .join("\n");
  const reason = "You're getting this weekly Creator Industry email from Peerpop. We send it at most once a week.";
  const body = [p(escapeHtml(hey)), p(escapeHtml(intro)), sections, button("Explore Creator Industry", links.cta), p("Team Peerpop")].join("\n");
  const text = [
    hey,
    "",
    intro,
    ...parts.flatMap((s) => ["", s.title.toUpperCase(), ...s.items.flatMap((i) => [`- ${i.title}`, ...(shortLine(i.summary) ? [`  ${shortLine(i.summary)}`] : []), `  ${meta(i, now)}`, `  ${links.section(s.key)}`])]),
    "",
    `Explore Creator Industry: ${links.cta}`,
    "",
    "Team Peerpop",
    ...textFooter(links, reason),
  ].join("\n");
  const preheader = digest.news[0]?.title ?? digest.deals[0]?.title ?? digest.events[0]?.title ?? intro;
  return { subject: WEEKLY_SUBJECT, html: layout({ preheader, body, links, reason }), text };
}
