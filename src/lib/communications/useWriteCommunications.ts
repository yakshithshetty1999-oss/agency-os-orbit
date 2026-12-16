// React hooks for writing communications — wraps write.ts with state.

import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  insertClientMessage,
  insertTeamMessage,
  canInsertClientMessage,
  canInsertTeamMessage,
} from "./write";
import type { InsertClientMessageResult, InsertTeamMessageResult } from "./write";
import type {
  ClientMessageChannel,
  TeamMessageKind,
  ClientMessageInsert,
  TeamMessageInsert,
} from "./model";

export interface UseInsertClientMessageState {
  inserting: boolean;
  error: string | null;
  rlsBlocked: boolean;
  lastResult: InsertClientMessageResult | null;
}

export function useInsertClientMessage(agencyId: string | undefined, userId: string | undefined) {
  const [state, setState] = useState<UseInsertClientMessageState>({
    inserting: false,
    error: null,
    rlsBlocked: false,
    lastResult: null,
  });

  const insert = useCallback(
    async (
      payload: Omit<ClientMessageInsert, "agency_id" | "created_by">,
    ): Promise<InsertClientMessageResult> => {
      if (!agencyId || !userId) {
        const result: InsertClientMessageResult = {
          success: false,
          data: null,
          error: new Error("agencyId and userId are required"),
          rlsBlocked: false,
        };
        setState({
          inserting: false,
          error: result.error?.message ?? "Unknown error",
          rlsBlocked: false,
          lastResult: result,
        });
        return result;
      }

      setState((s) => ({ ...s, inserting: true, error: null }));

      const fullPayload: ClientMessageInsert = {
        ...payload,
        agency_id: agencyId,
        created_by: userId,
      };

      const result = await insertClientMessage(fullPayload);

      setState({
        inserting: false,
        error: result.error?.message ?? null,
        rlsBlocked: result.rlsBlocked,
        lastResult: result,
      });

      return result;
    },
    [agencyId, userId],
  );

  const checkPermission = useCallback(async (): Promise<boolean> => {
    if (!agencyId || !userId) return false;
    return canInsertClientMessage(agencyId, userId);
  }, [agencyId, userId]);

  const reset = useCallback(() => {
    setState({ inserting: false, error: null, rlsBlocked: false, lastResult: null });
  }, []);

  return { ...state, insert, checkPermission, reset };
}

export interface UseInsertTeamMessageState {
  inserting: boolean;
  error: string | null;
  rlsBlocked: boolean;
  lastResult: InsertTeamMessageResult | null;
}

export function useInsertTeamMessage(agencyId: string | undefined, userId: string | undefined) {
  const [state, setState] = useState<UseInsertTeamMessageState>({
    inserting: false,
    error: null,
    rlsBlocked: false,
    lastResult: null,
  });

  const insert = useCallback(
    async (
      payload: Omit<TeamMessageInsert, "agency_id" | "author_id">,
    ): Promise<InsertTeamMessageResult> => {
      if (!agencyId || !userId) {
        const result: InsertTeamMessageResult = {
          success: false,
          data: null,
          error: new Error("agencyId and userId are required"),
          rlsBlocked: false,
        };
        setState({
          inserting: false,
          error: result.error?.message ?? "Unknown error",
          rlsBlocked: false,
          lastResult: result,
        });
        return result;
      }

      setState((s) => ({ ...s, inserting: true, error: null }));

      const fullPayload: TeamMessageInsert = {
        ...payload,
        agency_id: agencyId,
        author_id: userId,
      };

      const result = await insertTeamMessage(fullPayload);

      setState({
        inserting: false,
        error: result.error?.message ?? null,
        rlsBlocked: result.rlsBlocked,
        lastResult: result,
      });

      return result;
    },
    [agencyId, userId],
  );

  const checkPermission = useCallback(async (): Promise<boolean> => {
    if (!agencyId || !userId) return false;
    return canInsertTeamMessage(agencyId, userId);
  }, [agencyId, userId]);

  const reset = useCallback(() => {
    setState({ inserting: false, error: null, rlsBlocked: false, lastResult: null });
  }, []);

  return { ...state, insert, checkPermission, reset };
}

// Channel and kind constants for UI
export const CLIENT_MESSAGE_CHANNELS: ClientMessageChannel[] = [
  "Email",
  "WhatsApp",
  "Portal",
  "Meeting note",
  "Phone",
  "SMS",
];

export const TEAM_MESSAGE_KINDS: TeamMessageKind[] = ["message", "announcement", "task", "project"];

export const CLIENT_MESSAGE_STATUSES = [
  "Awaiting reply",
  "Replied",
  "Follow-up",
  "Closed",
] as const;

export function getChannelLabel(channel: ClientMessageChannel): string {
  switch (channel) {
    case "Email":
      return "Email (Gmail)";
    case "WhatsApp":
      return "WhatsApp Business";
    case "Portal":
      return "Agency OS client record";
    case "Meeting note":
      return "Meeting note";
    case "Phone":
      return "Phone call";
    case "SMS":
      return "SMS";
    default:
      return channel;
  }
}

export function getChannelDeliveryStatus(channel: ClientMessageChannel): {
  connected: boolean;
  label: string;
  description: string;
} {
  switch (channel) {
    case "Portal":
      return {
        connected: false,
        label: "Internal log only",
        description: "Recorded in Agency OS only; not connected to the separate Brand OS portal.",
      };
    case "Email":
      return {
        connected: false,
        label: "Not connected",
        description: "Gmail integration required — message will be logged only",
      };
    case "WhatsApp":
      return {
        connected: false,
        label: "Not connected",
        description: "WhatsApp Business integration required — message will be logged only",
      };
    case "Meeting note":
      return {
        connected: true,
        label: "Internal",
        description: "Logged as internal meeting record",
      };
    case "Phone":
      return { connected: true, label: "Internal", description: "Logged as internal call record" };
    case "SMS":
      return {
        connected: false,
        label: "Not connected",
        description: "SMS integration not available — message will be logged only",
      };
    default:
      return { connected: false, label: "Unknown", description: "Delivery status unknown" };
  }
}

export function getKindLabel(kind: TeamMessageKind): string {
  switch (kind) {
    case "announcement":
      return "Announcement";
    case "message":
      return "Team message";
    case "task":
      return "Task update";
    case "project":
      return "Project update";
    default:
      return kind;
  }
}
