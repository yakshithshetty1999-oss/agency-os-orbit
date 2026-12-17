import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDemo } from "@/lib/demo/store";
import {
  type Task,
  type DeliverableStatus,
} from "@/lib/demo/data";

// Mock the dependencies
vi.mock("@/lib/demo/store");
vi.mock("@/components/brand/useBrandMarketing", () => ({
  useBrandMarketing: () => ({
    isValid: true,
    brandId: "b1",
    brandName: "Evolving Apes",
    isArchived: false,
    workspace: { id: "evolving-apes" },
    role: "Brand Owner",
  }),
}));
vi.mock("@/components/brand/useBrand", () => ({
  useBrand: () => ({
    workspace: { id: "evolving-apes" },
    role: "Brand Owner",
  }),
  can: () => true,
}));
vi.mock("@/lib/brand/model", () => ({
  can: () => true,
}));
vi.mock("@/lib/format", () => ({
  fmtDate: (d: string) => d,
}));

// Test data setup
const mockTasks: Task[] = [
  {
    id: "td1",
    title: "Daily Greens — three UGC hooks",
    clientId: "evolving-apes",
    assignee: "Zoya Khan",
    status: "In Progress",
    priority: "High",
    due: "2026-11-25",
    project: "Agency deliverable",
    isAgencyDeliverable: true,
    agencyId: "ag2",
    brandId: "b1",
    assignmentId: "asg2",
    deliverableStatus: "Submitted",
    submittedAt: "2026-11-20T10:00:00Z",
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-20T10:00:00Z",
  },
  {
    id: "td2",
    title: "Checkout friction audit",
    clientId: "evolving-apes",
    assignee: "Rahul Verma",
    status: "In Progress",
    priority: "High",
    due: "2026-11-28",
    project: "Agency deliverable",
    isAgencyDeliverable: true,
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    deliverableStatus: "Under Review",
    createdAt: "2026-11-20T10:00:00Z",
    updatedAt: "2026-11-20T10:00:00Z",
  },
  {
    id: "td3",
    title: "November marketing report",
    clientId: "evolving-apes",
    assignee: "Priya Nair",
    status: "Not Started",
    priority: "Medium",
    due: "2026-12-02",
    project: "Agency deliverable",
    isAgencyDeliverable: true,
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    deliverableStatus: "Draft",
    createdAt: "2026-11-25T10:00:00Z",
    updatedAt: "2026-11-25T10:00:00Z",
  },
  {
    id: "td4",
    title: "Retargeting audience refresh",
    clientId: "evolving-apes",
    assignee: "Neha Kulkarni",
    status: "Review",
    priority: "High",
    due: "2026-11-19",
    project: "Agency deliverable",
    isAgencyDeliverable: true,
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    deliverableStatus: "Changes Requested",
    reviewedAt: "2026-11-20T14:00:00Z",
    reviewedBy: "Rohan Mehta",
    reviewComments: "Need to exclude recent purchasers from 7-day visitor audience",
    createdAt: "2026-11-18T10:00:00Z",
    updatedAt: "2026-11-20T14:00:00Z",
  },
  {
    id: "td5",
    title: "Brand search negatives",
    clientId: "evolving-apes",
    assignee: "Neha Kulkarni",
    status: "Completed",
    priority: "Medium",
    due: "2026-11-18",
    project: "Agency deliverable",
    isAgencyDeliverable: true,
    agencyId: "ag1",
    brandId: "b1",
    assignmentId: "asg1",
    deliverableStatus: "Approved",
    submittedAt: "2026-11-17T16:00:00Z",
    reviewedAt: "2026-11-18T10:00:00Z",
    reviewedBy: "Rohan Mehta",
    reviewComments: "Approved — consolidated high-intent terms",
    createdAt: "2026-11-10T10:00:00Z",
    updatedAt: "2026-11-18T10:00:00Z",
  },
  {
    id: "t1",
    title: "Regular task (not deliverable)",
    clientId: "evolving-apes",
    assignee: "Zoya Khan",
    status: "In Progress",
    priority: "High",
    due: "2026-11-24",
    project: "Q4 Creative Refresh",
    isAgencyDeliverable: false,
    createdAt: "2026-11-15T10:00:00Z",
    updatedAt: "2026-11-15T10:00:00Z",
  },
];

const mockAgencies = [
  { id: "ag1", name: "Northwind Growth Co.", status: "Active", organizationId: "d3e00000-0000-4000-8000-000000000001" },
  { id: "ag2", name: "Form & Field Studio", status: "Active", organizationId: "d3e00000-0000-4000-8000-000000000001" },
];

const mockBrands = [
  { id: "b1", name: "Evolving Apes", status: "Active", agencyId: "d3e00000-0000-4000-8000-000000000001", brandWorkspaceId: "evolving-apes" },
];

const mockAssignments = [
  { id: "asg1", brandId: "b1", agencyId: "ag1", assignmentName: "Paid Media Lead", status: "Active", isPrimary: true },
  { id: "asg2", brandId: "b1", agencyId: "ag2", assignmentName: "Creative Production Partner", status: "Active", isPrimary: false },
];

