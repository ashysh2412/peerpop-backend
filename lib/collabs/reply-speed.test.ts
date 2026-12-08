import { describe, expect, it } from "vitest";
import { replySpeed } from "./reply-speed";

const NOW = Date.parse("2026-12-08T12:00:00Z");
const ago = (days: number) => new Date(NOW - days * 24 * 3600 * 1000).toISOString();
const pending = (d: number) => ({ status: "pending", created_at: ago(d), responded_at: null });
const answered = (asked: number, replied: number, status = "accepted") => ({ status, created_at: ago(asked), responded_at: ago(replied) });

describe("replySpeed", () => {
  it("is nothing for a collab nobody has applied to", () => {
    expect(replySpeed([], NOW)).toBeNull();
  });
  it("is nothing while requests are new and unanswered", () => {
    expect(replySpeed([pending(2)], NOW)).toBeNull();
  });
  it("is quiet when someone has waited over a week and nobody was answered that week", () => {
    expect(replySpeed([pending(8)], NOW)).toBe("quiet");
    expect(replySpeed([pending(8), answered(20, 15)], NOW)).toBe("quiet");
  });
  it("is not quiet when the poster answered someone this week", () => {
    expect(replySpeed([pending(8), answered(5, 2)], NOW)).toBeNull();
  });
  it("is fast when every answer came within 3 days and nobody waits longer", () => {
    expect(replySpeed([answered(5, 4)], NOW)).toBe("fast");
    expect(replySpeed([answered(5, 4, "declined"), pending(1)], NOW)).toBe("fast");
  });
  it("is not fast when an answer took longer than 3 days", () => {
    expect(replySpeed([answered(10, 2)], NOW)).toBeNull();
  });
  it("is not fast when someone has been waiting over 3 days", () => {
    expect(replySpeed([answered(5, 4), pending(4)], NOW)).toBeNull();
  });
});
