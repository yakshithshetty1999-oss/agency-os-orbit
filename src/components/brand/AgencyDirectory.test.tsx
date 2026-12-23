import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { AgencyDirectory } from "./AgencyManagementPages";

const mocked = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useSearch: () => ({}), useNavigate: () => mocked.navigate,
  Link: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/brand/useBrandMarketing", () => ({ useBrandMarketing: () => ({ isValid: true, brandId: "b1" }) }));
vi.mock("@/components/brand/useBrand", () => ({ useBrand: () => ({ workspace: { id: "workspace-1" }, role: "Brand Owner" }) }));
vi.mock("@/lib/demo/store", () => ({ useDemo: (selector?: (s: unknown) => unknown) => {
  const state = { agencies: [], agencyAssignments: [], brands: [], update: vi.fn() };
  return selector ? selector(state) : state;
} }));
vi.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: { children: ReactNode; value: string; onValueChange: (v: string) => void }) => <select value={value} onChange={(e) => onValueChange(e.target.value)}>{children}</select>,
  SelectContent: ({ children }: { children: ReactNode }) => children,
  SelectTrigger: () => null, SelectValue: () => null,
  SelectItem: ({ children, value }: { children: ReactNode; value: string }) => <option value={value}>{children}</option>,
}));
afterEach(() => { cleanup(); mocked.navigate.mockClear(); });
describe("agency directory type filter", () => {
  it.each(["Creative", "all"])("preserves the chosen type %s", (type) => {
    render(<AgencyDirectory />);
    const option = screen.getByRole("option", { name: /^Creative$/ });
    fireEvent.change(option.closest("select")!, { target: { value: type } });
    const options = mocked.navigate.mock.calls[0]?.[0] as { search: (previous: object) => { type: string } };
    expect(options.search({}).type).toBe(type);
  });
});
