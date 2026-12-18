import { describe, expect, it } from "vitest";
import { chatStarters } from "./starters";

describe("chatStarters", () => {
  it("leads with the collab that matched them", () => {
    const s = chatStarters({ name: "Riya", city: "pune", niches: ["food"] }, { name: "Aman Shah", city: "pune", niches: ["comedy"] }, { title: "Street food reel", mine: false });
    expect(s[0]).toBe('Hi Aman! "Street food reel" ke liye excited hoon. Shoot kab karein?');
    expect(s[1]).toContain("Hum dono Pune se hain");
    expect(s).toHaveLength(3);
  });

  it("thanks the joiner when it's my collab", () => {
    expect(chatStarters({ name: "A", city: null, niches: [] }, { name: "B", city: null, niches: [] }, { title: "X", mine: true })[0]).toContain("join karne ke liye thanks");
  });

  it("uses a shared niche and the two cities", () => {
    const s = chatStarters({ name: "Riya", city: "mumbai", niches: ["fashion"] }, { name: "Neha", city: "delhi", niches: ["fashion"] });
    expect(s[0]).toBe("Hi Neha! Dono fashion creators! Ek Collab reel banayein? Aapki audience + meri audience.");
    expect(s[1]).toContain("dono shehron");
  });

  it("mixes related niches", () => {
    const s = chatStarters({ name: "Riya", city: null, niches: ["food"] }, { name: "Neha", city: null, niches: ["travel"] });
    expect(s[0]).toBe("Hi Neha! Aap travel, main food. Dono mix karke ek mazedaar reel?");
  });

  it("falls back when profiles are empty", () => {
    const s = chatStarters({ name: null, city: null, niches: [] }, { name: null, city: null, niches: [] });
    expect(s).toEqual(["Hi! Aapka content accha laga. Collab karein?", "Ek reel. Do audience. Saath mein try karein?"]);
  });
});
