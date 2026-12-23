// The tap-to-pick Generate screen: presets, the prompt builder and the guardrail check.
import data from "@/src/data/studioPresets.json";
import { bannedTerm } from "./presets";
import { bodyOf, describeModel } from "./modelLook";
import { agePhrase } from "./pro";
import type { Model } from "./types";

export interface PickItem {
  id: string;
  label: string;
  photo: string | null;
}
export interface Scene extends PickItem {
  setting: string;
  light: string;
  seat: string;
  lean: string;
  prop: string;
  suggestedOutfit: string;
}
export interface Outfit extends PickItem {
  text: string;
}
export interface Action extends PickItem {
  text: string;
  motion: string;
}
export type Medium = "photo" | "video";
interface Guardrail {
  id: string;
  applies: string;
  must?: string;
  mustNot?: string;
  message: string;
}

export const PRESET_MODELS = data.models;
export const STUDIO_SCENES = data.scenes as Scene[];
export const STUDIO_OUTFITS = data.outfits as Outfit[];
export const STUDIO_ACTIONS = data.actions as Action[];
export const QUALITY = data.quality as { id: string; label: string; kind: Medium; output: string; use: string; credits: number | null }[];
export const CAMERA_MOVES = data.cameraMoves;
export const FORMATS = data.formats as { id: string; label: string; kind: Medium; template: string; episode1Hook?: string }[];
export const GUARDRAILS = data.guardrails as Guardrail[];

/** Everything picked on the Generate screen. */
export interface Setup {
  modelId: string;
  medium: Medium;
  scene: string;
  outfit: string;
  /** her outfit in the user's own words; wins over the preset */
  ownOutfit?: string;
  action: string;
  format: string;
  quality: string;
  camera: string;
  episode1: boolean;
}

export const byId = <T extends { id: string }>(list: T[], id: string): T => list.find((x) => x.id === id) ?? list[0];

export function defaultSetup(modelId: string): Setup {
  const m = PRESET_MODELS.find((x) => x.id === modelId) ?? PRESET_MODELS[0];
  return {
    modelId,
    medium: "photo",
    scene: m.defaultScene,
    outfit: m.defaultOutfit,
    action: STUDIO_ACTIONS[0].id,
    format: "real-photo",
    quality: "quick-test",
    camera: CAMERA_MOVES[0].id,
    episode1: true,
  };
}

/** Switching between photo and video also switches to a format and quality that exist for it. */
export function withMedium(s: Setup, medium: Medium): Setup {
  return {
    ...s,
    medium,
    format: FORMATS.find((f) => f.kind === medium)!.id,
    quality: QUALITY.find((q) => q.kind === medium)!.id,
  };
}

export const outfitText = (s: Setup) => s.ownOutfit?.trim().replace(/[.\s]+$/, "") || byId(STUDIO_OUTFITS, s.outfit).text;
export const outfitLabel = (s: Setup) => s.ownOutfit?.trim() || byId(STUDIO_OUTFITS, s.outfit).label;

/** Every choice on screen has a photo. One without waits in the JSON until its photo is added. */
export const withPhoto = <T extends PickItem>(list: T[]): T[] => list.filter((x) => x.photo);

/** Every choice made for her, body and measurements included. */
function look(m: Model): string {
  return `${features(m)}; body: ${bodyOf(m)}`;
}

/** The same without her body, for the format that gives the body a line of its own. */
function features(m: Model): string {
  const d = describeModel(m);
  return [d.ethnicity, d.hair, d.eyes, d.skin, d.face, d.details].filter(Boolean).join("; ");
}

/** With a photo she is copied from it. Without one the words are all there is, so nothing may point at a picture. */
function identity(m: Model): string {
  const first = m.name.split(" ")[0] || "her";
  return m.portraitUrl || m.sheetUrl
    ? `use the attached picture${m.sheetUrl ? "s" : ""} of ${first} as the only reference for her face and hair. Preserve her exact face shape, eyes, nose, lips, jawline, freckles, hair and skin tone. Keep her natural facial asymmetry. Do not copy the clothes or place from it.`
    : "there is no reference picture. Create one new face and keep to every detail below; do not swap any of them.";
}

