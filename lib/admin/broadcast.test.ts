import { describe, expect, it } from "vitest";
import { parseHandles, personalise, pickRecipients } from "./broadcast";

const people = [
  { id: "o", name: "Peerpop", handle: "peerpop", gaps: [] },
  { id: "a", name: "Asha Rao", handle: "asha", gaps: ["Photo"] },
  { id: "b", name: "Bo", handle: "bo", gaps: [] },
  { id: "c", name: "Cy", handle: null, gaps: ["Profile"] },
  { id: "d", name: "Dev", handle: "dev", gaps: ["Bio"] },
];

describe("pickRecipients", () => {
  it("skips the official account, people without a profile and people who blocked Peerpop", () => {
    expect(pickRecipients(people, "everyone", "o", new Set(["d"])).map((p) => p.id)).toEqual(["a", "b"]);
  });
  it("incomplete means something is missing from the profile", () => {
    expect(pickRecipients(people, "incomplete", "o", new Set()).map((p) => p.id)).toEqual(["a", "d"]);
  });
});

describe("missing city or niche", () => {
  it("only people whose city or niche is blank", () => {
    const list = [
      { id: "o", name: "Peerpop", handle: "peerpop", gaps: ["City"] },
      { id: "a", name: "A", handle: "a", gaps: ["City", "Photo"] },
      { id: "b", name: "B", handle: "b", gaps: ["Niches"] },
      { id: "c", name: "C", handle: "c", gaps: ["Bio"] },
      { id: "d", name: "D", handle: "d", gaps: [] },
    ];
    expect(pickRecipients(list, "basics", "o", new Set()).map((p) => p.id)).toEqual(["a", "b"]);
  });
});

describe("new members", () => {
  it("only people with profile gaps who never got a Peerpop message", () => {
    expect(pickRecipients(people, "new", "o", new Set(), new Set(["a"])).map((p) => p.id)).toEqual(["d"]);
  });
});

describe("personalise", () => {
  it("uses the first name, or 'there'", () => {
    expect(personalise("Hi {name}! {Name} again", "Asha Rao")).toBe("Hi Asha! Asha again");
    expect(personalise("Hi {name}", null)).toBe("Hi there");
  });
});

describe("hand-picked creators", () => {
  it("reads handles from lines, commas, @ and profile links", () => {
    expect(parseHandles("noorsabha\n@NeelamIsrani, www.peerpop.in/c/sheebapathak/ x noorsabha")).toEqual(["noorsabha", "neelamisrani", "sheebapathak"]);
  });
  it("sends only to the picked handles, never to blocked people or the Peerpop account", () => {
    const list = [
      { id: "a", name: "A", handle: "amy", gaps: [] },
      { id: "b", name: "B", handle: "Bob", gaps: ["City"] },
      { id: "c", name: "C", handle: "cat", gaps: [] },
      { id: "o", name: "P", handle: "peerpop", gaps: [] },
    ];
    expect(pickRecipients(list, "picked", "o", new Set(["c"]), new Set(), new Set(["bob", "cat", "peerpop"])).map((p) => p.id)).toEqual(["b"]);
  });
});
