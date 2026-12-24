// Resend webhooks (opens, deliveries, bounces, complaints). Resend signs them the Svix way.
import { createHmac, timingSafeEqual } from "node:crypto";

/** True when the body really came from Resend: HMAC-SHA256 of "id.timestamp.body" with the whsec_ secret, within 5 minutes. */
export function verifyResendSignature(
  body: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  now: number,
) {
  if (!headers.id || !headers.timestamp || !headers.signature || !secret) return false;
  const ts = Number(headers.timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${headers.id}.${headers.timestamp}.${body}`).digest();
  return headers.signature.split(" ").some((part) => {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) return false;
    const got = Buffer.from(sig, "base64");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

/** "email.opened" → "opened". Only the events we keep. */
export function eventName(type: unknown) {
  const t = typeof type === "string" ? type.replace(/^email\./, "") : "";
  return ["sent", "delivered", "delivery_delayed", "opened", "clicked", "bounced", "complained", "failed"].includes(t) ? t : null;
}
