import { useState, useCallback, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTeam, type TMember } from "./useTeam";

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

export interface DepartmentRecord {
  id: string;
  name: string;
  description: string | null;
  memberCount: number;
  members: TMember[];
  managerId: string | null;
  managerName: string | null;
}

export interface UseDepartmentsResult {
  departments: DepartmentRecord[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  createDepartment: (name: string, description?: string) => Promise<boolean>;
  editDepartment: (
    id: string,
    updates: { name?: string; description?: string; manager_id?: string | null },
  ) => Promise<boolean>;
  deleteDepartment: (name: string) => Promise<void>;
  assignManager: (departmentId: string, memberId: string | null) => Promise<void>;
  assignMemberToDepartment: (memberId: string, department: string) => Promise<void>;
  removeMemberFromDepartment: (memberId: string) => Promise<void>;
  getMembersByDepartment: (department: string) => TMember[];
  departmentNames: string[];
  reload: () => void;
}

export function useDepartments(agencyId: string): UseDepartmentsResult {
  const { data: teamData, reload } = useTeam();
  const [departmentsState, setDepartmentsState] = useState<DepartmentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const managerNameFor = useCallback(
    (managerId: string | null): string | null => {
      if (!managerId || !teamData) return null;
      const member = teamData.members.find((m) => m.id === managerId);
      return member ? member.display_name : null;
    },
    [teamData],
  );

  const loadDepartments = useCallback(async () => {
    if (!teamData) return;
    setLoading(true);
    setError(null);
    try {
      // Fetch official departments from the database, scoped to this agency.
      const { data, error: dbError } = await supabase
        .from("agency_departments")
        .select("id, name, description, manager_id")
        .eq("agency_id", agencyId);
      if (dbError) throw dbError;
      const dbDepartments: { id: string; name: string; description: string | null; manager_id: string | null }[] =
        data ?? [];

      // Fetch members for this agency.
      const members = teamData.members.filter((m) => m.agency_id === agencyId);

      // Build department map: official departments first, then member-derived.
      const deptMap = new Map<
        string,
        { members: TMember[]; managerId: string | null; description: string | null; id: string }
      >();

      dbDepartments.forEach((d) => {
        deptMap.set(d.name, {
          members: [],
          managerId: d.manager_id,
          description: d.description,
          id: d.id,
        });
      });

      // Add members to their departments (from agency_members.department).
      members.forEach((m) => {
        const dept = m.department?.trim() || "Unassigned";
        const existing = deptMap.get(dept);
        if (existing) {
          existing.members.push(m);
        } else {
          // Department not yet in agency_departments; create entry from member assignment.
          deptMap.set(dept, { members: [m], managerId: null, description: null, id: "" });
        }
      });

      const departments: DepartmentRecord[] = Array.from(deptMap.entries()).map(
        ([name, { members, managerId, description, id }]) => ({
          id,
          name,
          description,
          memberCount: members.length,
          members,
          managerId,
          managerName: managerNameFor(managerId),
        }),
      );

      setDepartmentsState(departments);
    } catch (e: unknown) {
      setError(getErrorMessage(e, "Failed to load departments"));
    } finally {
      setLoading(false);
    }
  }, [agencyId, teamData, managerNameFor]);

  // Initial load.
  useEffect(() => {
    void loadDepartments();
  }, [loadDepartments]);

  const departments = useMemo(() => departmentsState, [departmentsState]);

  const departmentNames = useCallback(() => {
    return departments.map((d) => d.name);
  }, [departments]);

  const getMembersByDepartment = useCallback((department: string) => {
    const found = departments.find((d) => d.name === department);
    return found?.members ?? [];
  }, [departments]);

  // Returns the agency_members row for a member id, validating it belongs to this agency.
  const findOwnMember = useCallback(
    (memberId: string): TMember | undefined => {
      return teamData?.members.find((m) => m.id === memberId && m.agency_id === agencyId);
    },
    [agencyId, teamData],
  );

  const createDepartment = useCallback(
    async (name: string, description?: string) => {
      setLoading(true);
      setError(null);
      try {
        const trimmed = name.trim();
        if (!trimmed) throw new Error("Department name is required");

        // Validate against the database so duplicates (including any legacy rows)
        // are caught server-side as well as client-side.
        const { data: existing, error: existingError } = await supabase
          .from("agency_departments")
          .select("id")
          .eq("agency_id", agencyId)
          .eq("name", trimmed);
        if (existingError) throw existingError;
        if (existing && existing.length > 0) {
          throw new Error(`Department "${trimmed}" already exists`);
        }

        const { error } = await supabase
          .from("agency_departments")
          .insert({ agency_id: agencyId, name: trimmed, description: description ?? null, manager_id: null });
        if (error) throw error;
        toast.success(`Department "${trimmed}" created.`);
        await loadDepartments();
        return true;
      } catch (e: unknown) {
        setError(getErrorMessage(e, "Failed to create department"));
        return false;
      } finally {
        setLoading(false);
      }
    },
    [agencyId, loadDepartments],
  );

  const editDepartment = useCallback(
    async (
      id: string,
      updates: { name?: string; description?: string; manager_id?: string | null },
    ) => {
      setLoading(true);
      setError(null);
      try {
        const department = departments.find((d) => d.id === id);
        if (!department) throw new Error("Department not found");

        const payload: { name?: string; description?: string | null; manager_id?: string | null } = {};
        if (updates.name !== undefined) {
          const trimmed = updates.name.trim();
          if (!trimmed) throw new Error("Department name is required");
          if (trimmed !== department.name) {
            // Prevent duplicate names within the agency.
            const { data: existing, error: existingError } = await supabase
              .from("agency_departments")
              .select("id")
              .eq("agency_id", agencyId)
              .eq("name", trimmed);
            if (existingError) throw existingError;
            if (existing && existing.length > 0) {
              throw new Error(`Department "${trimmed}" already exists`);
            }
            payload.name = trimmed;
          }
        }
        if (updates.description !== undefined) {
          payload.description = updates.description === "" ? null : updates.description;
        }
        if (updates.manager_id !== undefined) {
          payload.manager_id = updates.manager_id;
        }

        if (Object.keys(payload).length === 0) {
          await loadDepartments();
          return true;
        }

        const { error, data } = await supabase
          .from("agency_departments")
          .update(payload)
          .eq("id", id)
          .eq("agency_id", agencyId)
          .select();
        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error("Department could not be updated - it may belong to another agency.");
        }

        // If the department was renamed, cascade the rename to member assignments so
        // no member loses their department allocation (avoid silent data loss).
        if (payload.name !== undefined && payload.name !== department.name) {
          const { error: cascadeError } = await supabase
            .from("agency_members")
            .update({ department: payload.name })
            .eq("department", department.name)
            .eq("agency_id", agencyId);
          if (cascadeError) throw cascadeError;
        }

        toast.success(`Department "${department.name}" updated.`);
        await loadDepartments();
        return true;
      } catch (e: unknown) {
        setError(getErrorMessage(e, "Failed to update department"));
        return false;
      } finally {
        setLoading(false);
      }
    },
    [agencyId, departments, loadDepartments],
  );

