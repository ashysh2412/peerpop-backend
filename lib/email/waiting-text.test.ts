import { describe, expect, it } from "vitest";
import { waitingEmailText } from "./waiting-text";

describe("waitingEmailText", () => {
  it("names both kinds of waiting", () => {
    const t = waitingEmailText(2, 1);
    expect(t.subject).toBe("3 creators are waiting for your reply on Peerpop");
    expect(t.lead).toBe(`2 creators want to connect with you and 1 creator said "I'm in" to your project. They are all waiting for your answer.`);
  });
  it("reads right for one person", () => {
    const t = waitingEmailText(1, 0);
    expect(t.subject).toBe("1 creator is waiting for your reply on Peerpop");
    expect(t.lead).toBe("1 creator wants to connect with you. They are waiting for your answer.");
  });
  it("covers only collab requests", () => {
    expect(waitingEmailText(0, 4).lead).toBe(`4 creators said "I'm in" to your project. They are all waiting for your answer.`);
  });
});
