import { creativeIdeasRun } from "@/lib/creative-ideas/admin";

// Vercel Cron calls this every day at 11:30 AM IST (see vercel.json). It publishes Creative Ideas editions whose
// scheduled time has come and emails each one once. Does nothing while CREATIVE_IDEAS_LIVE is false.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await creativeIdeasRun(Date.now()));
  } catch (err) {
    console.error("creative ideas cron", err);
    return new Response("Creative Ideas run failed", { status: 500 });
  }
}
