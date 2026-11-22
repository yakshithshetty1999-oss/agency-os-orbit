import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { recordWav, blobToB64 } from "@/components/agency-assistant/attachments";
import { speakText, transcribeVoice } from "@/lib/agency-assistant/agency-assistant.functions";

const MAX_SECS = 120;

/** Brand OS voice: record → server transcription → text; and read replies aloud. */
export function useBrandVoice(onText: (t: string) => void) {
  const [stage, setStage] = useState<"idle" | "recording" | "processing">("idle");
  const [secs, setSecs] = useState(0);
  const rec = useRef<Awaited<ReturnType<typeof recordWav>> | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<string, string>());
  const [playing, setPlaying] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => { if (stage !== "recording") return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [stage]);
  useEffect(() => { if (stage === "recording" && secs >= MAX_SECS) void stop(); }, [secs, stage]);
  useEffect(() => () => { rec.current?.cancel(); audio.current?.pause(); }, []);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { toast.error("Voice input isn't supported in this browser."); return; }
    try { rec.current = await recordWav(); setSecs(0); setStage("recording"); }
    catch { toast.error("Microphone permission was denied. Allow microphone access and try again."); }
  };
  const stop = async () => {
    const r = rec.current; if (!r) return; rec.current = null; setStage("processing");
    try {
      const res = await transcribeVoice({ data: { wavBase64: await blobToB64(await r.stop()) } });
      if (!res.ok) throw new Error(res.error);
      onText(res.value);
    } catch (e) { toast.error(`Voice failed: ${(e as Error).message}`); }
    finally { setStage("idle"); }
  };
  const cancel = () => { rec.current?.cancel(); rec.current = null; setStage("idle"); };

  const speak = async (id: string, text: string) => {
    if (playing === id) { audio.current?.pause(); setPlaying(null); return; }
    audio.current?.pause(); setLoadingId(id);
    try {
      let src = cache.current.get(id);
      if (!src) {
        const res = await speakText({ data: { text: text.replace(/[#*_`|>-]+/g, " ").replace(/\s+/g, " ").slice(0, 3800) } });
        if (!res.ok) throw new Error(res.error);
        src = `data:audio/wav;base64,${res.value}`; cache.current.set(id, src);
      }
      const a = new Audio(src); audio.current = a; a.onended = () => setPlaying(null);
      await a.play(); setPlaying(id);
    } catch (e) { toast.error(`Spoken answer failed: ${(e as Error).message}`); }
    finally { setLoadingId(null); }
  };
  return { stage, secs, start, stop, cancel, speak, playing, loadingId };
}
