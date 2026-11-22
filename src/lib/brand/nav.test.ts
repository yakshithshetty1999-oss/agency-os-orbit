import { describe, expect, it } from "vitest";
import { agencyNav } from "@/components/app/nav";
import { brandNavigation, brandRoutePermission } from "./nav";
import { can } from "./model";
const agencyPaths = agencyNav.flatMap((g) => g.items.map((i) => i.to));
const brandItems = brandNavigation.flatMap((g) => g.items);
describe("product navigation separation", () => {
  it("Agency OS menu contains no Brand OS pages", () => expect(agencyPaths.some((p) => p.startsWith("/brand"))).toBe(false));
  it("Brand OS menu contains only Brand OS pages", () => expect(brandItems.filter((i) => !i.soon).every((i) => i.to.startsWith("/brand/"))).toBe(true));
  it("agency knowledge library is never in Brand OS", () => expect(brandItems.some((i) => i.to === "/assistant/knowledge")).toBe(false));
  it("has the 16 requested sections in each product", () => { expect(agencyNav).toHaveLength(16); expect(brandNavigation).toHaveLength(16); });
  it("places Client Communication immediately after Clients & Brands", () => {
    const labels = agencyNav.map((g) => g.label);
    expect(labels.indexOf("Client Communication")).toBe(labels.indexOf("Clients & Brands") + 1);
  });
  it("places Brand OS Communication immediately after Approvals & Requests", () => {
    const labels = brandNavigation.map((g) => g.label);
    expect(labels.indexOf("Communication")).toBe(labels.indexOf("Approvals & Requests") + 1);
  });
});
describe("direct URL access", () => {
  it("Finance Manager cannot open campaigns by URL", () => expect(can("Finance Manager", brandRoutePermission("/brand/marketing/campaigns")!)).toBe(false));
  it("Marketing Member cannot open payments by URL", () => expect(can("Marketing Member", brandRoutePermission("/brand/business/payments")!)).toBe(false));
  it("Marketing Member cannot open team settings by URL", () => expect(can("Marketing Member", brandRoutePermission("/brand/settings/team")!)).toBe(false));
  it("AI chat threads need AI access", () => expect(brandRoutePermission("/brand/ai-assistant/chat/abc")).toBe("ai"));
});
