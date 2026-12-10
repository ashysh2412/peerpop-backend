import { sendAutoWelcomes } from "@/lib/admin/auto-welcome";
import { createMissingProfiles } from "@/lib/profile/backfill";
import { sendBasicsReminders } from "@/lib/admin/basics-reminder";
import { sendAutoJodis } from "@/lib/jodi/auto";
import { emailWaitingCollabReminders } from "@/lib/email/collab";
import { DIGEST_DAILY_MAX, sendDailyDigest } from "@/lib/email/digest";
import { emailWaitingWeekly } from "@/lib/email/waiting-weekly";
import { sendProfileNudges } from "@/lib/email/profile-nudge";
import { publishDueSpotlights } from "@/lib/spotlight/admin";

// Vercel Cron calls this once a day (see vercel.json) to send each member a summary of what they missed,
// a one-time "finish your profile" email to members who joined over a day ago and left it unfinished,
// and members with an unfinished profile get the Peerpop welcome as a chat message the evening they join. Up to 10 pairs of creators also get
// an automatic collab Jodi suggestion from the Peerpop account.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const now = Date.now();
    // Peerpop Spotlights scheduled for 7:30 PM go first, so their few emails come before the daily ones.
    const spotlights = await publishDueSpotlights(now).catch((err) => {
      console.error("spotlight", err);
      return 0;
    });
    // People who signed up but never got a profile get one now, so the welcome reaches them too.
    const backfilled = await createMissingProfiles(now).catch((err) => {
      console.error("missing profiles", err);
      return 0;
    });
    const welcomes = await sendAutoWelcomes(now).catch((err) => {
      console.error("auto welcome", err);
      return 0;
    });
    const basics = await sendBasicsReminders(now).catch((err) => {
      console.error("city and niche reminder", err);
      return 0;
    });
    const jodis = await sendAutoJodis(now).catch((err) => {
      console.error("auto jodi", err);
      return 0;
    });
    const waiting = await emailWaitingCollabReminders(now).catch((err) => {
      console.error("collab waiting reminders", err);
      return 0;
    });
    // Weekly "creators are waiting for your reply" goes first; the daily summary gets the rest of the same 40.
    const waitingWeekly = await emailWaitingWeekly(now).catch((err) => {
      console.error("waiting weekly email", err);
      return 0;
    });
    return Response.json({ waitingWeekly, digests: await sendDailyDigest(now, Math.max(0, DIGEST_DAILY_MAX - waitingWeekly)), nudges: await sendProfileNudges(now), backfilled, welcomes, basics, jodis, waiting, spotlights });
  } catch (err) {
    console.error("email digest cron", err);
    return new Response("Digest run failed", { status: 500 });
  }
}
