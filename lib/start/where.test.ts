import { describe, expect, it } from "vitest";
import { startDestination } from "./where";

describe("Get started link", () => {
  it("signs people in first and brings them back to decide again", () => {
    expect(startDestination({ signedIn: false, brand: false, missing: [] })).toBe("/login?next=%2Fstart");
  });
  it("sends incomplete profiles to Edit profile and complete ones to Discover", () => {
    expect(startDestination({ signedIn: true, brand: false, missing: ["city"] })).toBe("/settings/profile");
    expect(startDestination({ signedIn: true, brand: false, missing: [] })).toBe("/creators");
  });
  it("sends brand logins to their own page", () => {
    expect(startDestination({ signedIn: true, brand: true, missing: ["city"] })).toBe("/brand");
  });
});
