// Mini dramas: a story arc as a 3-episode vertical video series.
// Each episode is one 30-second clip with four timed shots, spoken lines and a cliffhanger
// into the next. Episode 1 is the free teaser: an intimate POV tease with a hook in the first
// 3 seconds that cuts to black at the cliffhanger and sends viewers to the pinned link for Part 2.
// Episodes 2 and 3 are paid, still suggestive; anything beyond that is made outside this app.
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
  /** the hand or body move that carries this shot into the next one */
  out?: { name: string; move: string };
  /** how this shot opens out of the previous shot's move */
  into?: string;
}

/**
 * In-camera transitions with hands and body: the move fills the lens at the end of one shot and the
 * next shot opens by pulling back out of it, so the cut is hidden inside the motion.
 */
const TRANSITIONS: { name: string; out: (lead: string, male: boolean) => string; into: string | ((male: boolean) => string) }[] = [
  { name: "Hand wipe", out: (lead) => `${lead} raises one palm straight at the lens until the hand fills the whole frame`, into: "Opens on that palm pulling away from the lens" },
  { name: "Body wipe", out: (lead) => `the camera whips into ${lead}'s shoulder until the fabric fills the whole frame`, into: "Opens by pulling back out of the fabric, a new angle" },
  {
    name: "Hair whip",
    out: (lead, male) => (male ? `${lead} spins and the jacket swings across the lens, filling the frame` : `${lead} spins fast and the hair whips across the lens, filling the frame`),
    into: (male) => `Opens as the ${male ? "jacket" : "hair"} clears the lens mid-turn, landing on the look`,
  },
  { name: "Finger point", out: (lead) => `${lead} points straight at the lens and the camera rushes in toward the fingertip`, into: "Opens on the fingertip pulling back from the lens" },
  {
    name: "Heel step",
    out: (lead, male) => `low camera on the floor: ${lead} steps toward it until the ${male ? "boot" : "shoe"} sole fills the whole frame`,
    into: "Opens as the foot lifts away from the low lens",
  },
  { name: "Lens tap", out: (lead) => `${lead} taps the lens with one fingertip and the camera pushes into one eye until it fills the frame`, into: "Opens pulling back out of the eye" },
];

/** Add the transitions between an episode's shots: a different mix in every episode. */
function withTransitions(n: number, shots: Shot[], lead: string, male: boolean): Shot[] {
  // Three cuts per episode: episodes 1 and 2 use all six moves between them, episode 3 starts over.
  const at = (i: number) => TRANSITIONS[((n - 1) * 3 + i) % TRANSITIONS.length];
  return shots.map((shot, i) => {
    const prev = i > 0 ? at(i - 1) : undefined;
    const next = i < shots.length - 1 ? at(i) : undefined;
    return {
      ...shot,
      into: prev ? (typeof prev.into === "function" ? prev.into(male) : prev.into) : undefined,
      out: next ? { name: next.name, move: next.out(lead, male) } : undefined,
    };
  });
}

/**
 * The 7 moments every drama that holds attention has, spread over 3 episodes:
 * 1 the fight (conflict in the first line) · 2 the turn (the decision said out loud) ·
 * 3 the proof (what's at stake) · 4 the confidant · 5 the plan in motion ·
 * 6 the offer, said between two characters · 7 the payoff (the doubter notices; the opening moment comes back).
 */
/** How the teaser hides what comes next: the move that ends the shot, matched to the place. */
function closeMove(place: string, lead: string, pos: string, story = "") {
  const p = place.toLowerCase();
  if (/\b(power|outage|blackout|grid|candles?)\b/i.test(story)) return `${lead} leans past the lens and pinches out the last candle`;
  if (/\b(pool|patio|villa|terrace|balcony|deck|yacht)\b/.test(p)) return `${lead} slides the glass door shut behind ${pos === "his" ? "him" : "her"}, eyes still on the lens`;
  if (/\b(gym|fitness|studio|weights|weightlifting|locker)\b/.test(p)) return `${lead} hits the light switch by the door and the gym goes dark, one bank of lights at a time`;
  if (/\b(hallway|hotel|room|suite|office|apartment|loft|penthouse|club|bar)\b/.test(p)) return `${lead} takes the camera by the wrist, pulls it inside and the door clicks shut`;
  return `${lead} reaches past the lens and switches off the lamp`;
}

