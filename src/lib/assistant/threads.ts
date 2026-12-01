import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export interface ThreadRow { id: string; title: string; updated_at: string; workspace_id: string }
export interface MessageRow { id: string; role: "user" | "assistant"; content: string; meta: Record<string, unknown>; created_at: string }

export async function listThreads(workspaceId: string) {
  const { data, error } = await supabase.from("assistant_threads").select("id,title,updated_at,workspace_id").eq("workspace_id", workspaceId).order("updated_at", { ascending: false }).limit(100);
  if (error) throw error;
  return data as ThreadRow[];
}
export async function createThread(workspaceId: string, title = "New conversation") {
  const { data, error } = await supabase.from("assistant_threads").insert({ workspace_id: workspaceId, title }).select("id").single();
  if (error) throw error;
  return data.id as string;
}
export async function getThread(id: string) {
  const { data, error } = await supabase.from("assistant_threads").select("id,title,updated_at,workspace_id").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as ThreadRow | null;
}
export async function listMessages(threadId: string) {
  const { data, error } = await supabase.from("assistant_messages").select("id,role,content,meta,created_at").eq("thread_id", threadId).order("created_at");
  if (error) throw error;
  return data as MessageRow[];
}
export async function addMessage(threadId: string, role: "user" | "assistant", content: string, meta: Record<string, unknown> = {}) {
  const { data, error } = await supabase.from("assistant_messages").insert({ thread_id: threadId, role, content, meta: meta as NonNullable<Json> }).select("id,role,content,meta,created_at").single();
  if (error) throw error;
  await supabase.from("assistant_threads").update({ updated_at: new Date().toISOString() }).eq("id", threadId);
  return data as MessageRow;
}
export async function updateMessageMeta(id: string, meta: Record<string, unknown>) {
  const { error } = await supabase.from("assistant_messages").update({ meta: meta as NonNullable<Json> }).eq("id", id);
  if (error) throw error;
}
export async function renameThread(id: string, title: string) {
  const { error } = await supabase.from("assistant_threads").update({ title }).eq("id", id);
  if (error) throw error;
}
export async function deleteThread(id: string) {
  const { error } = await supabase.from("assistant_threads").delete().eq("id", id);
  if (error) throw error;
}
export async function clearMessages(threadId: string) {
  const { error } = await supabase.from("assistant_messages").delete().eq("thread_id", threadId);
  if (error) throw error;
}
export async function deleteMessage(id: string) {
  const { error } = await supabase.from("assistant_messages").delete().eq("id", id);
  if (error) throw error;
}
