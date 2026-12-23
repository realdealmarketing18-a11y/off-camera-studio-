// The exact prompt wording for every option in the model wizard, and the master-portrait prompt built from them.
// One place to tune: each wizard label maps to the phrase an image model reads best. A "Custom" pick sends
// the typed text as-is. Every persona is fictional and clearly adult; wording stays tasteful, never explicit.

import { adultAgePhrase, adultAgeShort } from "./age";
import { NICHES, facialHairText, fitHair, fitVoice, resolveVal } from "./catalog";
import { MALE_NICHE, fitNiche } from "./maleNiches";
import { MODEL_PROFILES, type ModelProfile } from "./modelProfiles";
import { forGender } from "./pro";
import type { Model } from "./types";

type Phrases = Record<string, string>;

export const ETHNICITY: Phrases = {
  Asian: "of East Asian descent, with refined, softly sculpted features",
  Black: "of African descent, with rich, luminous features and full, defined lips",
  White: "of European descent, with fine, well-defined features",
  Latina: "of Latin American heritage, with warm, striking features",
  Arab: "of Middle Eastern Arab heritage, with strong arched brows and dark-lashed, expressive eyes",
  Indian: "of South Asian Indian heritage, with expressive almond-shaped eyes and graceful features",
  Japanese: "of Japanese descent, with refined, delicate features",
  Elf: "a fantasy elf, with gracefully pointed ears, high sculpted cheekbones and elegant adult features",
  Alien: "a fantasy alien humanoid, with subtly otherworldly features, striking almond eyes and a faint iridescent sheen on the skin",
  Demon: "a fantasy demon, with small elegant curved horns, sharply sculpted features and a faint ember glow in the eyes",
  Angel: "a fantasy angel, with soft white feathered wings folded behind the shoulders, serene radiant features and a faint halo glow",
};

export const SKIN: Phrases = {
  Porcelain: "porcelain-fair skin with cool pink undertones",
  "Light Warm": "light skin with warm peach undertones",
  "Sun-Kissed Golden": "sun-kissed golden skin with a warm glow",
  Olive: "olive skin with neutral-green undertones",
  "Warm Bronze": "warm bronze skin with golden undertones",
  "Rich Caramel": "rich caramel-brown skin with warm red undertones",
  "Deep Espresso": "deep espresso-brown skin with rich undertones and a luminous sheen",
};

export const HAIR_STYLE: Phrases = {
  Braided: "long hair in neat, defined braids",
  Long: "long, glossy hair falling well past the shoulders",
  Bangs: "shoulder-length hair with soft, full brow-grazing bangs",
  Ponytail: "a sleek high ponytail with a few loose face-framing strands",
  Short: "a chic, softly textured short cut",
  Buns: "a sleek, polished top bun with soft face-framing tendrils",
  Wavy: "long, voluminous loose waves",
  "Messy Bun": "a loose, high messy bun with long wispy face-framing strands",
  Curly: "long, full, defined spiral curls",
};

const MALE_HAIR_STYLE: Phrases = {
  Short: "a clean, classic short cut",
  "Buzz Cut": "a close-clipped buzz cut",
  "Textured Crop": "a textured crop, slightly messy on top",
  "Slicked Back": "hair combed neatly back",
  Wavy: "loose, medium-length waves",
  Long: "shoulder-length hair",
};

/** Hair colour phrases name the hair, so a typed custom colour ("silver") gets "hair" added. */
export const HAIR_COLOR: Phrases = {
  "Jet Black": "glossy jet-black hair",
  "Espresso Brown": "deep espresso-brown hair",
  Chestnut: "warm chestnut-brown hair with subtle auburn glints",
  "Honey Blonde": "honey-blonde hair with soft golden highlights",
  "Platinum Blonde": "icy platinum-blonde hair",
  "Copper Red": "vivid copper-red hair",
  "Split-Dye / Streaks": "split-dye hair with bold contrasting colour streaks",
  "Pastel Pink": "soft pastel-pink hair",
  "Brown with Highlights": "dark brown hair with bold caramel-blonde face-framing highlights",
  "Blonde, Dark Roots": "bright blonde hair with visible dark brown roots",
  "Silver": "bright metallic silver hair",
  "Pastel Blue": "pastel blue hair",
  "Cherry Red": "deep cherry-red hair",
  "Lavender Purple": "soft lavender-purple hair",
  "Emerald Green": "deep emerald-green hair",
};

