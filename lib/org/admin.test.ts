import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { funnel } = await import("./admin");

const e = (visit_id: string, event: string, org_type: string | null = null) => ({ visit_id, event, org_type, created_at: "2026-12-15T06:00:00Z" });

describe("brand registration funnel", () => {
  const events = [
    e("a", "opened"), e("a", "started", "brand"), e("a", "code_sent", "brand"), e("a", "verified", "brand"), e("a", "completed", "brand"),
    e("b", "opened"), e("b", "started", "agency"),
    e("c", "opened"),
    e("d", "opened"), e("d", "started", "brand"), e("d", "code_sent", "brand"),
  ];
  it("counts each visit once per step, and abandoned = started but not finished", () => {
    expect(funnel(events)).toEqual({ opened: 4, started: 3, codeSent: 2, completed: 1, abandoned: 2 });
  });
  it("splits brands and agencies", () => {
    expect(funnel(events, "brand")).toEqual({ opened: 2, started: 2, codeSent: 2, completed: 1, abandoned: 1 });
    expect(funnel(events, "agency")).toEqual({ opened: 1, started: 1, codeSent: 0, completed: 0, abandoned: 1 });
  });
});
