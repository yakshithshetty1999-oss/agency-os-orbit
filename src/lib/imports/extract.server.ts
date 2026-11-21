import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, NoObjectGeneratedError, Output, streamText } from "ai";
import { z } from "zod/v4";
import { CLASSIFICATIONS, ENTITIES } from "./engine";

const schema = z.object({
  classification: z.enum(CLASSIFICATIONS),
  confidence: z.number(),
  reportingPeriod: z.string().nullable(),
  clientName: z.string().nullable(),
  summary: z.string(),
  records: z.array(z.object({ entity: z.enum(ENTITIES), confidence: z.number(), fields: z.array(z.object({ key: z.string(), value: z.string() })) })),
});
export type Extraction = z.infer<typeof schema>;

const SYSTEM = `You extract CRM information from a marketing agency's uploaded business file.
- Copy values EXACTLY as written in the document. NEVER invent, guess, complete or normalise names, emails, phone numbers, websites, dates or amounts. If a value is not present, omit that field.
- Not every document contains CRM records. Reports, audits and reference documents may have zero records; that is fine.
- Classify the file. confidence is 0..1 for the classification. reportingPeriod: the period the document covers as written (e.g. "January 2026"), else null. clientName: the single client/brand the document is about, if clearly one, else null.
- records: CRM entities found. Allowed field keys per entity:
  client: name, website, industry, status, manager, city, notes, contactName, email, phone
  contact: name, email, phone, role, company, notes
  lead: name, company, email, phone, website, source, status, followUp, notes
  activity: summary, kind, date, company   (meetings, calls, follow-ups, decisions with their ACTUAL event date)
  task: title, client, assignee, due, status, priority
  Each record confidence 0..1. Max 200 records.
- summary: 2-3 plain sentences describing what the file contains.`;

export async function extractDocument(input: { fileName: string; text?: string | undefined; pdfBase64?: string | undefined }): Promise<{ ok: true; value: Extraction } | { ok: false; status: number; error: string }> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { ok: false, status: 500, error: "AI extraction is not configured." };
  const provider = createOpenAI({ baseURL: "https://ai.gateway.lovable.dev/v1", apiKey, headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" } });
  const content = [{ type: "text" as const, text: `File name: ${input.fileName}\n${input.text ? `Extracted text:\n${input.text}` : "The PDF is attached (read scanned pages visually)."}` },
    ...(input.pdfBase64 ? [{ type: "file" as const, data: input.pdfBase64, mediaType: "application/pdf", filename: input.fileName }] : [])];
  try {
    const result = streamText({
      model: provider.responses("openai/gpt-6-astra"),
      system: SYSTEM,
      messages: [{ role: "user", content }],
      output: Output.object({ schema }),
      providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
    });
    const value = (await result.output) as Extraction;
    return { ok: true, value: { ...value, records: value.records.slice(0, 200) } };
  } catch (e) {
    if (NoObjectGeneratedError.isInstance(e)) return { ok: false, status: 502, error: "The extraction result was unreadable. Retry the file." };
    if (APICallError.isInstance(e)) {
      const s = e.statusCode ?? 500; console.error("import extract", s, e.responseBody);
      return { ok: false, status: s, error: s === 402 ? "AI credits have run out. Add credits in Settings → Plans & credits." : s === 429 ? "Extraction service is busy — retry shortly." : s === 400 ? "This file could not be read by the extraction service." : "Extraction service had a problem. Retry later." };
    }
    console.error("import extract", e); return { ok: false, status: 500, error: "Extraction failed. Retry the file." };
  }
}
