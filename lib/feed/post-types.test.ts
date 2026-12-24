import { describe, expect, it } from "vitest";
import { postTypeTag, postTypeToSave } from "./post-types";

describe("post types", () => {
  it("saves nothing for General update or junk", () => {
    expect(postTypeToSave("general")).toBeNull();
    expect(postTypeToSave("hack")).toBeNull();
    expect(postTypeToSave(null)).toBeNull();
    expect(postTypeToSave("achievement")).toBe("achievement");
  });
  it("tags only typed posts", () => {
    expect(postTypeTag(null)).toBe("");
    expect(postTypeTag("ask")).toBe("Question");
  });
});
