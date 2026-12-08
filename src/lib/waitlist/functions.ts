import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  accessRequestEvents,
  accessRequests,
  identityCache,
  platformAdmins,
} from "./client";
import {
  PLATFORM_ADMIN_NOT_CONFIGURED_MESSAGE,
  isPlatformAdmin,
} from "./authorization";
import { findAuthUserByEmail, normaliseIdentityEmail, type ListUsersPage } from "./identity";
import { normaliseEmail, validateAccessRequest } from "./model";
import {
  createWaitlistService,
  type ReviewOutcome,
  type WaitlistConsole,
  type WaitlistDeps,
} from "./service";
import type {
  AccessRequestAgencyOption,
  AccessRequestEventRow,
  AccessRequestRow,
  AccessRequestWorkspace,
} from "./types";

/** Every server function answers with the same envelope, so the client never has to
 * guess whether it received a value or an error. */
export type ServerResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** Errors raised by public.submit_access_request carry a machine prefix. */
function waitlistErrorMessage(message: string): string {
  if (message.includes("does not exist")) {
    return "Account Setup is not available yet. Please contact us and we will add you manually.";
  }
  for (const prefix of ["invalid_input:", "rate_limited:"]) {
    if (message.startsWith(prefix)) return message.slice(prefix.length).trim();
  }
  return "We couldn't submit your request. Please try again in a moment.";
}

function requestOrigin(): string {
  const request = getRequest();
  const origin = request?.headers?.get("origin");
  if (origin) return origin;
  const host = request?.headers?.get("host");
  if (host) return `https://${host}`;
  return "http://localhost:3000";
}

/** Public waitlist application. Creates a pending application only: no auth user, no
 * profile, no agency, no brand workspace, no membership and no password.
 *
 * The acknowledgement is deliberately generic. It never tells the applicant whether
 * the address is already on the waitlist, whether the address already has an account
 * or whether anybody else applied with it. */
export const submitAccessRequest = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      fullName: z.string().min(1).max(200),
      email: z.string().min(3).max(254),
      companyName: z.string().max(200).default(""),
      intendedUse: z.string().min(1).max(120),
      operationalChallenge: z.string().max(120).default(""),
      otherChallenge: z.string().max(600).default(""),
    }),
  )
  .handler(async ({ data }): Promise<ServerResult<{ status: "pending"; received: true }>> => {
    const outcome = validateAccessRequest(data);
    if (!outcome.ok) {
      return {
        ok: false,
        error: Object.values(outcome.errors).filter(Boolean)[0] ?? "Check the form and try again.",
      };
    }
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const url = process.env["SUPABASE_URL"];
      const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
      if (!url || !key) {
        return { ok: false, error: "Account Setup is not configured yet. Please contact us." };
      }
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const rpc = client as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
      };
      const { error } = await rpc.rpc("submit_access_request", {
        _full_name: outcome.value.fullName,
        _email: outcome.value.email,
        _company_name: outcome.value.companyName,
        _intended_use: outcome.value.intendedUse,
        _operational_challenge: outcome.value.operationalChallenge ?? "",
        _other_challenge: outcome.value.otherChallenge ?? "",
      });
      if (error) return { ok: false, error: waitlistErrorMessage(error.message) };
      return { ok: true, value: { status: "pending" as const, received: true } };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "We couldn't submit your request. Please try again in a moment.",
      };
    }
  });

/** Builds the waitlist service on top of the Supabase admin client. Every write runs
 * only after the session user has been verified as an OR-E platform administrator. */
