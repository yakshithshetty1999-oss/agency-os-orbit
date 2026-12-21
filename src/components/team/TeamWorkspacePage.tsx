import { useNavigate, useSearch } from "@tanstack/react-router";
import { Panel } from "@/components/app/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AllLogsPage } from "./AllLogsPage";
import { DepartmentsPage } from "./DepartmentsPage";
import { TeamCollaborationPage } from "./TeamCollaborationPage";
import { TeamInvitationsPanel } from "./TeamInvitationsPanel";
import { TeamLeavePage } from "./TeamLeavePage";
import { TeamMembersPage } from "./TeamMembersPage";
import { TeamRolesPanel } from "./TeamRolesPanel";
import { TeamWorkspaceDashboard } from "./TeamWorkspaceDashboard";
import { NewHeader, TeamGate } from "./TeamGate";
import { TeamProvider, useTeam } from "./useTeam";

const WORKSPACE_TABS = [
  "overview",
  "members",
  "roles",
  "invitations",
  "departments",
  "collaboration",
  "leave",
  "activity",
] as const;

type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

const TAB_LABELS: Record<WorkspaceTab, string> = {
  overview: "Overview",
  members: "Members",
  roles: "Roles & Permissions",
  invitations: "Invitations",
  departments: "Departments",
  collaboration: "Collaboration",
  leave: "Leave & Availability",
  activity: "Activity Logs",
};

function isWorkspaceTab(value: string): value is WorkspaceTab {
  return (WORKSPACE_TABS as readonly string[]).includes(value);
}

export function TeamWorkspacePage() {
  const team = useTeam();
  const search = useSearch({ from: "/team-workspace" });
  const navigate = useNavigate({ from: "/team-workspace" });
  const selectedTab: WorkspaceTab =
    search.tab && isWorkspaceTab(search.tab) ? search.tab : "overview";

  const selectTab = (value: string) => {
    if (!isWorkspaceTab(value)) return;
    void navigate({
      to: ".",
      search: (previous) => ({ ...previous, tab: value }),
    });
  };

  const renderTab = () => {
    switch (selectedTab) {
      case "overview":
        return <TeamWorkspaceDashboard />;
      case "members":
        return (
          <TeamMembersPage
            search={{
              ...(search.department !== undefined && { department: search.department }),
              ...(search.member !== undefined && { member: search.member }),
            }}
            showManagementPanels={false}
          />
        );
      case "roles":
        return <TeamRolesPanel team={team} />;
      case "invitations":
        return <TeamInvitationsPanel team={team} />;
      case "departments":
        return <DepartmentsPage />;
      case "collaboration":
        return <TeamCollaborationPage />;
      case "leave":
        return <TeamLeavePage />;
      case "activity":
        return <AllLogsPage />;
      default:
        return <TeamWorkspaceDashboard />;
    }
  };

  return (
    <TeamGate team={team} title="Team Workspace">
      <TeamProvider team={team}>
        <NewHeader
          title="Team Workspace"
          description="Manage your agency team, collaboration and availability."
        />
        <Panel className="h-full">
          <Tabs value={selectedTab} onValueChange={selectTab} className="w-full">
            <TabsList
              aria-label="Team Workspace sections"
              className="w-full justify-start overflow-x-auto"
            >
              {WORKSPACE_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {TAB_LABELS[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={selectedTab}>{renderTab()}</TabsContent>
          </Tabs>
        </Panel>
      </TeamProvider>
    </TeamGate>
  );
}