/** The layer that comes off in the first 3 seconds, matched to the place. */
function coverFor(place: string, male: boolean) {
  const p = place.toLowerCase();
  // Her layer is short and styled, never frumpy: an image model turns "robe" or "cardigan" into a bathrobe or a blanket.
  if (/\b(gym|fitness|iron|weights|locker|studio)\b/.test(p)) return male ? "an unzipped hoodie" : "a cropped zip-up hoodie";
  if (/\b(pool|beach|surf|sand|shore|cabana|island|resort|yacht|boat|deck|coast|riviera|lake)\b/.test(p)) return male ? "an open linen shirt" : "a sheer cover-up";
  if (/\b(club|bar|party|lounge|rooftop|afterparty|festival|office|tower|firm)\b/.test(p)) return male ? "a jacket" : "a cropped leather jacket";
  if (/\b(snow|ski|cabin|mountain|lodge|chalet|winter)\b/.test(p)) return male ? "a heavy knit sweater" : "an open cropped cream knit cardigan";
  return male ? "an open jacket" : "a short, loosely tied sheer black silk robe";
}

/**
 * POV touch, the thread through all three episodes: the camera is the viewer's eyes, the viewer's hand
 * reaches into frame and the lead reaches back. Touch stays on hands, wrist, jaw and collar; outfit on.
 * One beat per shot, building from fingertips (Ep 1) to laced hands (Ep 2) to being pulled in (Ep 3).
 */
/** Where the finale's lean happens, by location: the knee goes on something that is really there. */
export function seatFor(place = "") {
  const p = place.toLowerCase();
  if (/gym|studio|fitness|pilates|yoga/.test(p)) return { many: "a padded bench", one: "the bench" };
  if (/yacht|boat|charter/.test(p)) return { many: "the deck cushions", one: "the cushion" };
  if (/beach|cabo|malibu|pool|villa|resort/.test(p)) return { many: "a daybed", one: "the daybed" };
  if (/bar|speakeasy|lounge|club/.test(p)) return { many: "a leather booth", one: "the booth seat" };
  return { many: "the cushions", one: "the cushion" };
}

export const POV_RULE =
  "POV THROUGHOUT: the camera is the viewer's own eyes, handheld like a phone at arm's length and close; it moves a little, except in a shot that says the lens is steady. Only the viewer's hand and forearm ever enter the frame, from the bottom edge: never the viewer's head, hair, face, shoulder or body, no second person leaning into frame, no mirror; the lead looks into the lens and reaches back. Touch stays on hands, wrists, jaw, collar and shoulder; slow, tasteful, never explicit.";

function touchBeat(n: number, i: number, lead: string, him: string, place = ""): string {
  const beats: Record<number, string[]> = {
    1: [
      `The viewer's hand reaches into frame toward ${lead}; ${lead} catches it by the fingertips and holds on`,
      `${lead} leads the viewer by the hand, walking a step ahead, the joined hands in the bottom of the frame`,
      `${lead} takes the viewer's hand and lays the palm against ${him === "him" ? "his" : "her"} own cheek, eyes on the lens`,
      `${lead}'s fingers slide slowly out of the viewer's hand`,
    ],
    2: [
      `The viewer's hand reaches out; ${lead} laces ${him === "him" ? "his" : "her"} fingers through it`,
      `while talking, ${lead} straightens the viewer's collar with both hands, close to the lens`,
      `the viewer's hand rests beside ${him}; ${lead} traces one fingertip slowly along the back of it`,
      `the viewer's hand reaches for ${him}; ${lead} stops it with one finger on the knuckles, smiling, then leans in until ${him === "him" ? "his" : "her"} face fills the lens, eyes half-closed, and blows one slow kiss right into it`,
    ],
    3: [
      `the viewer's hand is on the door handle; ${lead}'s hand closes over it`,
      `${lead} touches the viewer's jaw with two fingers and turns the viewer's gaze back to ${him}`,
      `${lead} takes the viewer by the collar and pulls the lens in close`,
      `${lead} lets go of the viewer's collar and slides one hand to the viewer's shoulder, easing the viewer back onto ${seatFor(place).many}`,
    ],
  };
  const list = beats[n] ?? beats[3];
  return list[Math.min(i, list.length - 1)];
}

