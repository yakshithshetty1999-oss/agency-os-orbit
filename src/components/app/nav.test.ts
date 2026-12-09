import { describe, expect, it } from "vitest";
import { agencyNav } from "./nav";

const items = agencyNav.flatMap((g) => g.items);
const settings = agencyNav.find((g) => g.label === "Settings");

describe("OR-E Waitlist Request nav entry", () => {
  it("sits directly below Agency Profile in the Settings section", () => {
    const titles = settings?.items.map((i) => i.title) ?? [];
    expect(titles.indexOf("OR-E Waitlist Request")).toBe(titles.indexOf("Agency Profile") + 1);
  });

  it("is the only entry with the colourful highlight bar", () => {
    expect(items.filter((i) => i.highlight).map((i) => i.to)).toEqual(["/access-requests"]);
  });

  it("keeps the queue Agency-Owner only", () => {
    expect(items.find((i) => i.to === "/access-requests")?.ownerOnly).toBe(true);
  });

  it("drops the old Access Requests label", () => {
    expect(items.some((i) => i.title === "Access Requests")).toBe(false);
  });
});
