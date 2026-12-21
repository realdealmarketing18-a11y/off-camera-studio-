// Mini dramas: a story arc as a 3-episode vertical video series.
// Each episode is one 30-second clip with four timed shots, spoken lines and a cliffhanger
// into the next. Episode 1 is the free teaser; 2 and 3 are paid.
// Same hard lines as every story: fictional adults, AI-disclosed, suggestive, never explicit.

import { SAFE_NEG, lookOf, traits } from "./pro";
import { dramaSource } from "./storyEngine";
import type { DramaEpisode, MiniDrama, Model, StoryArc } from "./types";

export const DRAMA_EPISODES = 3;
export const DRAMA_SECONDS = 30;

/** Spoken lines: no emoji, a capital letter to start. */
function spoken(line: string) {
  const clean = line.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
  const fixed = clean
    .replace(/\bi\b/g, "I")
    .replace(/\bi'(m|ll|d|ve)\b/g, "I'$1")
    .replace(/([.!?]\s+)([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
  if (!fixed) return fixed;
  const ended = /[.!?…]$/.test(fixed) ? fixed : `${fixed}.`;
  return ended[0].toUpperCase() + ended.slice(1);
}

function first(m: Model) {
  return m.name.split(" ")[0];
}

interface Shot {
  at: string;
  /** which of the 7 drama moments this shot carries */
  moment: string;
  kind: string;
  action: string;
  line?: string;
  /** hold on the face after the line, so the answer lands */
  hold?: boolean;
}

/**
 * The 7 moments every drama that holds attention has, spread over 3 episodes:
 * 1 the fight (conflict in the first line) · 2 the turn (the decision said out loud) ·
 * 3 the proof (what's at stake) · 4 the confidant · 5 the plan in motion ·
 * 6 the offer, said between two characters · 7 the payoff (the doubter notices; the opening moment comes back).
 */
function shotsFor(n: number, s: ReturnType<typeof dramaSource>, lead: string, partner: string | undefined, male: boolean): Shot[] {
  const pos = male ? "his" : "her";
  const f = (i: number) => s.frames[Math.min(i, s.frames.length - 1)];
  const lines = s.flirts.length ? s.flirts : ["You came.", "Don't look at me like that.", "Stay a little longer."];
  const confidant = partner ? `${partner}, ${lead}'s best friend` : "the person filming";
  if (n === 1)
    return [
      { at: "0–6s", moment: "1 · The fight", kind: "Cold open mid-scene, handheld medium shot, no establishing shot", action: `${s.setup} ${f(0)}.`, line: s.problem, hold: true },
      { at: "6–14s", moment: "3 · The stakes", kind: "Slow push-in", action: `${f(1)}. No words: we read it all on ${lead}'s face.` },
      { at: "14–22s", moment: "2 · The turn", kind: "Close-up, shallow focus", action: `${lead} makes up ${pos} mind and looks straight at ${confidant}.`, line: s.decision ? `Fine. ${s.decision}.` : lines[0], hold: true },
      { at: "22–30s", moment: "Cliffhanger", kind: "Medium-wide, the camera stops moving", action: `It starts: ${f(2)}. Cut on the moment just before the reveal.` },
    ];
  if (n === 2)
    return [
      { at: "0–7s", moment: "Pick-up", kind: "Opens exactly where Episode 1 ended, medium-wide", action: `The reveal: ${f(2)}.` },
      { at: "7–15s", moment: "4 · The confidant", kind: "Two-shot or over-the-shoulder", action: partner ? `${lead} and ${confidant}, heads close, low voices.` : `${lead} leans in close to the person filming, voice low, like telling a secret.`, line: lines[0], hold: true },
      { at: "15–23s", moment: "5 · The plan in motion", kind: "Tracking shot", action: `${f(3)}.`, line: lines[1 % lines.length], hold: true },
      { at: "23–30s", moment: "Cliffhanger", kind: "Hold on the reaction", action: `${f(4)}. ${lead} reads it, a slow smile, and the screen cuts to black.` },
    ];
  return [
    { at: "0–7s", moment: "Pick-up", kind: "Opens exactly where Episode 2 ended, close-up", action: `${f(4)}. ${lead} looks up. A beat of silence.` },
    { at: "7–16s", moment: "6 · The offer, in character", kind: "Across-the-room two-shot", action: `${lead} says it straight to the other person in the story, not to the camera.`, line: lines[2 % lines.length], hold: true },
    { at: "16–24s", moment: "7 · The payoff", kind: "Slow push-in on the other person, then back to the lead", action: `The person who doubted ${lead} finally notices. The opening moment comes back, reversed: ${f(0).toLowerCase()}, but this time ${lead} is the one smiling.` },
    { at: "24–30s", moment: "Close", kind: "Gentle pull-back, end on a clean steady frame", action: `${s.cliffhanger} ${lead} gives the lens one last look.` },
  ];
}

const EP_TITLES = ["The Fight", "The Plan", "The Payoff"];

/** The Seedance prompt for one episode. */
type ArcBits = Pick<StoryArc, "title" | "premiseId" | "hook" | "parts" | "place" | "outfit">;

export function episodePrompt(arc: ArcBits, cast: Model[], n: number, seconds = DRAMA_SECONDS): string {
  const lead = cast[0];
  const t = traits(lead);
  const s = dramaSource(arc, cast);
  const name = first(lead);
  const shots = shotsFor(n, s, name, cast[1] ? first(cast[1]) : undefined, cast[0].gender === "Male");
  const refs = cast.map((m, i) => `<<<image_${i + 1}>>> → ${first(m)}'s character sheet (face, hair and build reference)`);
  // The lead wears the story's outfit when the Story Engine picked one; a partner wears her or his own look.
  const people = cast.map((m, i) => `${first(m)} — ${lookOf(m)}; wearing ${i === 0 && s.outfit ? s.outfit : traits(m).outfit}.`);
  // Realistic: the light is the story location's own real light, not the model's usual niche light.
  const light =
    t.style.id === "Realistic Editorial"
      ? `real light from ${s.place} only, as it really looks there (sun, sky, lamps or city glow); natural falloff and real shadows on the face and body; no studio flash, no ring light, no beauty light`
      : t.style.light;
  const duo = cast.length > 1;
  const he = t.male ? "his" : "her";
  const scale = seconds === DRAMA_SECONDS ? (x: string) => x : (x: string) => x.replace(/(\d+)/g, (d) => String(Math.round((Number(d) * seconds) / DRAMA_SECONDS)));
  const text = [
    `Seedance 2.6 · Omni Reference · ${seconds}-second vertical episode · 9:16 · sound on`,
    `MINI DRAMA "${arc.title}" — Episode ${n} of ${DRAMA_EPISODES}: ${EP_TITLES[n - 1]}`,
    "",
    "REFERENCES (attach in this order):",
    ...refs,
    "",
    "CAST (fictional adults, AI-generated):",
    ...people,
    duo ? "They are adult best friends / travel partners. Friendship framing only between them." : "",
    "",
    `SETTING: ${s.place}.`,
    `LOOK: ${t.photoStyle}. ${t.style.camera}; ${t.style.lens}. Lighting: ${light}. Skin: ${t.style.finish}.`,
    "",
    "SHOTS (cuts between shots are fine; one continuous story):",
    ...shots.map(
      (shot) =>
        `${scale(shot.at)} [${shot.moment}] — ${shot.kind}: ${shot.action}${shot.line ? ` ${name} says: "${spoken(shot.line)}"` : ""}${shot.hold ? " Then hold one second of silence on the face before the next shot." : ""}`,
    ),
    "",
    `AUDIO: ${name}'s voice is ${t.timbre}, natural and close to the mic. Real ambient sound of the place. A soft, tense score underneath, no lyrics. Lip-sync the spoken lines.`,
    "",
    "RULES:",
    `- Same face, hair and build as the character sheet in every shot; wardrobe exactly as in CAST, unchanged between shots. ${name} is clearly an adult.`,
    "- Short lines, delivered slowly; let each answer land before the next shot.",
    "- Background people stay soft, far away and generic; they never speak or look into the lens.",
    `- No on-screen text, captions or titles. Tasteful and suggestive, never explicit; ${he} outfit stays on.`,
    "",
    `Negative: ${t.style.avoid}, extra fingers, warped faces, face changing between shots, ${SAFE_NEG}.`,
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");
  // The beats are already worded for the lead (dramaSource); a duo partner keeps her or his own words.
  return text;
}

/** Every spoken line of an episode, for burned-in captions at the edit (the video itself has no text). */
export function episodeSubtitles(arc: ArcBits, cast: Model[], n: number): string[] {
  const s = dramaSource(arc, cast);
  const name = first(cast[0]);
  return shotsFor(n, s, name, cast[1] ? first(cast[1]) : undefined, cast[0].gender === "Male")
    .filter((shot) => shot.line)
    .map((shot) => `${shot.at} · ${name}: ${spoken(shot.line as string)}`);
}

function caption(arc: Pick<StoryArc, "title" | "hook">, n: number, s: ReturnType<typeof dramaSource>) {
  const tag = "(AI-generated · fictional adult persona)";
  if (n === 1) return `Ep 1/3 · ${arc.title} — ${arc.hook} Episode 2 is waiting. ${tag}`;
  if (n === 2) return `Ep 2/3 · ${arc.title} — ${s.teaser} One more episode. ${tag}`;
  return `Ep 3/3 · ${arc.title} — ${s.cliffhanger} ${tag}`;
}

/** Write the 3 episodes for a story. */
export function buildDrama(arc: StoryArc, cast: Model[], resolution: MiniDrama["resolution"] = "1080p", sheets: MiniDrama["sheets"] = {}): MiniDrama {
  const s = dramaSource(arc, cast);
  const episodes: DramaEpisode[] = Array.from({ length: DRAMA_EPISODES }, (_, i) => {
    const n = i + 1;
    return {
      n,
      title: `Episode ${n} · ${EP_TITLES[i]}`,
      access: n === 1 ? "Free teaser" : "PPV",
      price: n === 1 ? undefined : arc.draftPrice,
      caption: caption(arc, n, s),
      prompt: episodePrompt(arc, cast, n),
      subtitles: episodeSubtitles(arc, cast, n),
    };
  });
  return { episodes, duration: DRAMA_SECONDS, resolution, sheets, createdAt: new Date().toISOString() };
}
