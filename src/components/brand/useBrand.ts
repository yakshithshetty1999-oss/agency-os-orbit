import { scopeWorkspace } from "@/lib/brand/model";
import { useBrandStore } from "@/lib/brand/store";
export function useBrand() {
  const state = useBrandStore();
  const workspace = state.workspaces.find((w) => w.id === state.activeId) ?? state.workspaces[0];
  if (!workspace) throw new Error("No brand workspace available");
  return { ...state, workspace: scopeWorkspace(workspace, state.role) };
}
