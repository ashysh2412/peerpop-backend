import { refreshWinback, sendWinbackRun } from "@/lib/campaign/winback-d-run";

// Vercel Cron calls this once a day at 11:30 AM IST (see vercel.json). It sends the next batch of the one-time
// Group D email ("Your next collaboration is waiting!") — only while WINBACK_ON is true — and then brings the
// campaign numbers up to date. Every creator gets the email at most once; there are no follow-up reminders.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const now = Date.now();
    const run = await sendWinbackRun(now);
    const numbers = await refreshWinback(now, 100).catch((err) => {
      console.error("winback refresh", err);
      return { checked: 0 };
    });
    return Response.json({ ...run, ...numbers });
  } catch (err) {
    console.error("winback cron", err);
    return new Response("Winback run failed", { status: 500 });
  }
}