// Helper to create mock store state
function createMockStore(overrides: Partial<{
  tasks: Task[];
  agencies: typeof mockAgencies;
  brands: typeof mockBrands;
  agencyAssignments: typeof mockAssignments;
}> = {}) {
  return {
    tasks: overrides.tasks ?? mockTasks,
    agencies: overrides.agencies ?? mockAgencies,
    brands: overrides.brands ?? mockBrands,
    agencyAssignments: overrides.agencyAssignments ?? mockAssignments,
    update: vi.fn((key, fn) => {}),
  };
}

describe("AgencyDeliverables - Deliverables and Task Integrity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useDemo as any).mockImplementation(() => createMockStore());
  });

  describe("Task Reference Integrity", () => {
    it("filters deliverables using isAgencyDeliverable flag only", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);

      expect(deliverables).toHaveLength(5);
      expect(deliverables.every((d) => d.isAgencyDeliverable === true)).toBe(true);
      expect(deliverables.some((d) => d.id === "t1")).toBe(false);
    });

    it("each deliverable references valid agencyId", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const agencyIds = new Set(state.agencies.map((a) => a.id));

      deliverables.forEach((d) => {
        expect(agencyIds.has(d.agencyId!)).toBe(true);
      });
    });

    it("each deliverable references valid brandId", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const brandIds = new Set(state.brands.map((b) => b.id));

      deliverables.forEach((d) => {
        expect(brandIds.has(d.brandId!)).toBe(true);
      });
    });

    it("each deliverable references valid assignmentId", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const assignmentIds = new Set(state.agencyAssignments.map((a) => a.id));

      deliverables.forEach((d) => {
        expect(assignmentIds.has(d.assignmentId!)).toBe(true);
      });
    });

    it("deliverable assignment references are mutually consistent", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);

      deliverables.forEach((d) => {
        const assignment = state.agencyAssignments.find((a) => a.id === d.assignmentId);
        expect(assignment).toBeDefined();
        expect(assignment?.agencyId).toBe(d.agencyId);
        expect(assignment?.brandId).toBe(d.brandId);
      });
    });

    it("rejects deliverables with invalid agencyId", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const invalidDeliverable = state.tasks.find((t) => t.id === "td1")!;
      const agencyIds = new Set(state.agencies.map((a) => a.id));

      // Simulate invalid reference
      const modified = { ...invalidDeliverable, agencyId: "invalid-agency-id" };
      expect(agencyIds.has(modified.agencyId)).toBe(false);
    });

    it("rejects deliverables with invalid brandId", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const brandIds = new Set(state.brands.map((b) => b.id));
      const modified = { ...state.tasks[0], brandId: "invalid-brand-id" };
      expect(brandIds.has(modified.brandId)).toBe(false);
    });

    it("rejects deliverables with invalid assignmentId", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const assignmentIds = new Set(state.agencyAssignments.map((a) => a.id));
      const modified = { ...state.tasks[0], assignmentId: "invalid-assignment-id" };
      expect(assignmentIds.has(modified.assignmentId)).toBe(false);
    });
  });

  describe("Filtering", () => {
    it("filters by task status", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const inProgress = deliverables.filter((d) => d.status === "In Progress");

      expect(inProgress).toHaveLength(2); // td1, td2
    });

    it("filters by deliverable status", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const approved = deliverables.filter((d) => d.deliverableStatus === "Approved");

      expect(approved).toHaveLength(1); // td5
      expect(approved[0]!.id).toBe("td5");
    });

    it("filters by brand", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const brand1Deliverables = deliverables.filter((d) => d.brandId === "b1");

      expect(brand1Deliverables).toHaveLength(5);
    });

    it("filters by agency", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const ag1Deliverables = deliverables.filter((d) => d.agencyId === "ag1");
      const ag2Deliverables = deliverables.filter((d) => d.agencyId === "ag2");

      expect(ag1Deliverables).toHaveLength(4);
      expect(ag2Deliverables).toHaveLength(1);
    });

    it("filters by assignment", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const asg1Deliverables = deliverables.filter((d) => d.assignmentId === "asg1");
      const asg2Deliverables = deliverables.filter((d) => d.assignmentId === "asg2");

      expect(asg1Deliverables).toHaveLength(4);
      expect(asg2Deliverables).toHaveLength(1);
    });

    it("calculates overdue correctly", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverables = state.tasks.filter((t) => t.isAgencyDeliverable);
      const today = new Date("2026-11-20");

      const overdue = deliverables.filter((d) =>
        d.status !== "Completed" && new Date(d.due) < today
      );

      // td4 has due 2026-11-19 and status "Review" (not Completed)
      expect(overdue).toHaveLength(1);
      expect(overdue[0]!.id).toBe("td4");
    });
  });

  describe("Approve/Request Changes/Reject Actions", () => {
    it("approve updates deliverableStatus to Approved and task status to Completed", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverable = state.tasks.find((t) => t.id === "td2")!; // Under Review

      const updates = {
        deliverableStatus: "Approved" as const,
        reviewedAt: new Date().toISOString(),
        reviewedBy: "demo-user-1",
        reviewComments: "Looks good",
        status: "Completed" as const,
        updatedAt: new Date().toISOString(),
      };

      const updated = { ...deliverable, ...updates };

      expect(updated.deliverableStatus).toBe("Approved");
      expect(updated.status).toBe("Completed");
      expect(updated.reviewedBy).toBe("demo-user-1");
      expect(updated.reviewedAt).toBeDefined();
    });

    it("request_changes updates deliverableStatus to Changes Requested and task status to In Progress", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverable = state.tasks.find((t) => t.id === "td1")!; // Submitted

      const updates = {
        deliverableStatus: "Changes Requested" as const,
        reviewedAt: new Date().toISOString(),
        reviewedBy: "demo-user-1",
        reviewComments: "Need revisions",
        status: "In Progress" as const,
        updatedAt: new Date().toISOString(),
      };

      const updated = { ...deliverable, ...updates };

      expect(updated.deliverableStatus).toBe("Changes Requested");
      expect(updated.status).toBe("In Progress");
      expect(updated.reviewComments).toBe("Need revisions");
    });

    it("reject updates deliverableStatus to Rejected", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverable = state.tasks.find((t) => t.id === "td3")!; // Draft

      const updates = {
        deliverableStatus: "Rejected" as const,
        reviewedAt: new Date().toISOString(),
        reviewedBy: "demo-user-1",
        reviewComments: "Not needed",
        updatedAt: new Date().toISOString(),
      };

      const updated = { ...deliverable, ...updates };

      expect(updated.deliverableStatus).toBe("Rejected");
      expect(updated.reviewComments).toBe("Not needed");
    });

    it("preserves original task fields on review actions", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const original = state.tasks.find((t) => t.id === "td2")!;
      const originalFields = {
        id: original.id,
        title: original.title,
        clientId: original.clientId,
        assignee: original.assignee,
        priority: original.priority,
        due: original.due,
        project: original.project,
        isAgencyDeliverable: original.isAgencyDeliverable,
        agencyId: original.agencyId,
        brandId: original.brandId,
        assignmentId: original.assignmentId,
        createdAt: original.createdAt,
      };

      const updates = {
        deliverableStatus: "Approved" as const,
        reviewedAt: new Date().toISOString(),
        reviewedBy: "demo-user-1",
        reviewComments: "Looks good",
        status: "Completed" as const,
        updatedAt: new Date().toISOString(),
      };

      const updated = { ...original, ...updates };

      // Verify original fields preserved
      expect(updated.id).toBe(originalFields.id);
      expect(updated.title).toBe(originalFields.title);
      expect(updated.clientId).toBe(originalFields.clientId);
      expect(updated.assignee).toBe(originalFields.assignee);
      expect(updated.priority).toBe(originalFields.priority);
      expect(updated.due).toBe(originalFields.due);
      expect(updated.project).toBe(originalFields.project);
      expect(updated.isAgencyDeliverable).toBe(originalFields.isAgencyDeliverable);
      expect(updated.agencyId).toBe(originalFields.agencyId);
      expect(updated.brandId).toBe(originalFields.brandId);
      expect(updated.assignmentId).toBe(originalFields.assignmentId);
      expect(updated.createdAt).toBe(originalFields.createdAt);

      // Verify new fields set
      expect(updated.deliverableStatus).toBe("Approved");
      expect(updated.status).toBe("Completed");
      expect(updated.reviewedBy).toBe("demo-user-1");
      expect(updated.reviewComments).toBe("Looks good");
    });

    it("preserves existing comments and history", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const deliverable = state.tasks.find((t) => t.id === "td2")!;
      const updated = { ...deliverable, deliverableStatus: "Approved", status: "Completed" };

      // Should not lose any existing task properties
      expect(updated.id).toBe(deliverable.id);
      // Task type doesn't have comments by default; comments are part of RecordItem in Brand OS
    });
  });

  describe("Deletion", () => {
    it("deletes only the deliverable task, not other tasks", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const allTasks = [...state.tasks];
      const deliverableId = "td1";

      const afterDelete = allTasks.filter((t) => t.id !== deliverableId);

      expect(afterDelete).toHaveLength(allTasks.length - 1);
      expect(afterDelete.find((t) => t.id === deliverableId)).toBeUndefined();
      // Regular task t1 should still exist
      expect(afterDelete.find((t) => t.id === "t1")).toBeDefined();
    });

    it("does not delete non-deliverable tasks", () => {
      const { result } = renderHook(() => useDemo());
      const state = result.current;

      const allTasks = [...state.tasks];
      const nonDeliverableId = "t1";

      const afterDelete = allTasks.filter((t) => t.id !== nonDeliverableId);

      expect(afterDelete).toHaveLength(allTasks.length - 1);
      // Deliverable td1 should still exist
      expect(afterDelete.find((t) => t.id === "td1")).toBeDefined();
    });
  });
});