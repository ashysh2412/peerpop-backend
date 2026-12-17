import { escapeHtml } from "./templates";

/** The congratulations email to one featured creator. Words as the founder wrote them; Peerpop yellow and black. */
export function spotlightEmail({ name, category, url, unsubscribe }: { name: string; category: string; url: string; unsubscribe?: string }) {
  const subject = "Congratulations! You're in the Peerpop Spotlight!";
  const paras = [
    "Today, we're celebrating you!",
    category === "Creators" ? "You've been selected for this week's Peerpop Spotlight." : `You've been selected for Peerpop Spotlight under the category of ${category}.`,
    "Your journey as a creator deserves recognition, and we're delighted to celebrate this milestone with the Peerpop community.",
    "You've also received an exclusive Peerpop Spotlight badge, which will remain on your Peerpop profile as a recognition of your achievement.",
  ];
  const text = [
    `Hi ${name},`,
    "",
    ...paras.flatMap((p) => [p, ""]),
    `View Your Spotlight: ${url}`,
    "",
    "Keep creating. Keep connecting. Keep inspiring.",
    "Team Peerpop",
    ...(unsubscribe ? ["", `Turn off these emails: ${unsubscribe}`] : []),
  ].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#111111;max-width:520px">
<div style="background:#111111;color:#f0b100;border-radius:16px 16px 0 0;padding:18px 22px;font-weight:800;letter-spacing:2px;font-size:13px">&#9733; PEERPOP SPOTLIGHT</div>
<div style="border:1px solid #e6e3dc;border-top:4px solid #f0b100;border-radius:0 0 16px 16px;padding:22px">
<p style="margin:0 0 12px">Hi ${escapeHtml(name)},</p>
<p style="margin:0 0 12px;font-weight:700;font-size:17px">${escapeHtml(paras[0])}</p>
<p style="margin:0 0 12px">${category === "Creators" ? "You've been selected for this week's Peerpop Spotlight." : `You've been selected for Peerpop Spotlight under the category of <b>${escapeHtml(category)}</b>.`}</p>
<p style="margin:0 0 12px">${escapeHtml(paras[2])}</p>
<p style="margin:0 0 18px">${escapeHtml(paras[3])}</p>
<p style="margin:0 0 18px"><a href="${url}" style="display:inline-block;background:#f0b100;color:#111111;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">View Your Spotlight</a></p>
<p style="margin:0">Keep creating. Keep connecting. Keep inspiring.<br><b>Team Peerpop</b></p>
</div>
${unsubscribe ? `<p style="font-size:12px;color:#71717a;margin-top:12px"><a href="${unsubscribe}" style="color:#71717a">Turn off these emails</a></p>` : ""}
</div>`;
  return { subject, text, html };
}
