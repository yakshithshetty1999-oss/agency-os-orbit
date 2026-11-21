const BASE = "https://ai.gateway.lovable.dev";
type R<T> = { ok: true; value: T } | { ok: false; status: number; error: string };
const msg = (s: number) => (s === 402 ? "AI credits have run out. Add credits in Settings → Plans & credits." : s === 429 ? "Voice service is busy — try again shortly." : s === 400 ? "The recording couldn't be understood. Please record again." : "Voice service had a problem. Please try again.");

export async function transcribeWav(b64: string, language?: string): Promise<R<string>> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { ok: false, status: 500, error: "Voice is not configured." };
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append("model", "openai/gpt-transcribe");
  form.append("file", new File([bytes], "recording.wav", { type: "audio/wav" }));
  form.append("response_format", "json");
  form.append("stream", "true");
  if (language) form.append("languages", language);
  const res = await fetch(`${BASE}/v1/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
  if (!res.ok || !res.body) { console.error("transcribe", res.status, await res.text().catch(() => "")); return { ok: false, status: res.status, error: msg(res.status) }; }
  const reader = res.body.getReader(); const dec = new TextDecoder();
  let buf = "", text = "", done = "";
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n"); buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.startsWith("data:")) continue;
      const d = l.slice(5).trim(); if (!d || d === "[DONE]") continue;
      try { const e = JSON.parse(d) as { type?: string; delta?: string; text?: string }; if (e.type === "transcript.text.delta" && e.delta) text += e.delta; if (e.type === "transcript.text.done" && e.text) done = e.text; } catch { /* ignore */ }
    }
  }
  const out = (done || text).trim();
  return out ? { ok: true, value: out } : { ok: false, status: 400, error: "No speech was detected. Please record again." };
}

export async function synthesize(text: string, voice = "Kore"): Promise<R<string>> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { ok: false, status: 500, error: "Voice is not configured." };
  const res = await fetch(`${BASE}/v1/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "google/gemini-3.1-flash-tts-preview", contents: [{ role: "user", parts: [{ text }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } }, stream_format: "audio" }),
  });
  if (!res.ok) { console.error("speech", res.status, await res.text().catch(() => "")); return { ok: false, status: res.status, error: msg(res.status) }; }
  const buf = new Uint8Array(await res.arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { ok: true, value: btoa(bin) };
}