export function buildStudioPrompt(s: Setup, m: Model): string {
  const scene = byId(STUDIO_SCENES, s.scene);
  const action = byId(STUDIO_ACTIONS, s.action);
  const format = byId(FORMATS, s.format);
  const map: Record<string, string> = {
    name: m.name,
    age: agePhrase(m.age),
    look: look(m),
    features: features(m),
    identity: identity(m),
    body: bodyOf(m),
    setting: scene.setting,
    light: scene.light,
    seat: scene.seat,
    lean: scene.lean,
    prop: scene.prop,
    outfit: outfitText(s),
    action: action.text,
    motion: action.motion,
    camera: byId(CAMERA_MOVES, s.camera).text,
    hook: s.episode1 ? (format.episode1Hook ?? "") : "",
  };
  let out = format.template;
  // Twice: an action's own text can hold a scene token such as {{seat}}.
  for (let i = 0; i < 2; i++) out = out.replace(/\{\{(\w+)\}\}/g, (all, key: string) => map[key] ?? all);
  return out;
}

/** What's wrong with a prompt, in plain English. An empty list means it is ready to copy. */
export function lintPrompt(text: string, s: Setup, m: Model): string[] {
  // "no teen features" inside a negative line is a safety rule, not a request.
  const asked = text.replace(/^(Negative( Prompt)?|Avoid):[^\n]*/gim, "");
  const lower = text.toLowerCase();
  const out: string[] = [];
  for (const g of GUARDRAILS) {
    if (g.applies === "duo") continue; // this screen makes one-model prompts
    if (g.applies === "photo" && s.medium !== "photo") continue;
    if (g.applies.startsWith("video") && s.medium !== "video") continue;
    if (g.applies === "video-ep1" && !s.episode1) continue;
    const must = g.id === "adult-age" ? agePhrase(m.age) : g.must;
    if (must && !lower.includes(must.toLowerCase())) {
      out.push(g.id === "adult-age" ? `Say "${must}".` : g.message);
    } else if (g.mustNot) {
      const hit = asked.match(new RegExp(g.mustNot, "i"));
      if (hit) out.push(`${g.message} Found "${hit[0]}".`);
    }
  }
  const banned = bannedTerm(text);
  if (banned && !out.some((line) => line.toLowerCase().includes(`"${banned.toLowerCase()}`))) out.push(`Remove "${banned}".`);
  return out;
}

/** Video prompts stay locked until these three are ticked off in Pipeline. */
export function missingLocks(m: Model): string[] {
  const p = m.pipeline;
  return [
    !p?.sheet && "3-panel character sheet",
    !p?.voiceLock && "Voice lock",
    !p?.storyboard && "Storyboard",
  ].filter((x): x is string => Boolean(x));
}

const pickOne = <T extends { id: string }>(list: T[]) => list[Math.floor(Math.random() * list.length)].id;

/** A random scene and action, with the outfit that suits the scene. */
export function surprise(s: Setup): Setup {
  const scene = pickOne(withPhoto(STUDIO_SCENES).filter((x) => x.id !== s.scene));
  return {
    ...s,
    scene,
    ownOutfit: undefined,
    outfit: byId(STUDIO_SCENES, scene).suggestedOutfit,
    action: pickOne(withPhoto(STUDIO_ACTIONS).filter((x) => x.id !== s.action)),
    camera: pickOne(CAMERA_MOVES),
  };
}

const RECENT_KEY = "off-camera-generate-recent";
export function loadRecent(): Setup[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x) => typeof x?.modelId === "string") : [];
  } catch {
    return [];
  }
}
export function addRecent(s: Setup): Setup[] {
  const key = JSON.stringify(s);
  const next = [s, ...loadRecent().filter((x) => JSON.stringify(x) !== key)].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
