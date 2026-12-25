import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { eventName, verifyResendSignature } from "./webhook";

const secret = `whsec_${Buffer.from("test-secret-key").toString("base64")}`;
const sign = (id: string, ts: string, body: string) =>
  createHmac("sha256", Buffer.from("test-secret-key")).update(`${id}.${ts}.${body}`).digest("base64");

describe("verifyResendSignature", () => {
  const body = '{"type":"email.opened"}';
  const now = 1_800_000_000_000;
  const ts = String(now / 1000);
  it("accepts a real signature", () => {
    expect(verifyResendSignature(body, { id: "msg_1", timestamp: ts, signature: `v1,${sign("msg_1", ts, body)}` }, secret, now)).toBe(true);
  });
  it("rejects a changed body, an old time or no signature", () => {
    expect(verifyResendSignature(`${body} `, { id: "msg_1", timestamp: ts, signature: `v1,${sign("msg_1", ts, body)}` }, secret, now)).toBe(false);
    expect(verifyResendSignature(body, { id: "msg_1", timestamp: ts, signature: `v1,${sign("msg_1", ts, body)}` }, secret, now + 600_000)).toBe(false);
    expect(verifyResendSignature(body, { id: "msg_1", timestamp: ts, signature: null }, secret, now)).toBe(false);
  });
});

describe("eventName", () => {
  it("keeps known events", () => {
    expect(eventName("email.opened")).toBe("opened");
    expect(eventName("contact.created")).toBeNull();
  });
});
