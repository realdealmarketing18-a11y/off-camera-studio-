// The prompt for one photo frame of a story's paid set. Shared by both Higgsfield paths:
// the hosted app (API key, lib/higgsfieldApi.ts) and the Claude page (connector, lib/higgsfieldConnector.ts).
// Suggestive at most, never explicit; every character is a fictional clearly adult persona.

import { adultAgeShort } from "./age";
import { resolveVal } from "./catalog";
import { genderNoun, lookLine } from "./modelLook";
import type { Model } from "./types";

export const NEGATIVES =
  "nudity, explicit content, teen or youthful features, school uniform, cartoon, low resolution, text, logos, watermarks, extra fingers, deformed limbs, plastic airbrushed skin";

export interface FramePromptOptions {
  /** True when each model's portrait goes along as a reference image, in cast order. */
  withRefs?: boolean;
  /** Hard limit some models put on prompt length. */
  maxLength?: number;
}

export function framePrompt(frame: string, cast: Model[], options: FramePromptOptions = {}): string {
  const beat = frame.replace(/^Frame \d+ · /, "").replace(/[.\s]+$/, "");
  const duo = cast.length > 1;
  const anime = cast[0]?.style === "Anime";
  const male = cast.length > 0 && cast.every((m) => m.gender === "Male");
  const anyMale = cast.some((m) => m.gender === "Male");
  const noun = (m: Model) => genderNoun(m);
  const person = male ? "man" : anyMale ? "person" : "woman";
  const pro = male ? "his" : anyMale ? "their" : "her";

  const people = cast.length
    ? cast.map((model, index) =>
        options.withRefs
          ? `The ${noun(model)} in reference image ${index + 1} is ${model.name}, ${lookLine(model)}.`
          : `${duo ? model.name : male ? "Him" : "Her"}: ${model.name}, ${lookLine(model)}.`,
      )
    : [`A fictional clearly adult ${person}.`];

  const full = [
    anime
      ? "High-detail anime illustration."
      : "Hyper-photorealistic editorial photo, full-frame camera, 85mm, shallow depth of field, natural skin texture.",
    `Scene: ${beat}.`,
    ...people,
    options.withRefs
      ? `Keep each ${person}'s face, hair and build exactly as in ${pro} reference image.`
      : duo
        ? `Keep each ${person}'s face and hair consistent with ${pro} character.`
        : `Keep ${pro} face and hair consistent with ${pro} character.`,
    duo
      ? `Mood: a natural, candid moment between the two ${male ? "men" : anyMale ? "friends" : "women"}. Tasteful, no nudity, nothing explicit.`
      : male
        ? "Mood: flirty, confident, looking at camera. Tasteful and suggestive, fully clothed or shirtless, no nudity, nothing explicit."
        : "Mood: flirty, confident, looking at camera. Tasteful and suggestive, fully clothed or in lingerie-style fashion, no nudity, nothing explicit.",
    "Avoid: text, logos, watermarks, teen or youthful features, school uniforms, extra fingers.",
  ].join(" ");

  if (!options.maxLength || full.length <= options.maxLength) return full;
  // Short form for models with a length limit: style, scene, then each person's name, age and hair.
  const short = [
    anime ? "Anime illustration." : "Photorealistic editorial photo.",
    `Scene: ${beat}.`,
    ...cast.map(
      (model) =>
        `${model.name}: fictional adult ${adultAgeShort(model.age)} ${noun(model)}, ${resolveVal(model.hairColor, model.customHairColor)} hair.`,
    ),
    "Tasteful, no nudity, no text.",
  ].join(" ");
  return short.slice(0, options.maxLength);
}
