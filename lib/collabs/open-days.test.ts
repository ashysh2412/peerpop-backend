import { describe, expect, it } from "vitest";
import { canExtend, closesAtFrom, closesLabel } from "./open-days";

const NOW = Date.parse("2026-12-08T12:00:00Z");
const inDays = (d: number) => new Date(NOW + d * 86_400_000).toISOString();

describe("collab open days", () => {
  it("opens new collabs for 14 days", () => {
    expect(closesAtFrom(NOW)).toBe(inDays(14));
  });
  it("labels the time left", () => {
    expect(closesLabel(inDays(14), NOW)).toBe("Closes in 14 days");
    expect(closesLabel(inDays(4.2), NOW)).toBe("Closes in 5 days");
    expect(closesLabel(inDays(0.9), NOW)).toBe("Closes tomorrow");
    expect(closesLabel(inDays(0.2), NOW)).toBe("Closes today");
    expect(closesLabel(inDays(-1), NOW)).toBeNull();
  });
  it("offers Keep open only near the end, and only for open collabs", () => {
    expect(canExtend({ status: "open", closes_at: inDays(10) }, NOW)).toBe(false);
    expect(canExtend({ status: "open", closes_at: inDays(3) }, NOW)).toBe(true);
    expect(canExtend({ status: "open", closes_at: inDays(-2) }, NOW)).toBe(true);
    expect(canExtend({ status: "closed", closes_at: inDays(3) }, NOW)).toBe(false);
  });
});
