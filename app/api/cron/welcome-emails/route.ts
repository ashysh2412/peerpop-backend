import { runWelcomeBackup } from "@/lib/email/lifecycle/run";

// Vercel Cron calls this every 5 minutes (see vercel.json): new sign-ups from the last 2 days who don't have
// their welcome email yet get it now (once per account). The try at sign-up itself is best effort; this makes it sure.
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const welcomes = await runWelcomeBackup(Date.now()).catch((err) => {
    console.error("welcome emails", err);
    return null;
  });
  return Response.json({ welcomes });
}