export const EYES: Phrases = {
  "Dark Brown": "deep dark-brown eyes",
  "Warm Brown": "warm brown eyes",
  "Amber / Hazel": "amber-hazel eyes with golden flecks",
  Green: "clear green eyes",
  Blue: "clear blue eyes",
  Violet: "striking violet eyes",
  Grey: "cool grey eyes",
};

export const BODY: Phrases = {
  "Curvy Hourglass": "a curvy hourglass figure with a defined waist",
  "Bold Voluptuous": "a full, voluptuous figure",
  "Athletic Sculpted": "an athletic, toned figure with sculpted shoulders and core",
  "Slim-Thick": "a slim waist with fuller hips and thighs",
  "Athletic Curvy": "a toned, strong figure with an hourglass shape",
  "Plus-Size Curvy": "a plus-size, full-figured curvy body with a soft stomach",
};

export const BUST: Phrases = {
  Small: "a small, natural bust",
  "Natural Medium": "a medium, natural bust",
  Full: "a large, full, busty chest",
  "Very Full": "an extra-large, very full, very busty chest",
};

export const HIPS: Phrases = {
  Slim: "slim, narrow hips and a small bottom",
  Athletic: "toned, athletic hips and firm glutes",
  Curvy: "round, curvy hips and a full bottom",
  "Bold Hourglass": "very wide hips, thick thighs and a large, round bottom",
};

/** Personality decides the expression. */
export const EXPRESSION: Phrases = {
  Playful: "a playful, crinkle-eyed half smile",
  Flirty: "a flirty, knowing smile with a slight head tilt",
  Confident: "a confident, direct gaze and a composed closed-lip smile",
  Teasing: "a teasing smirk with one brow slightly raised",
  Sweet: "a warm, genuine open smile",
  Mysterious: "a calm, enigmatic gaze with the hint of a smile",
};

/** Voice decides the presence she gives off. */
export const PRESENCE: Phrases = {
  Sultry: "a slow, smouldering presence",
  "Playful / Bubbly": "bright, bubbly energy",
  "Posh / Cheeky": "polished poise with a cheeky edge",
  "Warm / Girl-Next-Door": "approachable, girl-next-door warmth",
  "Cool / Luxurious": "cool, expensive composure",
  "Deep / Smooth": "a deep, unhurried calm",
  "Warm / Easygoing": "relaxed, easygoing warmth",
  "Confident / Charming": "confident charm with a teasing edge",
};

/** Relationship decides how she looks at the viewer. */
export const GAZE: Phrases = {
  Independent: "self-possessed, looking straight into the lens",
  "Best Friend / Travel Partner": "easy, familiar warmth, as if looking at a close friend",
  "Best Friend / Crush": "a hint of shy interest, as if looking at someone she likes",
  "Secret Admirer": "a lingering, private glance into the lens",
  "Luxury Muse": "an aloof, high-fashion gaze into the lens",
};

/** Occupation decides the styling direction. */
export const STYLED_AS: Phrases = {
  "Editorial Muse": "a high-fashion editorial muse",
  "Fitness & Pilates Creator": "a fitness and Pilates creator",
  "Luxury Travel Muse": "a luxury travel muse",
  "After-Hours DJ": "an after-hours club DJ",
  "Fashion Model": "a runway fashion model",
  "Swimwear Model": "a swimwear campaign model",
};

