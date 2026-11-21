import { create } from "zustand";
import { persist } from "zustand/middleware";
export const VOICES = [{ id: "Kore", label: "Kore — calm, professional (female)" }, { id: "Aoede", label: "Aoede — warm (female)" }, { id: "Leda", label: "Leda — bright (female)" }, { id: "Charon", label: "Charon — steady (male)" }, { id: "Puck", label: "Puck — upbeat (male)" }, { id: "Fenrir", label: "Fenrir — deep (male)" }] as const;
export const LANGUAGES = [{ id: "en", label: "English" }, { id: "hi", label: "Hindi" }, { id: "ta", label: "Tamil" }, { id: "te", label: "Telugu" }, { id: "kn", label: "Kannada" }, { id: "mr", label: "Marathi" }, { id: "bn", label: "Bengali" }, { id: "gu", label: "Gujarati" }] as const;
export type VoiceSettings = { enabled: boolean; autoSpeak: boolean; voice: (typeof VOICES)[number]["id"]; language: string; speed: number };
export const useVoiceSettings = create<VoiceSettings & { set: (p: Partial<VoiceSettings>) => void }>()(persist((set) => ({ enabled: true, autoSpeak: false, voice: "Kore", language: "en", speed: 1, set: (p) => set(p) }), { name: "agency-os-voice-settings" }));
