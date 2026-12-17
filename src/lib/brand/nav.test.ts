import { describe, expect, it } from "vitest";
import { agencyNav } from "@/components/app/nav";
import { brandNavigation, brandRoutePermission, brandSearchActions } from "./nav";
import { can } from "./model";
const agencyPaths = agencyNav.flatMap((g) => g.items.map((i) => i.to));
const brandItems = brandNavigation.flatMap((g) => g.items);
describe("product navigation separation", () => {
  it("Agency OS menu contains no Brand OS pages", () => expect(agencyPaths.some((p) => p.startsWith("/brand/"))).toBe(false));
  it("Brand OS menu contains only Brand OS pages", () => expect(brandItems.filter((i) => !i.soon).every((i) => i.to.startsWith("/brand/"))).toBe(true));
  it("agency knowledge library is never in Brand OS", () => expect(brandItems.some((i) => i.to === "/assistant/knowledge")).toBe(false));
  it("has the requested sections in each product", () => { expect(agencyNav).toHaveLength(17); expect(brandNavigation).toHaveLength(17); });
  it("places Team Workspace immediately before Clients & Brands", () => {
    const labels = agencyNav.map((g) => g.label);
    expect(labels.indexOf("Team Workspace")).toBe(labels.indexOf("Clients & Brands") - 1);
  });
  it("keeps the four marketing pages in the Team Workspace section", () => {
    const section = agencyNav.find((g) => g.label === "Team Workspace");
    expect(section?.items.map((i) => i.to)).toEqual(["/my-marketing", "/my-marketing/reports", "/my-marketing/insights", "/my-marketing/reviews"]);
  });
  it("places Client Communication immediately after Clients & Brands", () => {
    const labels = agencyNav.map((g) => g.label);
    expect(labels.indexOf("Client Communication")).toBe(labels.indexOf("Clients & Brands") + 1);
  });
  it("links the Team Workspace hub from the Agency menu", () => {
    expect(agencyPaths).toContain("/team-workspace");
  });
  it("links every My Marketing Workspace page from the Agency menu", () => {
    for (const p of ["/my-marketing", "/my-marketing/reports", "/my-marketing/insights", "/my-marketing/reviews"]) {
      expect(agencyPaths).toContain(p);
    }
    expect(agencyNav.flatMap((g) => g.items).filter((i) => i.to.startsWith("/my-marketing")).every((i) => i.isNew)).toBe(true);
  });
  it("places Brand OS Communication immediately after Approvals & Requests", () => {
    const labels = brandNavigation.map((g) => g.label);
    expect(labels.indexOf("Communication")).toBe(labels.indexOf("Approvals & Requests") + 1);
  });
});
describe("search bar actions", () => {
  const pull = brandSearchActions.find((x) => x.title === "Pull live report");
  it("offers Pull live report when that phrase is typed", () => {
    expect(pull).toBeDefined();
    const haystack = `${pull?.title ?? ""} ${pull?.keywords ?? ""}`.toLowerCase();
    expect("pull live report".split(" ").every((w) => haystack.includes(w))).toBe(true);
  });
  it("opens the assistant intelligence page with the live-report dialog", () => {
    expect(pull?.to).toBe("/brand/ai-assistant/intelligence");
    expect(pull?.search).toEqual({ report: "live" });
  });
  it("needs AI access", () => expect(pull?.permission).toBe("ai"));
});
describe("direct URL access", () => {
  it("Brand Manager cannot open subscription by URL", () => expect(can("Brand Manager", brandRoutePermission("/brand/settings/subscription")!)).toBe(false));
  it("Brand Manager cannot open payments by URL", () => expect(can("Brand Manager", brandRoutePermission("/brand/business/payments")!)).toBe(false));
  it("Brand Manager cannot open team settings by URL", () => expect(can("Brand Manager", brandRoutePermission("/brand/settings/team")!)).toBe(false));
  it("AI chat threads need AI access", () => expect(brandRoutePermission("/brand/ai-assistant/chat/abc")).toBe("ai"));
});