/** Niche decides her outfit: a tasteful, fully clothed take on her signature look. */
export const OUTFIT: Phrases = {
  "Editorial Lingerie & Stockings": "a black silk camisole with delicate lace trim under a tailored black blazer",
  "Tiny Bikinis & Coastal Rocks": "a minimalist swim top under an open white linen shirt",
  "Fitted Gym Rompers (Mid-Squat)": "a fitted, seamless ribbed athletic bodysuit",
  "Backless Satin & Penthouse": "a champagne silk-satin slip dress with fine straps",
  "Festival & After-Hours": "a glossy black mini dress with statement silver jewellery",
  "Luxury Resort & Yacht": "a white halter resort dress with fine gold jewellery",
};

/** The same outfit, garment by garment: fabric, trim, fit, accessories (the Outfit Design / Clothing block). */
export const OUTFIT_DETAIL: Phrases = {
  "Editorial Lingerie & Stockings":
    "black silk-charmeuse camisole with a scalloped Chantilly-lace neckline and fine adjustable straps, tucked into high-waisted tailored black trousers; a sharply cut black wool blazer worn open, natural creases at the elbows; a thin gold chain necklace and small gold hoops",
  "Tiny Bikinis & Coastal Rocks":
    "minimalist ribbed swim top in sand beige with fine tie straps; an oversized white linen shirt worn open with rolled sleeves, visible slub weave and soft wrinkles; high-cut matching swim bottoms under a knotted cream sarong; thin gold anklet and small gold studs",
  "Fitted Gym Rompers (Mid-Squat)":
    "seamless micro-ribbed athletic bodysuit in deep olive, scoop neck and open back, the rib knit stretching visibly under tension at the waist and hips; white crew socks and clean white trainers; hair tie on the wrist; small gold huggie earrings",
  "Backless Satin & Penthouse":
    "bias-cut champagne silk-satin slip dress with spaghetti straps and a low open back, liquid drape with soft specular highlights and natural creases at the hip; delicate gold drop earrings and a thin gold bracelet",
  "Festival & After-Hours":
    "glossy black patent-trim mini dress with structured shoulders and a fitted waist, the coated fabric catching small reflections; layered silver chain necklaces, chunky silver rings and small silver hoops",
  "Luxury Resort & Yacht":
    "white crinkled-cotton halter resort dress with a tie neck and a softly flared midi skirt; woven raffia sandals, gold cuff bracelet, small gold hoops and tortoiseshell sunglasses pushed up into her hair",
};

/** Hobby decides where she is. Editorial: the set and its light. */
export const BACKDROP: Phrases = {
  "Coastal Styling": "a sunlit limestone coastal terrace above the sea at late afternoon, hard golden side light with warm wall bounce",
  "Gym & Pilates": "a minimalist, light-filled Pilates studio with pale oak floors and tall windows, soft directional window light",
  "Yachts & Travel": "the teak deck of a yacht moored in a marina at golden hour, warm low sun with a soft rim along her silhouette",
  "Music Festivals": "a festival field at dusk with warm string lights and stage glow behind her, mixed warm and magenta ambient light",
  "Beach & Coastal": "a sunlit beach with soft surf at late afternoon, warm side light and natural sand bounce",
  "Nightlife & Styling": "a moody velvet-and-brass hotel lounge at night, warm tungsten practicals and a soft key from one side",
};

/** Hobby decides where she is. iPhone candid: a real venue full of everyday detail (the Environment block). */
export const CANDID_PLACE: Phrases = {
  "Coastal Styling": "a busy seaside café terrace: weathered wooden tables, iced drinks, striped umbrellas, a waiter and other guests chatting in the background",
  "Gym & Pilates": "a busy boutique gym: rubber floor tiles, racks of dumbbells, a mirror wall, water bottles and towels on a bench, two members training in the background",
  "Yachts & Travel": "a marina boardwalk at sunset: moored boats, coiled ropes, dock lamps, a couple walking past in the background",
  "Music Festivals": "a festival field in the evening: crowds, food trucks, string lights, wristbands, people chatting and holding drinks in the background",
  "Beach & Coastal": "a public beach in the late afternoon: towels and umbrellas, footprints in the sand, a lifeguard tower and families in the background",
  "Nightlife & Styling": "a crowded cocktail bar at night: brass bar rail, backlit bottles, a bartender working, friends talking in the background",
};

