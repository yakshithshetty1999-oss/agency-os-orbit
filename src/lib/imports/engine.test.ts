import { describe, expect, it } from "vitest";
import { applyMapping, checkFile, detectDuplicate, mergeFields, suggestEntity, suggestMapping, toISODate, validate } from "./engine";

describe("import engine", () => {
  it("auto-maps exact headers and leaves uncertain ones unmapped", () => {
    const m = suggestMapping("lead", ["Company", "Email", "Follow-up Date", "Lead owner notes xyz"]);
    expect(m["Company"]?.field).toBe("company");
    expect(m["Follow-up Date"]?.field).toBe("followUp");
    expect(m["Lead owner notes xyz"]?.field).toBeNull();
  });
  it("suggests contacts for a name/email/role sheet", () => expect(suggestEntity(["Name", "Email", "Designation", "Company"])).toBe("contact"));
  it("matches duplicates by email, phone and domain", () => {
    const pool = [{ id: "c1", name: "Rohan", email: "ROHAN@ea.in", phone: "+91 98200 11111", website: "https://www.evolvingapes.com" }];
    expect(detectDuplicate({ name: "R", email: "rohan@ea.in" }, pool).status).toBe("existing");
    expect(detectDuplicate({ name: "X", phone: "9820011111" }, pool).matchId).toBe("c1");
    expect(detectDuplicate({ name: "EA", website: "evolvingapes.com/shop", email: "other@ea.in" }, pool).status).toBe("conflict");
    expect(detectDuplicate({ name: "Someone New" }, pool).status).toBe("new");
  });
  it("never overwrites existing values on fill-only update", () => expect(mergeFields({ email: "a@b.in", phone: "" }, { email: "c@d.in", phone: "123" })).toEqual({ email: "a@b.in", phone: "123" }));
  it("parses Indian DD/MM/YYYY dates as event dates", () => expect(toISODate("05/02/2026")).toBe("2026-02-05"));
  it("rejects rows without required fields or with bad email", () => expect(validate("contact", { email: "bad" }).errors).toHaveLength(2));
  it("validates file type and 20 MB size", () => { expect(checkFile("a.exe", 10)).toMatch(/only/); expect(checkFile("a.csv", 21 * 1024 * 1024)).toMatch(/20 MB/); expect(checkFile("a.xlsx", 10)).toBeNull(); });
  it("applies mapping and ignores unmapped columns", () => expect(applyMapping({ A: " x ", B: "y" }, { A: { field: "name" }, B: { field: null } })).toEqual({ name: "x" }));
});