  const deleteDepartment = useCallback(async (name: string) => {
    setLoading(true);
    setError(null);
    try {
      const members = getMembersByDepartment(name);
      if (members.length > 0) {
        throw new Error(
          `Cannot delete department "${name}" — ${members.length} member(s) are still assigned. Reassign or remove them first.`,
        );
      }

      const { error, data } = await supabase
        .from("agency_departments")
        .delete()
        .eq("name", name)
        .eq("agency_id", agencyId)
        .select();
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(`Department "${name}" was not found or could not be deleted.`);
      }

      toast.success(`Department "${name}" removed.`);
      await loadDepartments();
    } catch (e: unknown) {
      setError(getErrorMessage(e, "Failed to delete department"));
    } finally {
      setLoading(false);
    }
  }, [agencyId, getMembersByDepartment, loadDepartments]);

  const assignManager = useCallback(
    async (departmentId: string, memberId: string | null) => {
      setLoading(true);
      setError(null);
      try {
        const department = departments.find((d) => d.id === departmentId);
        if (!department) throw new Error("Department not found");

        // Validate the manager belongs to the same agency.
        if (memberId !== null) {
          const member = findOwnMember(memberId);
          if (!member) {
            throw new Error("Manager must be a member of this agency.");
          }
        }

        const { error, data } = await supabase
          .from("agency_departments")
          .update({ manager_id: memberId })
          .eq("id", departmentId)
          .eq("agency_id", agencyId)
          .select();
        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error("Department could not be updated - it may belong to another agency.");
        }

        toast.success(
          memberId === null
            ? `Manager removed from "${department.name}".`
            : `Manager assigned to "${department.name}".`,
        );
        await loadDepartments();
      } catch (e: unknown) {
        setError(getErrorMessage(e, "Failed to assign manager"));
      } finally {
        setLoading(false);
      }
    },
    [agencyId, departments, findOwnMember, loadDepartments],
  );

  const assignMemberToDepartment = useCallback(
    async (memberId: string, department: string) => {
      setLoading(true);
      setError(null);
      try {
        const trimmed = department.trim();
        if (!trimmed) throw new Error("Department is required");

        // Validate the member belongs to this agency.
        const member = findOwnMember(memberId);
        if (!member) {
          throw new Error("Cannot assign a member from another agency.");
        }

        // Validate the department exists in this agency.
        const target = departments.find((d) => d.name === trimmed);
        if (!target) {
          throw new Error(`Department "${trimmed}" does not exist in this agency.`);
        }

        // No-op when the member is already in this department.
        if (member.department?.trim() === trimmed) {
          await loadDepartments();
          return;
        }

        const { data, error } = await supabase
          .from("agency_members")
          .update({ department: trimmed })
          .eq("id", memberId)
          .eq("agency_id", agencyId)
          .select("id");
        if (error) throw error;
        if (!data?.length) throw new Error("Member could not be assigned to this department.");

        toast.success(`${member.display_name} assigned to "${trimmed}".`);
        await loadDepartments();
      } catch (e: unknown) {
        setError(getErrorMessage(e, "Failed to assign member to department"));
      } finally {
        setLoading(false);
      }
    },
    [agencyId, departments, findOwnMember, loadDepartments],
  );

  const removeMemberFromDepartment = useCallback(async (memberId: string) => {
    setLoading(true);
    setError(null);
    try {
      // Validate the member belongs to this agency.
      const member = findOwnMember(memberId);
      if (!member) {
        throw new Error("Cannot modify a member from another agency.");
      }

      if (!member.department?.trim()) {
        await loadDepartments();
        return;
      }

      const { data, error } = await supabase
        .from("agency_members")
        .update({ department: "" })
        .eq("id", memberId)
        .eq("agency_id", agencyId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Member could not be removed from this department.");

      toast.success(`${member.display_name} removed from the department.`);
      await loadDepartments();
    } catch (e: unknown) {
      setError(getErrorMessage(e, "Failed to remove member from department"));
    } finally {
      setLoading(false);
    }
  }, [agencyId, findOwnMember, loadDepartments]);

  const refresh = useCallback(() => {
    void loadDepartments();
  }, [loadDepartments]);

  return {
    departments,
    loading,
    error,
    refresh,
    createDepartment,
    editDepartment,
    deleteDepartment,
    assignManager,
    assignMemberToDepartment,
    removeMemberFromDepartment,
    getMembersByDepartment,
    departmentNames: departmentNames(),
    reload,
  };
}
