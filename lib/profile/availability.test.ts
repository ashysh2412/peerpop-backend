import { describe, expect, it } from "vitest";
import { CARD_MAX, availabilityLabels } from "./availability";

describe("availabilityLabels", () => {
  it("shows nothing when the creator picked nothing", () => {
    expect(availabilityLabels([])).toEqual([]);
    expect(availabilityLabels(null)).toEqual([]);
  });
  it("keeps a fixed order, drops unknown values and caps cards at two", () => {
    expect(availabilityLabels(["freelance", "x", "networking", "collaborations"], CARD_MAX)).toEqual(["Open to networking", "Open to collaborations"]);
  });
});