/** Niche decides the mood (the Theme and Overall Aesthetic blocks). */
export const VIBE: Phrases = {
  "Editorial Lingerie & Stockings": "moody, intimate editorial elegance",
  "Tiny Bikinis & Coastal Rocks": "sun-drenched, playful coastal glamour",
  "Fitted Gym Rompers (Mid-Squat)": "energetic, confident gym lifestyle",
  "Backless Satin & Penthouse": "quiet-luxury penthouse glamour",
  "Festival & After-Hours": "spontaneous after-hours nightlife",
  "Luxury Resort & Yacht": "relaxed luxury resort glamour",
};

function pick(map: Phrases, value: string, custom: string): string {
  const resolved = resolveVal(value, custom).trim();
  // Typed words win: tapping a card in the wizard clears them, so whatever is left was meant.
  if (value === "Custom" || custom.trim()) return lowerFirst(resolved);
  return map[value] ?? resolved.toLowerCase();
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const HAIR_CUT = /\b(long|short|shoulder|chin|wav|curl|coil|straight|sleek|bob|lob|braid|bun|pony|bang|fringe|crop|buzz|locs|pixie)/i;
const HAIR_TONE = /\b(blonde?|brown|brunette|black|red|auburn|copper|ginger|silver|gr[ae]y|white|pink|blue|purple|lavender|green|platinum|chestnut|espresso|honey|dye|bronde)\b/i;

/** One part of a roster model's detailed profile, while her own description for that part is still in place. */
function profileOf(model: { id?: string }, typed: string | undefined): ModelProfile | undefined {
  return model.id && typed?.trim() ? MODEL_PROFILES[model.id] : undefined;
}

/** Her hair in one phrase, however it was typed: some models have the cut and the colour in one box. */
export function hairOf(model: Model): string {
  const male = model.gender === "Male";
  const mine = profileOf(model, model.customHairStyle || model.customHairColor);
  if (mine) return mine.hair;
  const cut = model.customHairStyle.trim();
  const tone = model.customHairColor.trim();
  const colour = pick(HAIR_COLOR, model.hairColor, tone);
  const colourHair = /\bhair\b/i.test(colour) ? colour : `${colour} hair`;
  if (tone && HAIR_CUT.test(tone)) return colourHair;
  if (cut && !tone && HAIR_TONE.test(cut)) return lowerFirst(cut);
  if (cut) return `${lowerFirst(cut)}, ${tone ? lowerFirst(tone) : colourHair}`;
  return `${colourHair}, ${male ? pick(MALE_HAIR_STYLE, fitHair(model.hairStyle, true), "") : pick(HAIR_STYLE, model.hairStyle, "")}`;
}

/** Waist in inches for each body, then what her bust and hips add to it. */
const WAIST: Record<string, number> = { "Curvy Hourglass": 26, "Slim-Thick": 25, "Bold Voluptuous": 30, "Athletic Curvy": 27, "Athletic Sculpted": 25, "Plus-Size Curvy": 40 };
const BUST_PLUS: Record<string, [number, string]> = { Small: [7, "B cup"], "Natural Medium": [9, "C cup"], Full: [12, "DD cup"], "Very Full": [15, "G cup"] };
const HIP_PLUS: Record<string, number> = { Slim: 9, Athletic: 10, Curvy: 13, "Bold Hourglass": 16 };
const MALE_SIZE: Record<string, [number, number]> = { Athletic: [42, 32], Muscular: [48, 34], Lean: [38, 30] };

type Sized = Pick<Model, "gender" | "heightIn" | "bodyType" | "customBodyType" | "bustSize" | "customBustSize" | "hipBuild" | "customHipBuild" | "customPhysicalDetails"> & { id?: string };

export const heightOf = (model: Sized) => model.heightIn || (model.id && MODEL_PROFILES[model.id]?.heightIn) || (model.gender === "Male" ? 72 : 67);
export const feet = (inches: number) => `${Math.floor(inches / 12)} ft ${inches % 12} in`;

/** Her numbers, worked out from the body, bust and hips picked: `5 ft 7 in tall, bust 38 in (DD cup), waist 26 in, hips 42 in`. */
export function measurements(model: Sized): string {
  const out = [`${feet(heightOf(model))} tall`];
  const mine = profileOf(model, model.customPhysicalDetails);
  if (mine) return [...out, `bust ${mine.bust} in (${mine.cup})`, `waist ${mine.waist} in`, `hips ${mine.hips} in`].join(", ");
  if (model.gender === "Male") {
    const size = model.customBodyType.trim() ? undefined : MALE_SIZE[model.bodyType];
    if (size) out.push(`chest ${size[0]} in`, `waist ${size[1]} in`);
    return out.join(", ");
  }
  const waist = model.customBodyType.trim() ? undefined : WAIST[model.bodyType];
  const bust = model.customBustSize.trim() ? undefined : BUST_PLUS[model.bustSize];
  const hips = model.customHipBuild.trim() ? undefined : HIP_PLUS[model.hipBuild];
  if (waist) {
    if (bust) out.push(`bust ${waist + bust[0]} in (${bust[1]})`);
    out.push(`waist ${waist} in`);
    if (hips) out.push(`hips ${waist + hips} in`);
  }
  return out.join(", ");
}

/** Her whole body in one phrase: shape in words, then the numbers. */
export function bodyOf(model: Model): string {
  return `${describeModel(model).figure}; ${measurements(model)}`;
}

export function genderNoun(model: Pick<Model, "gender">): string {
  if (model.gender === "Male") return "man";
  if (model.gender === "Trans") return "trans woman";
  if (model.gender === "Non-binary") return "person";
  return "woman";
}

export interface ModelLook {
  subject: string;
  ethnicity: string;
  hair: string;
  eyes: string;
  skin: string;
  figure: string;
  /** The free-text physical details box, as typed. */
  details: string;
  face: string;
  expression: string;
  presence: string;
  gaze: string;
  styledAs: string;
  outfit: string;
  outfitDetail: string;
  backdrop: string;
  candidPlace: string;
  vibe: string;
  /** "Early 30s adult woman", the exact age wording every prompt uses. */
  agePhrase: string;
}

/** Every wizard choice, as prompt wording. */
export function describeModel(model: Model): ModelLook {
  const look = describeModel_(model);
  if (model.gender !== "Male") return look;
  // A man: every phrase reads him/his, and accessories are menswear.
  // His niche sets his own outfit, location and mood.
  const mine = MALE_NICHE[fitNiche(model.niche, true, NICHES)];
  const custom = model.niche === "Custom" ? resolveVal("Custom", model.customNiche).trim() : "";
  const out = {
    ...look,
    outfit: mine?.outfit ?? (custom ? `a fitted outfit for ${custom}` : "a fitted plain t-shirt with tailored trousers"),
    outfitDetail: mine?.outfitDetail ?? "a fitted plain t-shirt, tailored trousers and a simple steel watch",
    vibe: mine?.vibe ?? (custom || look.vibe),
    backdrop: mine?.backdrop ?? look.backdrop,
    candidPlace: mine?.candidPlace ?? look.candidPlace,
  } as ModelLook;
  for (const key of Object.keys(out) as (keyof ModelLook)[]) out[key] = forGender(out[key], true);
  return out;
}

function describeModel_(model: Model): ModelLook {
  const male = model.gender === "Male";
  const figure = [
    pick(BODY, model.bodyType, model.customBodyType),
    male ? "" : pick(BUST, model.bustSize, model.customBustSize),
    male ? "" : pick(HIPS, model.hipBuild, model.customHipBuild),
  ].filter(Boolean);
  return {
    subject: `a fictional, clearly adult ${adultAgeShort(model.age)} ${genderNoun(model)}`,
    ethnicity: pick(ETHNICITY, model.ethnicity, model.customEthnicity),
    hair: hairOf(model),
    eyes: pick(EYES, model.eyeColor, model.customEyeColor),
    skin: profileOf(model, model.customFaceDetails)?.skin ?? pick(SKIN, model.skinTone, model.customSkinTone),
    figure: profileOf(model, model.customPhysicalDetails)?.body ?? (figure.length > 1 ? `${figure.slice(0, -1).join(", ")} and ${figure[figure.length - 1]}` : figure.join("")),
    // Her profile already says all of this, in more detail.
    details: profileOf(model, model.customPhysicalDetails) ? "" : model.customPhysicalDetails.trim().replace(/[.\s]+$/, ""),
    face: [facialHairText(model), profileOf(model, model.customFaceDetails)?.face ?? model.customFaceDetails.trim().replace(/[.\s]+$/, "")].filter(Boolean).join(", "),
    expression: pick(EXPRESSION, model.personality, model.customPersonality),
    presence: pick(PRESENCE, fitVoice(model.voice, male), model.customVoice),
    gaze: pick(GAZE, model.relationship, model.customRelationship),
    styledAs: pick(STYLED_AS, model.occupation, model.customOccupation),
    outfit: pick(OUTFIT, model.niche, model.customNiche),
    outfitDetail: pick(OUTFIT_DETAIL, model.niche, model.customNiche),
    backdrop: pick(BACKDROP, model.hobby, model.customHobby),
    candidPlace: pick(CANDID_PLACE, model.hobby, model.customHobby),
    vibe: pick(VIBE, model.niche, model.customNiche),
    agePhrase: adultAgePhrase(model.age, model.gender),
  };
}

/** One line of who she is, for story frames and other prompts: ethnicity, hair, eyes, skin, figure. */
export function lookLine(model: Model): string {
  const look = describeModel(model);
  return [
    `${look.subject}, ${look.ethnicity}`,
    look.hair,
    look.eyes,
    look.skin,
    bodyOf(model),
    look.details,
    look.face,
  ]
    .filter(Boolean)
    .join("; ");
}

export type PortraitLook = "editorial" | "candid";

export const PORTRAIT_LOOKS: { id: PortraitLook; label: string; note: string }[] = [
  { id: "editorial", label: "Editorial · 85mm", note: "7-Block Editorial Prose: magazine light, 85mm f/1.8, sharp eyes, creamy bokeh." },
  { id: "candid", label: "iPhone candid", note: "Looks like a friend took it on an iPhone: 24–26mm, real venue, flash or ambient, no bokeh." },
];

/** Avoid line for the 7-Block Editorial Prose format. */
export const EDITORIAL_NEGATIVES =
  "text, logos, watermarks, bad hands, extra fingers, plastic or waxy skin, CGI or 3D render look, teen or youthful features, school or uniform framing, nudity, multiple people, face covered by hands or hair";

/** Negative prompt for the iPhone candid format. */
export const CANDID_NEGATIVES =
  "bokeh, shallow depth of field, glossy skin, oily sheen, rim light, HDR, oversaturated, high contrast, beauty retouch, skin smoothing, studio lighting, softbox, airbrushed, waxy, plastic, porcelain, CGI, 3D render, Octane, Unreal Engine, illustration, digital painting, doll face, symmetrical face, exaggerated anatomy, perfect composition, centered, professionally posed, magazine cover, cinematic color grading, artificial lighting, 8K, ultra detailed, teen or youthful features, nudity, text, logos, watermarks, bad hands";

export function portraitNegatives(look: PortraitLook): string {
  return look === "candid" ? CANDID_NEGATIVES : EDITORIAL_NEGATIVES;
}

/** The look-lock anchor: who she is, so every later frame keeps her identity. */
function identity(model: Model, look: ModelLook): string {
  return `${model.name}, a fictional ${look.agePhrase}, ${look.ethnicity}`;
}

/**
 * Her master portrait in the 7-Block Editorial Prose format: Theme, Composition · Camera, Background · Light,
 * Texture · Style, Subject, Person · Expression, Clothing · Pose, then Avoid. This is the picture every later
 * frame copies her face from, so the face is sharp, unobstructed and looking into the lens.
 */
function editorialPortrait(model: Model, look: ModelLook, withAvoid: boolean): string {
  const anime = model.style === "Anime";
  return [
    "Theme:",
    anime
      ? `High-end semi-realistic luxury anime editorial portrait, ${look.vibe}. Master character reference for a fictional AI-disclosed persona.`
      : `High-end luxury editorial fashion portrait, ${look.vibe}, scroll-stopping and sophisticated. Master character reference for a fictional AI-disclosed persona.`,
    "",
    "Composition · Camera:",
    anime
      ? "Vertical 3:4. Three-quarter body from mid-thigh up, body angled slightly, face turned to the viewer. Crisp line art, focus on the eyes."
      : "Vertical 3:4. Three-quarter body from mid-thigh up, body angled slightly, face turned to camera at eye level. Full-frame camera, 85mm f/1.8 portrait prime, focus plane on the eyes, creamy background bokeh.",
    "",
    "Background · Light:",
    `${look.backdrop[0].toUpperCase()}${look.backdrop.slice(1)}. Realistic shadow fall-off across skin and fabric; the face evenly lit with clear catchlights.`,
    "",
    "Texture · Style:",
    anime
      ? "Ultra-detailed anime render: luminous skin shading, fine hair-strand highlights, glossy fabric speculars, rich textural depth."
      : "Hyper-photorealistic: tactile skin with visible micro-pores and fine vellus hair, sub-surface light scattering, visible fabric weave and tension, specular highlights on sun-warmed skin, authentic colour palette, filmic contrast grade.",
    "",
    "Subject:",
    `${identity(model, look)}. Body, match exactly: ${bodyOf(model)}.${look.details ? ` ${look.details}.` : ""} Locked identity: this face, hair, complexion and build stay identical in every future image.`,
    "",
    "Person · Expression:",
    `${look.eyes[0].toUpperCase()}${look.eyes.slice(1)} with intricate iris detail and sharp catchlights; ${look.face ? `${look.face}; ` : ""}${look.hair}, natural roots and loose flyaways; ${look.skin}; subtle makeup. Expression: ${look.expression}. Presence: ${look.presence}. Gaze: ${look.gaze}.`,
    "",
    "Clothing · Pose:",
    `Styled as ${look.styledAs}: ${look.outfitDetail}. Realistic fabric folds and tension lines, fully clothed and tasteful. Shoulders relaxed, slight head tilt, one hand resting naturally at the waist, weight on one hip.`,
    ...(withAvoid ? ["", "Avoid:", `${EDITORIAL_NEGATIVES}.`] : []),
  ].join("\n");
}

/** Her portrait as a candid iPhone photo, in the 12-section iPhone realism format. */
function candidPortrait(model: Model, look: ModelLook, withNegative: boolean): string {
  return [
    "Scene:",
    `Candid iPhone photograph of ${identity(model, look)}, at ${look.candidPlace.split(":")[0]}, wearing ${look.outfit}. Slight lean toward the camera, natural interaction with the friend taking the photo, ${look.expression}.`,
    "",
    "Outfit Design:",
    `${look.outfitDetail[0].toUpperCase()}${look.outfitDetail.slice(1)}. Authentic physical materials, realistic construction and stitching, natural creases and small reflections; never flat CGI textures. Fully clothed.`,
    "",
    "Character Appearance:",
    `${look.agePhrase[0].toUpperCase()}${look.agePhrase.slice(1)} with ${bodyOf(model)}.${look.details ? ` ${look.details}.` : ""} ${look.hair[0].toUpperCase()}${look.hair.slice(1)}, falling naturally; ${look.eyes}; ${look.face ? `${look.face}; ` : ""}${look.skin}; subtle flattering makeup. Realistic proportions, natural skin texture, subtle facial asymmetry, visible pores, individual hair strands.`,
    "",
    "Environment:",
    `${look.candidPlace[0].toUpperCase()}${look.candidPlace.slice(1)}, unaware of the camera; natural clutter and authentic venue details.`,
    "",
    "Art Style:",
    "Authentic amateur iPhone photography, candid lifestyle snapshot, everyday documentary realism, unpolished social media photo, genuine human presence.",
    "",
    "Photographic Treatment:",
    "Consumer smartphone camera, 24–26mm wide lens, subtle digital noise, natural colour, slightly imperfect exposure, moderate contrast, background naturally in focus. No portrait-mode blur. Casually captured by a friend.",
    "",
    "Lighting:",
    "Ordinary venue or outdoor light mixed with a subtle direct smartphone flash, slightly uneven illumination, realistic shadows, natural highlights on fabric and jewellery, authentic skin tones. No professional lighting.",
    "",
    "Human Realism:",
    `Natural skin texture, visible pores, subtle imperfections, realistic facial anatomy, relaxed shoulders, believable posture, the exact body described above. ${look.presence[0].toUpperCase()}${look.presence.slice(1)}; she looks like a real woman enjoying the moment.`,
    "",
    "Composition:",
    "Vertical 3:4, three-quarter body, handheld at about eye level, slightly imperfect framing, a foreground element partly entering the frame, naturally busy background, face clearly visible and looking into the lens.",
    "",
    "Overall Aesthetic:",
    `${look.vibe[0].toUpperCase()}${look.vibe.slice(1)}, approachable beauty, spontaneous charm, real materials, casual iPhone photography.`,
    "",
    "Important:",
    `It must look like an actual photo taken by a friend on an iPhone at ${look.candidPlace.split(":")[0]}. Photographic authenticity over artistic perfection; nothing digitally rendered, staged or enhanced.`,
    ...(withNegative ? ["", "Negative Prompt:", `${CANDID_NEGATIVES}.`] : []),
  ].join("\n");
}

export interface PortraitPromptOptions {
  look?: PortraitLook;
  /** Hard limit some models put on prompt length. */
  maxLength?: number;
  /** False when the model takes a separate negative_prompt field, so the Avoid list isn't sent twice. */
  inlineNegatives?: boolean;
}

/** Her master portrait prompt, built from every wizard choice. Anime always uses the editorial format. */
export function portraitPrompt(model: Model, options: PortraitPromptOptions = {}): string {
  const look = describeModel(model);
  const candid = options.look === "candid" && model.style !== "Anime";
  const inline = options.inlineNegatives ?? true;
  const full = candid ? candidPortrait(model, look, inline) : editorialPortrait(model, look, inline);
  if (!options.maxLength || full.length <= options.maxLength) return full;
  // Short form for models with a prompt limit: the same choices, fewer words.
  const short = [
    candid ? "Candid iPhone photo, 24mm, flash, real venue, no bokeh." : model.style === "Anime" ? "Anime character portrait." : "Editorial portrait, 85mm f/1.8.",
    `${look.agePhrase}, ${look.ethnicity}.`,
    `${look.hair}; ${look.eyes}; ${look.skin}.`,
    `${bodyOf(model)}.`,
    `${look.expression}.`,
    `Wearing ${look.outfit}, fully clothed.`,
    candid ? `At ${look.candidPlace.split(":")[0]}.` : `${look.backdrop}.`,
    "Real skin texture, no text.",
  ].join(" ");
  return short.slice(0, options.maxLength);
}