async function createService() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const listUsers: ListUsersPage = async ({ page, perPage }) => {
    const result = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    return { data: result.data ? { users: result.data.users } : null, error: result.error };
  };

  const deps: WaitlistDeps = {
    platformAdminLookup: async (userId) => {
      const { data, error } = await platformAdmins(supabaseAdmin)
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw new Error(PLATFORM_ADMIN_NOT_CONFIGURED_MESSAGE);
      return isPlatformAdmin(data as { user_id: string } | null, userId);
    },
    listRequests: async () => {
      const { data, error } = await accessRequests(supabaseAdmin)
        .select("*")
        .order("submitted_at", { ascending: false })
        .limit(200);
      if (error) throw new Error("We couldn't load the access requests.");
      return (data ?? []) as AccessRequestRow[];
    },
    listEvents: async (requestIds) => {
      if (!requestIds.length) return [];
      const { data, error } = await accessRequestEvents(supabaseAdmin)
        .select("*")
        .in("request_id", requestIds)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) return [];
      return (data ?? []) as AccessRequestEventRow[];
    },
    getRequest: async (id) => {
      const { data, error } = await accessRequests(supabaseAdmin).select("*").eq("id", id).maybeSingle();
      if (error) throw new Error("We couldn't load the access request.");
      return (data ?? null) as AccessRequestRow | null;
    },
    listAgencies: async () => {
      const { data: agencies } = await supabaseAdmin.from("agencies").select("id,name").order("name");
      const { data: roles } = await supabaseAdmin
        .from("agency_roles")
        .select("id,agency_id,name")
        .order("name");
      return ((agencies ?? []) as { id: string; name: string }[]).map((agency) => ({
        id: agency.id,
        name: agency.name,
        roles: ((roles ?? []) as { id: string; agency_id: string; name: string }[])
          .filter((role) => role.agency_id === agency.id)
          .map((role) => ({ id: role.id, name: role.name })),
      })) as AccessRequestAgencyOption[];
    },
    listBrandWorkspaces: async () => {
      const { data } = await supabaseAdmin
        .from("brand_workspaces")
        .select("id,name,is_demo")
        .eq("is_demo", false);
      return ((data ?? []) as { id: string; name: string }[]).map((workspace) => ({
        id: workspace.id,
        name: workspace.name,
      })) as AccessRequestWorkspace[];
    },
    findCachedIdentity: async (email) => {
      const { data, error } = await identityCache(supabaseAdmin)
        .select("user_id")
        .eq("normalized_email", normaliseIdentityEmail(email))
        .maybeSingle();
      if (error) return null;
      const row = data as { user_id: string } | null;
      return row?.user_id ? { id: row.user_id } : null;
    },
    verifyIdentityEmail: async (userId, email) => {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (error || !data?.user) return false;
      return (
        normaliseIdentityEmail(data.user.email ?? "") === normaliseIdentityEmail(email)
      );
    },
    invalidateCachedIdentity: async (email) => {
      await identityCache(supabaseAdmin)
        .delete()
        .eq("normalized_email", normaliseIdentityEmail(email));
    },
    cacheIdentity: async (email, userId) => {
      await identityCache(supabaseAdmin).upsert(
        {
          normalized_email: normaliseIdentityEmail(email),
          user_id: userId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "normalized_email" },
      );
    },
    findIdentity: async (email) => findAuthUserByEmail(email, listUsers),
    inviteIdentity: async (email) => {
      const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${requestOrigin()}/reset-password`,
      });
      if (error || !data?.user) {
        throw new Error(
          `The invitation email could not be sent: ${error?.message ?? "unknown error"}. Configure email delivery in Supabase, then approve again.`,
        );
      }
      return { id: data.user.id };
    },
    upsertProfile: async (userId, displayName) => {
      const { error } = await supabaseAdmin
        .from("profiles")
        .upsert({ id: userId, display_name: displayName }, { onConflict: "id" });
      if (error) throw new Error("The applicant profile could not be created.");
    },
    upsertAgencyMembership: async (membership) => {
      const { error } = await supabaseAdmin
        .from("agency_members")
        .upsert(
          {
            agency_id: membership.agencyId,
            user_id: membership.userId,
            role_id: membership.roleId,
            display_name: membership.displayName,
            email: membership.email,
            department: "General",
          },
          { onConflict: "agency_id,user_id" },
        );
      if (error) throw new Error("The agency membership could not be granted.");
    },
    upsertBrandMembership: async (membership) => {
      const { error } = await supabaseAdmin
        .from("brand_members")
        .upsert(
          {
            workspace_id: membership.workspaceId,
            user_id: membership.userId,
            role: membership.role,
            display_name: membership.displayName,
          },
          { onConflict: "workspace_id,user_id" },
        );
      if (error) throw new Error("The brand workspace membership could not be granted.");
    },
    updateRequest: async (id, patch) => {
      const { data, error } = await accessRequests(supabaseAdmin)
        .update(patch)
        .eq("id", id)
        .select("id");
      if (error) throw new Error("The access request could not be updated.");
      if (Array.isArray(data)) return data.length;
      return data ? 1 : 0;
    },
    markApproved: async (id, patch) => {
      // The status guard makes a second concurrent approval a no-op instead of a
      // second provisioning run.
      const { data, error } = await accessRequests(supabaseAdmin)
        .update(patch)
        .eq("id", id)
        .neq("status", "approved")
        .select("id");
      if (error) throw new Error("The access request could not be approved.");
      if (Array.isArray(data)) return data.length;
      return data ? 1 : 0;
    },
    insertEvent: async (event) => {
      const { error } = await accessRequestEvents(supabaseAdmin).insert({
        request_id: event.requestId,
        event_type: event.eventType,
        actor_id: event.actorId,
        previous_status: event.previousStatus,
        new_status: event.newStatus,
        admin_note: event.adminNote ?? "",
        approved_product: event.approvedProduct ?? null,
        approved_workspace_id: event.approvedWorkspaceId ?? null,
        approved_role_id: event.approvedRoleId ?? null,
        approved_brand_role: event.approvedBrandRole ?? null,
      });
      if (error) throw new Error("The audit trail could not be written.");
    },
  };

  return createWaitlistService(deps);
}

/** Platform administrator only: the queue of waitlist applications, the workspaces
 * that may be granted and the audit trail of every change. */
export const listAccessRequests = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({}))
  .handler(async ({ context }): Promise<ServerResult<WaitlistConsole>> => {
    try {
      const service = await createService();
      return { ok: true, value: await service.listConsole(context.userId) };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "We couldn't load the access requests.",
      };
    }
  });

/** Platform administrator only: approve, reject, keep pending or annotate one
 * application. Approval provisions the account and the approved membership; reject
 * and keep pending never provision anything. */
export const reviewAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      requestId: z.string().uuid(),
      action: z.enum(["approve", "reject", "keep_pending", "note"]),
      adminNote: z.string().max(2000).optional(),
      product: z.enum(["agency", "brand"]).optional(),
      workspaceId: z.string().min(1).max(64).optional(),
      roleId: z.string().uuid().optional(),
      brandRole: z.enum(["Brand Owner", "Brand Manager"]).optional(),
    }),
  )
  .handler(async ({ data, context }): Promise<ServerResult<ReviewOutcome>> => {
    try {
      const service = await createService();
      return {
        ok: true,
        value: await service.review(context.userId, {
          requestId: data.requestId,
          action: data.action,
          adminNote: data.adminNote,
          product: data.product,
          workspaceId: data.workspaceId,
          roleId: data.roleId,
          brandRole: data.brandRole,
        }),
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "That action could not be completed.",
      };
    }
  });

export { normaliseEmail };
