import { runProfileReminders, runWeeklyDigest, runWelcomeBackup } from "@/lib/email/lifecycle/run";
import { weeklyRunNow } from "@/lib/email/lifecycle/rules";

// Vercel Cron calls this every hour (see vercel.json): a backup for welcome emails missed at sign-up, the one-time profile reminder (72 hours after sign-up),
// and on Mon-Thu at 10:45 AM IST the weekly Creator Industry email. Each is switched in lib/email/lifecycle/rules.ts.
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const now = Date.now();
  // Welcome emails that didn't go out at sign-up (still once per account).
  const welcomes = await runWelcomeBackup(now).catch((err) => {
    console.error("welcome backup", err);
    return null;
  });
  const reminders = await runProfileReminders(now).catch((err) => {
    console.error("profile reminders", err);
    return null;
  });
  const weekly = weeklyRunNow(now)
    ? await runWeeklyDigest(now).catch((err) => {
        console.error("weekly digest", err);
        return null;
      })
    : "not this hour";
  return Response.json({ welcomes, reminders, weekly });
}
