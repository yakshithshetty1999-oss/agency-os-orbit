import { describe, expect, it } from "vitest";

import { migratePersisted } from "./store";

describe("saved demo state migration", () => {
  it("renames the agency owner everywhere in a state saved under the old name", () => {
    const saved = {
      employees: [{ id: "e1", name: "Vikram Shetty", email: "vikram@northwind.agency" }],
      meetings: [{ id: "m1", participants: ["Arjun Rao", "Vikram Shetty"] }],
      plan: "growth",
    };

    expect(migratePersisted(saved)).toEqual({
      employees: [{ id: "e1", name: "Yakshith Shetty", email: "yakshith@northwind.agency" }],
      meetings: [{ id: "m1", participants: ["Arjun Rao", "Yakshith Shetty"] }],
      plan: "growth",
    });
  });
});
