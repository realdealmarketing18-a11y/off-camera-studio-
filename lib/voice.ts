// "Play Voice Preview": the phone's own speech engine (pitch + pace per voice
// preset). Where the browser has none, fall back to Claude's voice (tts capability).

import { VOICE_PRESETS } from "./pro";

type Tts = { speak(text: string, o?: { voice?: string; rate?: number; language?: string }): Promise<unknown>; stop(): Promise<void> };

function femaleVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  return (
    voices.find((v) => /samantha|karen|moira|tessa|serena|victoria|zira|aria|jenny|female|google uk english female|google us english/i.test(v.name)) ??
    voices[0]
  );
}

/** Speak a line in the preset's timbre. Resolves when done; rejects with a plain message. */
export async function previewVoice(voice: string, text: string): Promise<void> {
  const preset = VOICE_PRESETS[voice] ?? VOICE_PRESETS.Custom;
  if (typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.pitch = preset.pitch;
    u.rate = preset.rate;
    const v = femaleVoice();
    if (v) u.voice = v;
    await new Promise<void>((resolve, reject) => {
      u.onend = () => resolve();
      u.onerror = (e) => (e.error === "interrupted" || e.error === "canceled" ? resolve() : reject(new Error("Voice preview failed on this device.")));
      window.speechSynthesis.speak(u);
    });
    return;
  }
  const tts = (await window.claude?.use("tts").catch(() => null)) as Tts | null;
  if (!tts) throw new Error("Voice preview isn't available on this device.");
  await tts.speak(text, { voice: preset.tts, rate: Math.min(1.5, Math.max(0.7, preset.rate)), language: "en" }).catch((e: { code?: string }) => {
    if (e?.code === "stopped") return;
    throw new Error(e?.code === "not_granted" ? "Reading aloud is turned off for this app." : "Voice preview failed.");
  });
}

export function stopVoice() {
  try {
    window.speechSynthesis?.cancel();
  } catch {}
}
