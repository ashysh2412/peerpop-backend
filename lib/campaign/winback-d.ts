import { escapeHtml } from "@/lib/email/templates";

/**
 * One-time "Your next collaboration is waiting!" email to Group D: creators with an incomplete profile
 * (missing Instagram/YouTube, category or city) and nothing waiting for them. Words are the founder's.
 * Pure, so it can be tested. Sending lives in ./winback-d-run.ts.
 */
export const WINBACK_CAMPAIGN = "winback-d-2026-12";

/**
 * Master switch. Nothing is ever emailed while this is false (the admin's "Send a test to me" still works).
 * Turned on 14 Dec 2026 after the founder said "go live".
 */
export const WINBACK_ON = true;

/** Only creators who had signed up when Group D was picked (14 Dec 2026, 9 PM IST) are emailed. */
export const WINBACK_CUTOFF = "2026-12-14T15:30:00Z";

/** Campaign emails per daily run. Resend Pro has no daily cap; this keeps it gentle on inboxes and leaves room for the usual emails. */
export const WINBACK_DAILY = 150;

/** Daily run time (Vercel cron "0 6 * * *" = 11:30 AM IST). The 7:30 PM run carries the regular emails. */
export const WINBACK_RUN_LABEL = "11:30 AM IST";

/** The founder asked for the first send at 10:00 PM IST on 14 Dec 2026: Resend holds the emails until then. */
export const WINBACK_TONIGHT = "2026-12-14T16:30:00Z";
export const WINBACK_TONIGHT_LABEL = "10:00 PM tonight (14 Dec)";

/** No emails go out unless at least this many collabs are open, so the email's promise is true. */
export const WINBACK_MIN_OPEN_COLLABS = 3;

/** Skip anyone Peerpop emailed in the last day; they get it on a later run instead. */
export const WINBACK_QUIET_HOURS = 24;

/** The success window: all three details added within this many hours of the email. */
export const WINBACK_SUCCESS_HOURS = 72;

/**
 * The first name to greet with, or null for "Hey there": the first word of the display name, only if it
 * reads like a name (letters only, 2+ long). "uv_777", "@neha" or "a" give null.
 */
export function firstName(displayName: string | null | undefined): string | null {
  const word = (displayName ?? "").trim().split(/\s+/)[0] ?? "";
  if (word.length < 2 || word.length > 20 || !/^[\p{L}\p{M}]+$/u.test(word)) return null;
  return word.charAt(0).toLocaleUpperCase("en-IN") + word.slice(1);
}

export const WINBACK_SUBJECT = "Your next collaboration is waiting! 👀";

/** The email. `url` is the tracked button link, `unsubscribe` turns collab emails off. */
export function winbackEmail({ name, url, unsubscribe }: { name: string | null; url: string; unsubscribe?: string }) {
  const hi = name ? `Hey ${name},` : "Hey there,";
  const lines = ["New collaboration opportunities are waiting to be explored on Peerpop.", "Want to see which creators you could collaborate with?"];
  const reason = "You're getting this because you have a Peerpop account.";
  const text = [
    hi,
    "",
    ...lines,
    "",
    `Unlock My Collaborations: ${url}`,
    "",
    "See you on Peerpop!",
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
<p style="margin:0 0 12px;font-weight:700;font-size:17px">${escapeHtml(lines[0])}</p>
<p style="margin:0 0 18px">${escapeHtml(lines[1])}</p>
<p style="margin:0 0 20px"><a href="${url}" style="display:inline-block;background:#f0b100;color:#111111;padding:13px 24px;border-radius:999px;text-decoration:none;font-weight:700">Unlock My Collaborations</a></p>
<p style="margin:0">See you on Peerpop!<br>– Team Peerpop<br><b>Ek reel. Do audience.</b></p>
</div>
<p style="font-size:12px;color:#71717a;margin:12px 4px 0">${escapeHtml(reason)}${unsubscribe ? ` <a href="${unsubscribe}" style="color:#71717a">Turn off these emails</a>` : ""}</p>
</div>`;
  return { subject: WINBACK_SUBJECT, text, html };
}

/** Where the button lands: Home opens the details pop-up (even if skipped before), then Collabs. */
export const WINBACK_LANDING = "/home?from=winback";

/** The button link: a private per-creator token, so a click can be counted before opening Peerpop. */
export function winbackLink(siteUrl: string, sendId: string) {
  return `${siteUrl}/c/${sendId}`;
}

/** Days needed and the last send day (YYYY-MM-DD, IST) when sending `perDay` a day from `startDay`. */
export function winbackSchedule(eligible: number, perDay: number, startDay: string) {
  const days = eligible > 0 ? Math.ceil(eligible / perDay) : 0;
  const last = new Date(`${startDay}T00:00:00Z`);
  last.setUTCDate(last.getUTCDate() + Math.max(0, days - 1));
  return { days, lastDay: last.toISOString().slice(0, 10) };
}

export type WinbackRow = {
  status: string;
  last_event: string | null;
  sent_at: string | null;
  clicked_at: string | null;
  returned_at: string | null;
  completed_at: string | null;
};

const DELIVERED = new Set(["delivered", "opened", "clicked"]);
const OPENED = new Set(["opened", "clicked"]);

/** The campaign numbers for the admin page. A click on our link also counts as opened and delivered. */
export function winbackStats(rows: readonly WinbackRow[]) {
  const sent = rows.filter((r) => r.status === "sent");
  const within = (r: WinbackRow) =>
    !!r.completed_at && !!r.sent_at && Date.parse(r.completed_at) - Date.parse(r.sent_at) <= WINBACK_SUCCESS_HOURS * 3600_000;
  return {
    sent: sent.length,
    failed: rows.filter((r) => r.status === "failed").length,
    delivered: sent.filter((r) => DELIVERED.has(r.last_event ?? "") || r.clicked_at).length,
    opened: sent.filter((r) => OPENED.has(r.last_event ?? "") || r.clicked_at).length,
    bounced: sent.filter((r) => r.last_event === "bounced" || r.last_event === "complained").length,
    clicked: sent.filter((r) => r.clicked_at).length,
    returned: sent.filter((r) => r.returned_at).length,
    completed: sent.filter((r) => r.completed_at).length,
    completedIn72h: sent.filter(within).length,
  };
}
