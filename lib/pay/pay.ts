// Compensation on Brand Deals and Creative Projects. Keep in step with the checks in
// supabase/migrations/20261223100000_final_refinement.sql (SQL 41).

export const PAY_TYPES = [
  ["paid", "Paid"],
  ["unpaid", "Unpaid"],
  ["barter", "Barter"],
  ["commission", "Commission-based"],
  ["negotiable", "Negotiable"],
] as const;

export type PayType = (typeof PAY_TYPES)[number][0];

export const PAY_AMOUNT_MAX = 60;
export const NOT_SPECIFIED = "Compensation not specified";

export type Pay = { pay_type: PayType | null; pay_amount: string | null };

type Result = { ok: true; value: Pay } | { ok: false; errors: Record<string, string> };

const isPayType = (v: string): v is PayType => PAY_TYPES.some(([t]) => t === v);

/** Checks the compensation fields of a form. Brand deals must pick a type; projects may leave it empty. */
export function validatePay(raw: { type?: unknown; amount?: unknown }, required: boolean): Result {
  const s = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
  const type = s(raw.type);
  const amount = s(raw.amount);
  const errors: Record<string, string> = {};
  if (!type) {
    if (required) errors.pay_type = "Pick how creators are paid.";
  } else if (!isPayType(type)) errors.pay_type = "Pick an option from the list.";
  if (amount.length > PAY_AMOUNT_MAX) errors.pay_amount = `Keep it under ${PAY_AMOUNT_MAX} characters.`;
  else if (amount && (type === "unpaid" || !type)) errors.pay_amount = type ? "Unpaid work has no amount." : "Pick a type first.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { pay_type: type ? (type as PayType) : null, pay_amount: amount || null } };
}

/** "Paid · ₹5,000–10,000", "Barter", or "Compensation not specified" for old listings. Never guesses. */
export function payLabel(p: Partial<Pay> | null | undefined, missing: string = NOT_SPECIFIED): string {
  const t = p?.pay_type ? PAY_TYPES.find(([v]) => v === p.pay_type)?.[1] : null;
  if (!t) return missing;
  return p?.pay_amount ? `${t} · ${p.pay_amount}` : t;
}

/** Colour for the pay mark: paid-ish in yellow, the rest grey. */
export function payTone(type: string | null | undefined): "brand" | "plain" | "none" {
  if (!type) return "none";
  return type === "paid" || type === "commission" ? "brand" : "plain";
}