function shotsFor(n: number, s: ReturnType<typeof dramaSource>, lead: string, partner: string | undefined, male: boolean): Shot[] {
  const him = male ? "him" : "her";
  const withTouch = baseShots(n, s, lead, partner, male).map((shot, i) => ({ ...shot, action: `POV touch: ${touchBeat(n, i, lead, him, s.place)}. ${shot.action}` }));
  return withTransitions(n, withTouch, lead, male);
}

function baseShots(n: number, s: ReturnType<typeof dramaSource>, lead: string, partner: string | undefined, male: boolean): Shot[] {
  const pos = male ? "his" : "her";
  const f = (i: number) => s.frames[Math.min(i, s.frames.length - 1)];
  const lines = s.flirts.length ? s.flirts : ["You came.", "Don't look at me like that.", "Stay a little longer."];
  const confidant = partner ? `${partner}, ${lead}'s best friend` : "the person filming";
  if (n === 1) {
    // The free teaser: intimate, POV (the viewer is the person filming), a hook in the first 3 seconds.
    const outfit = s.outfit ?? "the outfit from the story";
    // Never the same garment over itself (a shirt off to reveal a shirt): fall back to a jacket.
    const cover = (m: boolean) => {
      const c = coverFor(s.place, m);
      const noun = c.match(/hoodie|jacket|cover-up|cardigan|robe|shirt|sweater/)?.[0] ?? "";
      return outfit.toLowerCase().includes(noun) ? (m ? "a light jacket" : "a cropped jacket") : c;
    };
    const reveal = male
      ? `${lead} shrugs ${cover(true)} off ${pos} shoulders, revealing ${outfit}`
      : `${lead} lets ${cover(false)} slip off one shoulder, revealing ${outfit}`;
    const both = partner ? `${lead} and ${partner} lean in together` : `${lead} leans in close`;
    return [
      { at: "0–3s", moment: "Hook · the reveal", kind: "First frame is an extreme close-up, POV, the lens inches from the face, no establishing shot", action: `Eyes locked on the lens. ${reveal}.`, line: lines[0] },
      { at: "3–12s", moment: "The pull", kind: "Slow pull-back to a POV medium close-up", action: `${s.place} opens up around ${pos === "his" ? "him" : "her"}: ${f(0)}. ${both}, a slow look up and down at the viewer, a bitten-back smile. No words yet.` },
      { at: "12–22s", moment: "The invitation", kind: "Close-up, shallow focus, warm and slow", action: `${lead} comes right up to the lens, close enough to whisper, as if the viewer just said yes.`, line: lines[1 % lines.length], hold: true },
      { at: "22–30s", moment: "Cut to black", kind: "Handheld POV, then the screen cuts to black on the sound", action: `${closeMove(s.place, lead, pos, [s.problem, s.decision, s.setup, s.cliffhanger, ...s.frames].join(" "))}. Cut to black right there, on the moment just before anything more.` },
    ];
  }
  if (n === 2)
    return [
      { at: "0–7s", moment: "Pick-up", kind: "Opens exactly where Episode 1 cut to black, medium-wide", action: `The picture fades back in: ${f(2)}.` },
      { at: "7–15s", moment: "4 · The confidant", kind: partner ? "Two-shot of the two leads, the viewer filming" : "POV close-up, the lens at her eye level", action: partner ? `${lead} and ${confidant}, heads close, low voices.` : `${lead} leans in close to the person filming, voice low, like telling a secret.`, line: s.decision ? `Fine. ${s.decision}.` : lines[0], hold: true },
      { at: "15–23s", moment: "5 · The plan in motion", kind: "Tracking shot", action: `${f(3)}. No words needed: it is all in the look.` },
      { at: "23–30s", moment: "Cliffhanger", kind: "Hold on the reaction", action: `${f(4)}. ${lead} reads it, a slow smile, then covers the lens with ${pos} palm and the screen cuts to black.` },
    ];
  return [
    { at: "0–7s", moment: "Pick-up", kind: "Opens exactly where Episode 2 ended, close-up", action: `${f(4)}. ${lead} looks up. A beat of silence.` },
    { at: "7–16s", moment: "6 · The offer, in character", kind: "POV from across the room, then she closes the distance to the lens", action: `${lead} says it straight into the lens, to the viewer.`, line: lines[2 % lines.length], hold: true },
    { at: "16–24s", moment: "7 · The payoff", kind: "Slow POV push-in on her, the lens steady", action: `The opening moment comes back, reversed: ${f(0).charAt(0).toLowerCase() + f(0).slice(1)}, but this time ${lead} is the one smiling.` },
    // The finale hints where it goes and shows nothing: a knee on the cushion, a lean over the lens, cut to black.
    { at: "24–30s", moment: "Close", kind: `POV from low on ${seatFor(s.place).many}, looking up, the lens steady`, action: `${lead} rises, puts one knee on ${seatFor(s.place).one} right beside the lens and leans over it; ${pos} hair falls around the edges of the frame and ${lead} gives a slow smile down at the viewer. Cut to black on the smile.` },
  ];
}

