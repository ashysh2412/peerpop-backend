import { describe, expect, it } from "vitest";
import { SEEN_PEOPLE_MAX, addSeen, parseSeen } from "./seen";

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

describe("seen people cookie", () => {
  it("ignores junk and keeps the newest ids", () => {
    expect(parseSeen("x.y").size).toBe(0);
    const many = Array.from({ length: SEEN_PEOPLE_MAX + 5 }, (_, i) => id(i));
    const v = addSeen("", many);
    expect(parseSeen(v).size).toBe(SEEN_PEOPLE_MAX);
    expect(parseSeen(v).has(id(0))).toBe(false);
    expect(parseSeen(addSeen(v, [id(0)])).has(id(0))).toBe(true);
  });
});
