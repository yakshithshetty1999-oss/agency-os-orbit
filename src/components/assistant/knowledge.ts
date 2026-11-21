import type { KnowledgeDoc } from "@/lib/assistant/engine";
import { aid } from "@/lib/assistant/store";
const TEXT = /\.(txt|md|csv|json)$/i;
export async function readKnowledgeFile(f: File, category: string): Promise<KnowledgeDoc> {
  const ready = TEXT.test(f.name) && f.size < 2_000_000;
  return { id: aid("doc"), name: f.name, category, size: f.size, text: ready ? (await f.text()).slice(0, 200_000) : "", status: ready ? "Ready" : "Processing not connected", uploadedAt: new Date().toISOString() };
}
