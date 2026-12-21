import builtIn from "@/src/data/higgsfieldPresets.json";
import type { Model } from "./types";
import { forGender, traits } from "./pro";

export const PRESET_CATEGORIES = ["AI Model Photo", "15s Mini-Commercial", "Character Sheet", "UGC Talking Clip"] as const;
export const PRESET_ASPECTS = ["9:16", "3:4", "16:9"] as const;
export type PresetCategory = (typeof PRESET_CATEGORIES)[number];
export type PresetAspect = (typeof PRESET_ASPECTS)[number];

export interface HiggsfieldPreset {
  id: string;
  title: string;
  category: PresetCategory;
  recommendedModel: string;
  steps: string[];
  promptTemplate: string;
  aspectRatio: PresetAspect;
  lastVerifiedDate: string;
}

export const BUILT_IN_PRESETS = builtIn as HiggsfieldPreset[];

/** Words that never go into a prompt, even from an imported file. */
const BANNED = [
  /\bteen/i,
  /\bunder ?age/i,
  /\bminor\b/i,
  /\bstep-?(sis|sister|bro|brother|mom|mother|dad|daughter|son|family)/i,
  /\bschool ?girl/i,
  /\blittle sister\b/i,
  /\bnude\b/i,
  /\bnaked\b/i,
  /\bexplicit sex/i,
  /\bloli/i,
];
// "no teen or youthful features" inside a negative prompt is a safety rule, not a request.
const NEGATED = /\bno (nudity|teen|youthful)[^.\n]*/gi;

export function bannedTerm(text: string): string | null {
  const scrubbed = text.replace(NEGATED, "").replace(/Negative( Prompt)?:[^\n]*/gi, "").replace(/Avoid:[^\n]*/gi, "");
  for (const re of BANNED) {
    const hit = scrubbed.match(re);
    if (hit) return hit[0];
  }
  return null;
}

/** Fill {{tokens}} with the active model's traits. Age wording follows her age (23–45), e.g. "early 30s adult woman". */
export function fillPreset(p: HiggsfieldPreset, m: Model): string {
  const t = traits(m);
  const map: Record<string, string> = {
    name: t.name,
    age: t.age,
    hair: `${t.hairColor} ${t.hairStyle.toLowerCase()}`,
    eyes: t.eyes,
    skin: t.skin,
    build: t.body,
    outfit: t.outfit,
    niche: t.niche.name || t.niche.setting,
    voice: `${t.voiceName}, ${t.timbre}`,
  };
  let out = p.promptTemplate.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, key: string) => map[key] ?? all);
  if (!out.includes(t.age)) out = `Subject: ${t.name}, a fictional ${t.age}.\n${out}`;
  return forGender(out, t.male);
}

export function fillSteps(p: HiggsfieldPreset, m: Model): string[] {
  return p.steps.map((s) => forGender(s.replace(/\{\{\s*name\s*\}\}/g, m.name), m.gender === "Male"));
}

/** Check pasted JSON. Returns the clean list, or a plain-English error. */
export function parsePresets(text: string): { presets: HiggsfieldPreset[] } | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "That isn't valid JSON. Paste the whole list, starting with [ and ending with ]." };
  }
  const list = Array.isArray(data) ? data : (data as { presets?: unknown })?.presets;
  if (!Array.isArray(list) || list.length === 0) return { error: "Expected a list of presets: [ {...}, {...} ]." };
  const out: HiggsfieldPreset[] = [];
  const ids = new Set<string>();
  for (const [i, raw] of list.entries()) {
    const r = raw as Record<string, unknown>;
    const label = `Preset ${i + 1}${typeof r?.title === "string" ? ` ("${r.title}")` : ""}`;
    for (const k of ["id", "title", "recommendedModel", "promptTemplate"])
      if (typeof r?.[k] !== "string" || !(r[k] as string).trim()) return { error: `${label} is missing "${k}".` };
    if (!PRESET_CATEGORIES.includes(r.category as PresetCategory))
      return { error: `${label}: category must be one of ${PRESET_CATEGORIES.join(", ")}.` };
    if (!PRESET_ASPECTS.includes(r.aspectRatio as PresetAspect))
      return { error: `${label}: aspectRatio must be 9:16, 3:4 or 16:9.` };
    if (!Array.isArray(r.steps) || !r.steps.every((s) => typeof s === "string"))
      return { error: `${label}: "steps" must be a list of text lines.` };
    if (ids.has(r.id as string)) return { error: `${label}: id "${r.id}" is used twice.` };
    const all = [r.title, r.promptTemplate, ...(r.steps as string[])].join("\n");
    const bad = bannedTerm(all);
    if (bad) return { error: `${label} contains "${bad}". AI Model Agency only makes late-20s adult, non-explicit content.` };
    ids.add(r.id as string);
    out.push({
      id: r.id as string,
      title: r.title as string,
      category: r.category as PresetCategory,
      recommendedModel: r.recommendedModel as string,
      steps: r.steps as string[],
      promptTemplate: r.promptTemplate as string,
      aspectRatio: r.aspectRatio as PresetAspect,
      lastVerifiedDate: typeof r.lastVerifiedDate === "string" ? r.lastVerifiedDate : "",
    });
  }
  return { presets: out };
}
