import { sendCollabAskToAll } from "@/lib/collabs/ask-all";

// Vercel Cron calls this every evening around 10:30 PM IST (see vercel.json). It only sends inside
// the one-night window in lib/collabs/ask-all.ts, and never to anyone twice.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return Response.json(await sendCollabAskToAll(Date.now()));
  } catch (err) {
    console.error("collab ask cron", err);
    return new Response("Project ask failed", { status: 500 });
  }
}
