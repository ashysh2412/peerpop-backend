import { escapeHtml } from "@/lib/email/templates";

/**
 * Off until the founder approves: while false, nothing can be published (by hand or on schedule) and no
 * Creative Ideas email goes to members. Drafts, previews and "Send test email to me" still work.
 */
export const CREATIVE_IDEAS_LIVE = false;

/** One idea every three days. */
export const EVERY_HOURS = 72;
export const FOOTER = "One idea. Every three days.";
export const SITE = "https://www.peerpop.in";

export type IdeaStatus = "draft" | "scheduled" | "published" | "unpublished";

export type CreativeIdea = {
  id: string;
  edition: number;
  title: string;
  teaser: string;
  intro: string;
  examples: string;
  how_to: string;
  end_with: string;
  call_to_action: string;
  hashtags: string[];
  email_subject: string;
  email_body: string;
  status: IdeaStatus;
  publish_at: string | null;
  published_at: string | null;
  emailed_at: string | null;
  created_at: string;
  updated_at: string;
};

/** What members can see once unlocked (no email fields, no status). */
export type FullIdea = Pick<CreativeIdea, "edition" | "title" | "teaser" | "intro" | "examples" | "how_to" | "end_with" | "call_to_action" | "hashtags" | "published_at">;
export type Teaser = Pick<CreativeIdea, "edition" | "title" | "teaser" | "published_at">;

/** "#001" */
export function editionLabel(edition: number) {
  return `#${String(edition).padStart(3, "0")}`;
}

/** "Best friends: One loves…" lines → [{ label: "Best friends", text: "One loves…" }]. */
export function parseExamples(raw: string) {
  return raw
    .split("\n")
    .map((l) => l.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(":");
      return i > 0 && i < 40 ? { label: l.slice(0, i).trim(), text: l.slice(i + 1).trim() } : { label: "", text: l };
    });
}

/** "#TooFamiliar, Peerpop #x" → ["#TooFamiliar", "#Peerpop", "#x"]. */
export function parseHashtags(raw: string) {
  const tags = raw
    .split(/[\s,]+/)
    .map((t) => t.replace(/[^\p{L}\p{N}_]/gu, ""))
    .filter(Boolean)
    .map((t) => `#${t}`);
  return [...new Set(tags)].slice(0, 10);
}

/** Lines of text, split into paragraphs on blank lines. */
export function paragraphs(raw: string) {
  return raw
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** The next free slot: 72 hours after the newest published (or scheduled) edition, never in the past. */
export function nextSlot(lastAt: string | null, now: number) {
  if (!lastAt) return new Date(now);
  return new Date(Math.max(now, Date.parse(lastAt) + EVERY_HOURS * 3600_000));
}

/** Where the email's button goes: Home, scrolled to the card, edition kept through sign-in. */
export function emailLink(edition: number) {
  return `${SITE}/home?idea=${edition}&from=email#creative-idea`;
}

/** The short teaser email. Never contains the full idea. */
export function creativeIdeaEmail({ idea, unsubscribe }: { idea: Pick<CreativeIdea, "edition" | "email_subject" | "email_body">; unsubscribe?: string }) {
  const url = emailLink(idea.edition);
  const paras = paragraphs(idea.email_body);
  const subject = idea.email_subject.trim() || "Your next reel idea is here";
  const text = [
    ...paras.flatMap((p) => [p, ""]),
    `Discover the Creative Idea: ${url}`,
    "",
    "Don't follow trends. Start them.",
    "",
    "Team Peerpop",
    FOOTER,
    ...(unsubscribe ? ["", `Stop Creative Ideas emails: ${unsubscribe}`] : []),
  ].join("\n");
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:16px;line-height:1.6;color:#111111;max-width:520px;margin:0 auto;padding:24px 20px">
<div style="display:inline-block;background:#111111;color:#f0b100;border-radius:999px;padding:6px 14px;font-weight:800;letter-spacing:2px;font-size:12px">&#10022; CREATIVE IDEAS ${editionLabel(idea.edition)}</div>
${paras.map((p) => `<p style="margin:18px 0 0">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("\n")}
<p style="margin:24px 0 0"><a href="${url}" style="display:block;background:#f0b100;color:#111111;padding:14px 22px;border-radius:999px;text-decoration:none;font-weight:700;text-align:center">Discover the Creative Idea</a></p>
<p style="margin:24px 0 0;font-weight:700">Don&rsquo;t follow trends. Start them.</p>
<p style="margin:18px 0 0">Team Peerpop<br><span style="color:#5b6270">${FOOTER}</span></p>
${unsubscribe ? `<p style="font-size:12px;color:#71717a;margin:28px 0 0"><a href="${unsubscribe}" style="color:#71717a">Stop Creative Ideas emails</a></p>` : ""}
</div></body></html>`;
  return { subject, text, html };
}
