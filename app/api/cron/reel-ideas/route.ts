import { reelIdeaRun } from "@/lib/reel-ideas/run";

// Vercel Cron calls this every day at 11:30 AM IST (see vercel.json). Every 3 days it posts the next reel idea
// from Admin → Reel ideas and emails it once to each creator — only while REEL_IDEAS_ON is true.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await reelIdeaRun(Date.now()));
  } catch (err) {
    console.error("reel idea cron", err);
    return new Response("Reel idea run failed", { status: 500 });
  }
}
