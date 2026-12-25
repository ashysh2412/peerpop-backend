import { sendAutoWelcomes } from "@/lib/admin/auto-welcome";
import { sendAutoJodis } from "@/lib/jodi/auto";
import { createMissingProfiles } from "@/lib/profile/backfill";
import { sendCheckins } from "@/lib/jodi/checkin";
import { publishDueSpotlights } from "@/lib/spotlight/admin";
import { prepareWeeklyDraft } from "@/lib/spotlight/auto-draft";

// Vercel Cron calls this every morning (see vercel.json) for a second Auto Jodi run.
// The evening run is part of the email-digest cron. Also sends the 3-day "Jodi se baat hui?" check-ins.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const now = Date.now();
    // Morning catch-up too: profiles for sign-ups who never got one, then the welcome for anyone still missing it.
    const backfilled = await createMissingProfiles(now).catch((err) => {
      console.error("missing profiles", err);
      return 0;
    });
    const welcomes = await sendAutoWelcomes(now).catch((err) => {
      console.error("auto welcome", err);
      return 0;
    });
    const checkins = await sendCheckins(now).catch((err) => {
      console.error("jodi checkin", err);
      return 0;
    });
    // Peerpop Spotlights scheduled for 11:30 AM.
    const spotlights = await publishDueSpotlights(now).catch((err) => {
      console.error("spotlight", err);
      return 0;
    });
    // Wednesdays: next day's Spotlight draft with 4 suggested creators (the admin checks it and presses Publish).
    const spotlightDraft = await prepareWeeklyDraft(now)
      .then((r) => r.status)
      .catch((err) => {
        console.error("spotlight draft", err);
        return "failed";
      });
    return Response.json({ backfilled, welcomes, jodis: await sendAutoJodis(now), checkins, spotlights, spotlightDraft });
  } catch (err) {
    console.error("auto jodi cron", err);
    return new Response("Auto Jodi run failed", { status: 500 });
  }
}
