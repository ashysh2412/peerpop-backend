import { describe, expect, it } from "vitest";
import { NOT_SPECIFIED, payLabel, validatePay } from "./pay";

describe("validatePay", () => {
  it("requires a type on brand deals", () => {
    expect(validatePay({ type: "", amount: "" }, true)).toEqual({ ok: false, errors: { pay_type: "Pick how creators are paid." } });
  });
  it("lets projects leave it empty", () => {
    expect(validatePay({ type: "", amount: "" }, false)).toEqual({ ok: true, value: { pay_type: null, pay_amount: null } });
  });
  it("keeps a tidy amount", () => {
    expect(validatePay({ type: "paid", amount: "  ₹5,000  per reel " }, true)).toEqual({ ok: true, value: { pay_type: "paid", pay_amount: "₹5,000 per reel" } });
  });
  it("rejects unknown types and amounts on unpaid work", () => {
    expect(validatePay({ type: "free", amount: "" }, true).ok).toBe(false);
    expect(validatePay({ type: "unpaid", amount: "₹500" }, false).ok).toBe(false);
  });
});

describe("payLabel", () => {
  it("never guesses for old listings", () => {
    expect(payLabel({ pay_type: null, pay_amount: null })).toBe(NOT_SPECIFIED);
    expect(payLabel(undefined)).toBe(NOT_SPECIFIED);
  });
  it("shows the type and the amount when given", () => {
    expect(payLabel({ pay_type: "commission", pay_amount: "10% per sale" })).toBe("Commission-based · 10% per sale");
    expect(payLabel({ pay_type: "barter", pay_amount: null })).toBe("Barter");
  });
});
