import { describe, expect, it } from "vitest";
import { cleanInstagram, cleanSource, cleanWebsite } from "./catalog";
import { validateOrg } from "./validate";

describe("brand sign-up fields", () => {
  it("cleans the website", () => {
    expect(cleanWebsite("acme.in")).toBe("https://acme.in");
    expect(cleanWebsite(" https://www.acme.in/ ")).toBe("https://www.acme.in");
    expect(cleanWebsite("acme")).toBeNull();
    expect(cleanWebsite("")).toBeNull();
    expect(cleanWebsite("javascript:alert(1)")).toBeNull();
  });
  it("cleans the Instagram handle", () => {
    expect(cleanInstagram("@acme.foods")).toBe("acme.foods");
    expect(cleanInstagram("https://www.instagram.com/acmefoods/")).toBe("acmefoods");
    expect(cleanInstagram("acme foods")).toBeNull();
    expect(cleanInstagram("")).toBeNull();
  });
  it("keeps the ad source plain", () => {
    expect(cleanSource("meta")).toBe("meta");
    expect(cleanSource("<script>")).toBeNull();
    expect(cleanSource(null)).toBeNull();
  });
});

describe("brand registration form", () => {
  const good = { org_type: "brand", org_name: " Acme  Foods ", contact_name: "Riya", industry: "food", city_slug: "mumbai", website: "", instagram: "@acmefoods" };
  it("accepts a good form and tidies it", () => {
    const r = validateOrg(good);
    expect(r.ok && r.value).toEqual({ org_type: "brand", org_name: "Acme Foods", contact_name: "Riya", industry: "food", city_slug: "mumbai", website_url: null, instagram_handle: "acmefoods" });
  });
  it("needs a website or Instagram", () => {
    const r = validateOrg({ ...good, instagram: "" });
    expect(!r.ok && r.field).toBe("website");
  });
  it("rejects unknown types, industries and cities", () => {
    expect(validateOrg({ ...good, org_type: "creator" }).ok).toBe(false);
    expect(validateOrg({ ...good, industry: "weapons" }).ok).toBe(false);
    expect(validateOrg({ ...good, city_slug: "atlantis" }).ok).toBe(false);
  });
});
