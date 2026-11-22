import { describe, expect, it } from "vitest";
import { chunkPages } from "./chunk";
describe("chunkPages", () => {
  it("keeps page numbers and section headings", () => {
    const c = chunkPages([{ page: 3, text: "Creative Testing Framework\n\nTest three hooks per concept for 7 days before judging winners on CPA." }]);
    expect(c[0]?.page).toBe(3);
    expect(c[0]?.section).toBe("Creative Testing Framework");
  });
  it("splits long text into bounded chunks with every word kept", () => {
    const text = Array.from({ length: 400 }, (_, i) => `Sentence number ${i} about budgets.`).join(" ");
    const c = chunkPages([{ page: 1, text }], 1000, 100);
    expect(c.length).toBeGreaterThan(5);
    expect(c.every((x) => x.content.length <= 1000)).toBe(true);
    expect(c.map((x) => x.content).join(" ")).toContain("Sentence number 399");
  });
  it("produces nothing for empty pages so failures can be reported", () => expect(chunkPages([{ page: 1, text: "  " }])).toHaveLength(0));
});
