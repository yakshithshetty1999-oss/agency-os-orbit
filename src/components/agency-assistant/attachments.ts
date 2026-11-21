import { supabase } from "@/integrations/supabase/client";

export type PreparedFile = { id: string; name: string; mime: string; size: number; kind: "image" | "pdf" | "text"; data: string; preview?: string };
const MAX = 8 * 1024 * 1024;
const toB64 = async (f: File) => { const b = new Uint8Array(await f.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const ACCEPT = ".pdf,.docx,.png,.jpg,.jpeg,.webp,.gif,.csv,.xlsx,.xls,.txt,.md,.json";

export async function prepareFile(f: File): Promise<PreparedFile> {
  if (!f.size) throw new Error(`${f.name} is empty.`);
  if (f.size > MAX) throw new Error(`${f.name} is larger than 8 MB.`);
  const id = Math.random().toString(36).slice(2);
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  const base = { id, name: f.name, size: f.size };
  if (f.type.startsWith("image/")) {
    if (f.size > 5 * 1024 * 1024) throw new Error(`${f.name}: images must be under 5 MB.`);
    const url = `data:${f.type};base64,${await toB64(f)}`;
    return { ...base, mime: f.type, kind: "image", data: url, preview: url };
  }
  if (ext === "pdf") return { ...base, mime: "application/pdf", kind: "pdf", data: await toB64(f) };
  let text = "";
  if (ext === "docx") { const mammoth = await import("mammoth"); text = (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value; }
  else if (ext === "xlsx" || ext === "xls") { const XLSX = await import("xlsx"); const wb = XLSX.read(await f.arrayBuffer()); text = wb.SheetNames.map((n) => `# Sheet: ${n}\n${XLSX.utils.sheet_to_csv(wb.Sheets[n]!)}`).join("\n\n"); }
  else if (["csv", "txt", "md", "json"].includes(ext)) text = await f.text();
  else throw new Error(`${f.name}: unsupported file type.`);
  if (!text.trim()) throw new Error(`No readable text found in ${f.name}.`);
  return { ...base, mime: f.type || "text/plain", kind: "text", data: text.slice(0, 40000) };
}

export async function uploadOriginal(userId: string, threadId: string, f: File) {
  const path = `${userId}/${threadId}/${Date.now()}-${f.name.replace(/[^\w.-]+/g, "_")}`;
  const { error } = await supabase.storage.from("assistant-uploads").upload(path, f, { contentType: f.type || "application/octet-stream" });
  if (error) throw error;
  return path;
}
export async function openUpload(path: string) {
  const { data, error } = await supabase.storage.from("assistant-uploads").createSignedUrl(path, 300);
  if (error) throw error;
  window.open(data.signedUrl, "_blank", "noopener");
}

export function encodeWav(chunks: readonly Float32Array[], sampleRate: number): Blob {
  const length = chunks.reduce((s, c) => s + c.length, 0);
  const bytes = new ArrayBuffer(44 + length * 2); const v = new DataView(bytes);
  const tag = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  tag(0, "RIFF"); v.setUint32(4, 36 + length * 2, true); tag(8, "WAVE"); tag(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, length * 2, true);
  let o = 44; for (const c of chunks) for (const x of c) { const s = Math.max(-1, Math.min(1, x)); v.setInt16(o, s * (s < 0 ? 32768 : 32767), true); o += 2; }
  return new Blob([bytes], { type: "audio/wav" });
}
export async function recordWav(): Promise<{ stop: () => Promise<Blob>; cancel: () => void; level: () => number }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioContext(); await ctx.resume();
  const src = ctx.createMediaStreamSource(stream); const node = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  node.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  const an = ctx.createAnalyser(); an.fftSize = 256; src.connect(an); const buf = new Uint8Array(an.frequencyBinCount);
  src.connect(node); node.connect(ctx.destination);
  const end = async () => { stream.getTracks().forEach((t) => t.stop()); node.disconnect(); src.disconnect(); node.onaudioprocess = null; await ctx.close(); };
  return {
    async stop() { const rate = ctx.sampleRate; await end(); const blob = encodeWav(chunks, rate); if (blob.size < 8000) throw new Error("Recording was too short — please try again."); return blob; },
    cancel() { void end(); },
    level() { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 64); },
  };
}
export const blobToB64 = async (b: Blob) => toB64(new File([b], "x"));