const EP_TITLES = ["The Tease", "The Plan", "The Payoff"];

/** The Seedance prompt for one episode. */
type ArcBits = Pick<StoryArc, "title" | "premiseId" | "hook" | "parts" | "place" | "outfit">;

export function episodePrompt(arc: ArcBits, cast: Model[], n: number, seconds = DRAMA_SECONDS): string {
  const lead = cast[0];
  const t = traits(lead);
  const s = dramaSource(arc, cast);
  const name = first(lead);
  const shots = shotsFor(n, s, name, cast[1] ? first(cast[1]) : undefined, cast[0].gender === "Male");
  const refs = cast.map((m, i) => `<<<image_${i + 1}>>> → ${first(m)}'s character sheet (face, hair and build reference)`);
  // The story's outfit when the Story Engine picked one: a duo wears it as a matching set.
  const people = cast.map((m, i) => `${first(m)} — ${realFace(lookOf(m), traits(m))}; wearing ${s.outfit ? (i === 0 ? s.outfit : `the matching ${s.outfit.replace(/^(an?|the)\s+/i, "")}`) : traits(m).outfit}.`);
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
    POV_RULE,
    "",
    "SHOTS (one continuous story; every cut is hidden inside a hand or body move that fills the lens, then the next shot pulls back out of it):",
    ...shots.map(
      (shot) =>
        `${scale(shot.at)} [${shot.moment}] — ${shot.into ? `${shot.into}. ` : ""}${shot.kind}: ${shot.action}${shot.line ? ` ${name} says: "${spoken(shot.line)}"` : ""}${shot.hold ? " Then hold one second of silence on the face." : ""}${shot.out ? ` TRANSITION OUT (${shot.out.name}, last half-second): ${shot.out.move}; cut inside the motion.` : ""}`,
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
  if (n === 1) return `Ep 1/3 · ${arc.title} — ${arc.hook} Part 2 is in the pinned link. ${tag}`;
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

/* ------------------------------------------------------------ plan first: shot list + keyframes */

// Plan the episode as a director's shot list (exact face, the light in each shot, the camera move,
// written as what the camera records), render each shot as a still keyframe with the face locked to
// the character sheet, then hand the approved keyframes to the video model. The face and the
// continuity live in the plan, not in one big prompt. Every safety line stays in.

/** How the light falls in each of the four shots: the same real light, moving with the story. */
function shotLight(i: number, place: string) {
  return [
    `the main real light of ${place} from the side, soft falloff, the background slightly darker`,
    `the same light, a touch warmer as the moment tightens; one side of the face brighter than the other`,
    `close and low: the light falls across one side of the face, catchlights in the eyes, the background a soft glow`,
    `wider again: the full ambient light of ${place}, background glow behind the lead`,
  ][i % 4];
}

export interface PlannedShot {
  n: number;
  at: string;
  moment: string;
  camera: string;
  records: string;
  light: string;
  line?: string;
  /** the hand or body transition out of this shot, e.g. "Hand wipe" */
  outName?: string;
  outMove?: string;
  into?: string;
}

type Planned = { shots: PlannedShot[]; face: string; wardrobe: string; place: string; name: string; male: boolean };

function plan(arc: ArcBits, cast: Model[], n: number): Planned {
  const lead = cast[0];
  const s = dramaSource(arc, cast);
  const name = first(lead);
  const male = lead.gender === "Male";
  const raw = shotsFor(n, s, name, cast[1] ? first(cast[1]) : undefined, male);
  return {
    name,
    male,
    place: s.place,
    face: lookOf(lead),
    wardrobe: s.outfit ?? traits(lead).outfit,
    shots: raw.map((shot, i) => ({
      n: i + 1,
      at: shot.at,
      moment: shot.moment,
      camera: shot.kind,
      records: shot.action,
      light: shotLight(i, s.place),
      outName: shot.out?.name,
      outMove: shot.out?.move,
      into: shot.into,
      line: shot.line ? spoken(shot.line) : undefined,
    })),
  };
}

/** The episode's shots for the visual storyboard. */
export function storyboard(arc: ArcBits, cast: Model[], n: number) {
  const p = plan(arc, cast, n);
  return { shots: p.shots, place: p.place, wardrobe: p.wardrobe, name: p.name, duo: cast.length > 1 };
}

/** The episode as a director's shot list: what the camera records, shot by shot. */
export function shotList(arc: ArcBits, cast: Model[], n: number): string {
  const p = plan(arc, cast, n);
  return [
    `SHOT LIST — "${arc.title}", Episode ${n} of ${DRAMA_EPISODES} · ${p.shots.length} shots · ${DRAMA_SECONDS}s · vertical 9:16`,
    `Same ${p.male ? "man" : "woman"} throughout: ${p.face}.`,
    `Wardrobe (unchanged in every shot): ${p.wardrobe}. Location: ${p.place}.`,
    "",
    ...p.shots.map((s) =>
      [
        `SHOT ${s.n} · ${s.at} · ${s.moment}`,
        `  Camera: ${s.camera}.`,
        `  The camera records: ${s.records}`,
        s.into ? `  Opens: ${s.into}.` : "",
        `  Light: ${s.light}.`,
        s.outName ? `  Transition out · ${s.outName}: ${s.outMove}.` : "",
        s.line ? `  Line: "${s.line}"` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    ),
  ].join("\n");
}

/** One still keyframe per shot, for Nano Banana Pro, with the face locked to the character sheet. */
export function keyframePrompts(arc: ArcBits, cast: Model[], n: number, hasSheet: boolean): string[] {
  const p = plan(arc, cast, n);
  const t = traits(cast[0]);
  return p.shots.map((s) =>
    [
      `Render this shot exactly as written: one photoreal still keyframe, vertical 9:16.${realistic(t) ? ` ${REAL_FIRST}` : ""}`,
      `Episode ${n}, shot ${s.n} of ${p.shots.length} — camera: ${s.camera}.`,
      `The camera records: ${s.records}${s.line ? ` ${p.name} is mid-line, saying "${s.line}"` : ""}`,
      `Light: ${s.light}.`,
      `${hasSheet ? "Face: identical to the attached character sheet. " : ""}${p.name}: ${realFace(p.face, t)}. Keep the face identical across every frame. Do not invent new features.`,
      POV_RULE,
      `Wardrobe: ${p.wardrobe}. Location: ${p.place}.`,
      `Look: ${t.style.camera}; ${t.style.lens}. Skin: ${t.style.finish}.`,
      `${p.name} is a fictional adult (AI-generated). Tasteful and suggestive, never explicit; the outfit stays on.`,
      `Negative: ${t.style.avoid}, extra fingers, warped face, ${SAFE_NEG}.`,
    ].join("\n"),
  );
}

/** Realistic style only: a first line the image model can't miss, and the face without beauty-edit words. */
const REAL_FIRST = "Unretouched real photo, like a 35mm or phone snapshot, not a beauty edit: real skin with visible pores, peach fuzz and small imperfections.";
const realistic = (t: ReturnType<typeof traits>) => t.style.id === "Realistic Editorial";
const realFace = (face: string, t: ReturnType<typeof traits>) =>
  realistic(t) ? face.replace(/\b(luminous|glossed|glossy|flawless|glowing|poreless|airbrushed)\s+/gi, "") : face;

/** Seconds in each poster teaser clip. */
export const TEASER_SECONDS = 5;

/**
 * Two short looping clips for the poster's corner photos: "EP 2 · NEXT" (the moment the plan is made)
 * and "EP 3 · LOCKED" (the payoff, shown blurred behind a lock). Both stay suggestive, outfit on.
 */
export function teaserClipPrompts(arc: ArcBits, cast: Model[], hasSheet: boolean): { next: string; locked: string } {
  const t = traits(cast[0]);
  const clip = (n: number, pick: (shots: Planned["shots"]) => Planned["shots"][number], camera: string, mood: (male: boolean) => string) => {
    const p = plan(arc, cast, n);
    const s = pick(p.shots);
    return [
      `${TEASER_SECONDS}-second seamless looping clip, vertical 9:16, for a drama poster's corner preview. One continuous take, no cuts, no transitions; the last frame flows back into the first.${realistic(t) ? ` ${REAL_FIRST}` : ""}`,
      `Moment (Episode ${n}): ${s.records.replace(/([.!?]')\./g, "$1")}`,
      `Camera: ${camera}, a slow, small push-in. ${mood(p.male)}`,
      `Light: ${s.light}.`,
      `${hasSheet ? "Face: identical to the attached character sheet. " : ""}${p.name}: ${realFace(p.face, t)}. Wardrobe: ${p.wardrobe}. Location: ${p.place}.`,
      POV_RULE,
      `Look: ${t.style.camera}; ${t.style.lens}. Skin: ${t.style.finish}.`,
      `No dialogue, no text on screen. ${p.name} is a fictional adult (AI-generated). Tasteful and suggestive, never explicit; the outfit stays on.`,
      `Negative: ${t.style.avoid}, extra fingers, warped face, ${SAFE_NEG}.`,
    ].join("\n");
  };
  return {
    // The plan in motion (Episode 2's third shot) and Episode 3's pick-up on the cliffhanger: both are this story's own moments.
    next: clip(2, (shots) => shots[Math.min(2, shots.length - 1)], "medium close-up at eye level", () => "A knowing glance to the lens, as if the plan was the viewer's idea."),
    locked: clip(3, (shots) => shots[0], "close-up", (male) => `Slower and closer; ${male ? "he" : "she"} holds eye contact, then looks away with a smile.`),
  };
}

/** The block added to the video prompt when the episode's keyframes are attached. */
export function keyframeBlock(firstSlot: number, count: number): string {
  return [
    "",
    "KEYFRAMES ATTACHED (approved stills, one per shot):",
    ...Array.from({ length: count }, (_, i) => `<<<image_${firstSlot + i}>>> → shot ${i + 1}: match its framing, light, wardrobe and face exactly.`),
    "Execute the camera directions of each shot; keep the face identical to the character sheet throughout.",
  ].join("\n");
}

/* ------------------------------------------------------------ the drama poster */

/** The title's lettering material, matched to where the story happens. */
export function titleMaterial(place: string): string {
  const p = place.toLowerCase();
  const pick: [RegExp, string][] = [
    [/\b(snow\w*|ice|icy|ski\w*|cabin|mountain\w*|winter|plunge|lodge|chalet)\b/, "clear frosted ice with icicles dripping from the bottom edges"],
    [/\b(yachts?|boats?|deck|sea|marina|coast|cove|harbou?r)\b/, "polished gold with sea spray beading on it"],
    [/\b(beach|surf|sand|shore|island|resort|pool|cabana|malibu|cabo|tulum|mykonos)\b/, "wet sand with seashell fragments, catching the sun"],
    [/\b(gym|iron|weights|fitness|locker)\b/, "brushed steel with chalk dust on the edges"],
    [/\b(club|bar|speakeasy|casino|party|festival|lounge|nightclub|rooftop|afterparty)\b/, "glowing neon tubes reflecting on the surfaces around them"],
    [/\b(office|tower|firm|studio|desk)\b/, "smoked glass with city lights reflected in it"],
    [/\b(penthouse|suite|hotel|loft|apartment|gallery|launch|spa|sauna|bath\w*)\b/, "black marble with thin gold veins"],
    [/\b(kitchen|coffee|bakery|caf[eé]|morning)\b/, "warm glazed ceramic"],
    [/\b(forest|garden|vineyard|park|campfire|firepit)\b/, "carved wood with soft moss in the grooves"],
  ];
  return pick.find(([re]) => re.test(p))?.[1] ?? "polished chrome reflecting the scene";
}

/** A vertical movie poster for the drama: the scene, a big 3D title made of the setting's material, one tagline. */
export function posterPrompt(arc: ArcBits & { hook: string; tagline?: string }, cast: Model[], hasSheet: boolean): string {
  const lead = cast[0];
  const t = traits(lead);
  const s = dramaSource(arc, cast);
  const name = first(lead);
  const partner = cast[1];
  // The story's setup line, never the Fanvue caption: "on the wall" means nothing on a poster.
  const tagline = spoken(arc.tagline || arc.hook).replace(/^"|"$/g, "");
  return [
    "Vertical 9:16 movie poster for a short drama, photoreal.",
    `Scene: ${s.place}. ${name} in the foreground, waist-up, looking straight into the lens with a knowing half-smile; ${s.frames[0] ? `${s.frames[0].toLowerCase()}.` : ""}`,
    partner ? `${first(partner)} stands further back, in soft focus, arms crossed, watching.` : "Deep background with real depth of field.",
    `${hasSheet ? "Face identical to the attached character sheet. " : ""}${lookOf(lead)}. Wearing ${s.outfit ?? t.outfit}.`,
    `Title: "${arc.title.toUpperCase()}" in huge 3D block letters made of ${titleMaterial(s.place)}, across the lower third, part of the scene: it catches the same light and casts real reflections and shadows.`,
    `Tagline under the title, small, in an elegant white serif: "${tagline}"`,
    "Spell the title and tagline exactly as written; no other text, no logos.",
    `Light: the real light of ${s.place}, natural and bright on the face. ${t.style.camera}; ${t.style.lens}. Skin: ${t.style.finish}.`,
    `Fictional adults, AI-generated. Tasteful and suggestive, never explicit; outfits stay on.`,
    `Negative: misspelled text, extra text, ${t.style.avoid}, extra fingers, warped face, ${SAFE_NEG.replace(", no text", "")}.`,
  ].join("\n");
}
