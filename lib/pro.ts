// Pro pipeline: wizard options, the 5 locked prompt formats, the video gate and the
// monetization kit. Everything is generated from the model's own traits.
//
// Hard lines (same as the rest of the app): fictional, AI-disclosed, adult women aged
// 23–45 (lib/age.ts), suggestive never explicit, no family or
// "step" framing, no youthful framing.

import { MAX_AGE, MIN_AGE, adultAgePhrase, clampAge } from "./age";
import { NICHES, facialHairText, fitHair, fitVoice, resolveVal } from "./catalog";
import { MALE_NICHE, fitNiche } from "./maleNiches";
import type { Model } from "./types";

export const PRO_MIN_AGE = MIN_AGE;
export const PRO_MAX_AGE = MAX_AGE;

/** "early 30s adult woman": the exact age wording every prompt uses for this model. */
export function agePhrase(age: number) {
  return adultAgePhrase(age, "Female").toLowerCase();
}

export const lockProAge = clampAge;

/* ------------------------------------------------------------------ wizard */

/**
 * A photo style is a full recipe, not a filter: it changes her outfit, the camera, the lens,
 * the light and the pose in every prompt. Ids stay as saved on older models.
 */
export interface PhotoStyle {
  id: string;
  label: string;
  hint: string;
  /** short labels for the wizard card */
  card: { camera: string; lens: string; light: string; outfit: string; pose: string };
  camera: string;
  lens: string;
  light: string;
  framing: string;
  pose: string;
  finish: string;
  avoid: string;
  /** how the video camera behaves */
  videoCamera: string;
  wardrobe: (nicheOutfit: string) => string;
  /** what she is doing in the shot */
  action: (nicheAction: string) => string;
  /** where the shot is */
  scene: (nicheSetting: string) => string;
}

export const PHOTO_STYLES: PhotoStyle[] = [
  {
    id: "Realistic Editorial",
    label: "Realistic",
    hint: "Looks like a real photo: real light from the room, a real camera and lens, real skin.",
    card: { camera: "Full-frame camera, slight grain", lens: "35–50mm f/2, soft real bokeh", light: "Real light: window by day, lamps at night", outfit: "Her real everyday outfit", pose: "Relaxed, natural stance" },
    camera: "full-frame camera, natural colour, slight film grain, no filters, no heavy retouching",
    lens: "35mm or 50mm lens at f/2, natural perspective, subject sharp, background softly out of focus with real bokeh",
    light:
      "real light from the scene only: soft window daylight by day, or warm table lamps with city lights glowing through the window at night; natural falloff and real shadows on the face and body; no studio flash, no ring light, no beauty light",
    framing: "eye-level, waist-up to three-quarter body, with the room softly visible around her",
    pose: "relaxed natural stance, calm direct look into the lens",
    finish: "unretouched real skin: visible pores across the nose and cheeks, peach fuzz catching the light, light freckles, faint fine lines, small natural blemishes, uneven natural tone, matte with no shine; light everyday makeup, her own lashes, natural lips; slightly imperfect real hair with flyaways",
    avoid: "glossy or oily skin, airbrushed, poreless or porcelain skin, plastic or waxy skin, beauty filter, Instagram face, heavy retouching, false lashes, heavy eyeliner, overlined glossy lips, heavy contour and highlight, glam makeup, CGI or AI-render polish, flat even lighting, studio flash, oversaturated colour",
    videoCamera: "steady handheld at eye level, lit only by the real light in the room, no effects",
    wardrobe: (o) => o,
    action: (a) => a,
    scene: (s) => s,
  },
  {
    id: "AI Look",
    label: "AI look",
    hint: "The obvious AI look: smooth plastic-perfect skin, glossy sheen, heavy glam makeup, dramatic glow.",
    card: { camera: "Ultra-sharp 8K look", lens: "85mm, creamy bokeh", light: "Dramatic sunset backlight", outfit: "Her niche outfit + statement jewellery", pose: "Head tilt, direct gaze" },
    camera: "ultra-sharp 8K digital look, rich saturated colour, high-end AI-influencer finish",
    lens: "85mm portrait lens at f/1.4, creamy bokeh, background melted into soft colour",
    light: "dramatic golden-hour or sunset backlight with a warm rim glow, soft beauty fill on the face, glowing highlights on skin",
    framing: "waist-up to three-quarter glamour portrait, slightly low angle, subject centred and dominant",
    pose: "head tilted, chin slightly down, sultry direct gaze into the lens, one shoulder toward camera",
    finish: "smooth plastic-perfect airbrushed skin with no pores, high glossy sheen, sculpted contour and highlight, full glossy lips, defined brows, voluminous glossy hair, flawless mannequin-smooth AI-render polish",
    avoid: "visible pores, freckles, skin texture, matte skin, phone-camera look, flat or harsh light, grain, noise, dull colour, messy background",
    videoCamera: "smooth cinematic glide with a slow push-in, sunset glow flaring gently behind her",
    wardrobe: (o) => `${o}, with statement jewellery`,
    action: (a) => a,
    scene: (s) => `${s}, at sunset with a glowing sky behind her`,
  },
];

/** Step 1 of the wizard: what kind of model this is. */
export const MODEL_KINDS = [
  { id: "realistic", label: "Realistic", hint: "Looks like a real woman: real light from the room, a real camera and lens, real skin." },
  { id: "ai", label: "AI look", hint: "A woman with the plastic-perfect AI look: airbrushed glossy skin, heavy glam, dramatic glow." },
  { id: "male", label: "Male", hint: "A realistic adult man: real lamp or window light, real camera, real skin." },
] as const;
export type ModelKind = (typeof MODEL_KINDS)[number]["id"];

export function kindOf(m: { gender?: string; photoStyle?: string }): ModelKind {
  if (m.gender === "Male") return "male";
  return m.photoStyle === "AI Look" ? "ai" : "realistic";
}

export function isMale(m: { gender?: string }) {
  return m.gender === "Male";
}

/** Swap she/her wording for he/him/his in a finished prompt for a male model. */
export function forGender(text: string, male: boolean): string {
  if (!male) return text;
  const keep = (src: string, rep: string) => (src[0] === src[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep);
  return text
    .replace(/\b(herself)\b/gi, (w) => keep(w, "himself"))
    .replace(/\b(her)\b(?=\s+(?!and\b|to\b|the\b|a\b|an\b|in\b|as\b|with\b|at\b|for\b|on\b|is\b|was\b|up\b|out\b|down\b|off\b|back\b|again\b|from\b|into\b|by\b|or\b|so\b|if\b|when\b|while\b|completely\b|tonight\b|now\b|too\b|first\b|here\b|there\b|just\b|later\b|alone\b|over\b|home\b|closer\b|—)[a-z0-9'’-])/gi, (w) => keep(w, "his"))
    .replace(/\b(her)\b/gi, (w) => keep(w, "him"))
    .replace(/\b(hers)\b/gi, (w) => keep(w, "his"))
    .replace(/\b(she)\b/gi, (w) => keep(w, "he"))
    .replace(/\bwoman\b/g, "man")
    .replace(/\bwomen\b/g, "men")
    .replace(/\bgirl\b/g, "guy");
}

export const MALE_BODY_CARDS = [
  { id: "Athletic", hint: "Fit and toned, natural proportions." },
  { id: "Muscular", hint: "Broad shoulders, defined arms and abs." },
  { id: "Lean", hint: "Slim, defined, long lines." },
] as const;

export const MALE_NAME_SUGGESTIONS = [
  "Luca Moretti",
  "Mateo Cruz",
  "Julian Hayes",
  "Theo Laurent",
  "Kai Navarro",
  "Rafael Costa",
  "Elias Grant",
  "Adrian Vale",
];


export function styleOf(id?: string): PhotoStyle {
  return PHOTO_STYLES.find((s) => s.id === id) ?? PHOTO_STYLES[0];
}

export const ETHNICITY_TONES: Record<string, { hex: string; skin: string }> = {
  Asian: { hex: "#EED0B8", skin: "Light Warm" },
  Black: { hex: "#4D2C1D", skin: "Deep Espresso" },
  White: { hex: "#F6E4D8", skin: "Porcelain" },
  Latina: { hex: "#DFAF82", skin: "Sun-Kissed Golden" },
  Arab: { hex: "#C89F74", skin: "Olive" },
  Indian: { hex: "#AE7A4E", skin: "Warm Bronze" },
  Japanese: { hex: "#EED0B8", skin: "Light Warm" },
  Elf: { hex: "#E9EFD9", skin: "Porcelain" },
  Alien: { hex: "#9FD6C8", skin: "Custom" },
  Demon: { hex: "#B0413E", skin: "Custom" },
  Angel: { hex: "#F5EBD0", skin: "Porcelain" },
  Custom: { hex: "#C5A059", skin: "Custom" },
};

export const HAIR_STYLE_HINTS: Record<string, string> = {
  Braided: "Long braids",
  Long: "Long & sleek",
  Bangs: "Fringe / bangs",
  Ponytail: "High ponytail",
  Short: "Bob / lob",
  Buns: "Top bun",
  Wavy: "Beach waves",
  "Messy Bun": "Messy bun",
  Curly: "Curly",
  Custom: "Your own",
};

export const MALE_HAIR_STYLE_HINTS: Record<string, string> = {
  Short: "Classic short",
  "Buzz Cut": "Clipped close",
  "Textured Crop": "Messy crop",
  "Slicked Back": "Combed back",
  Wavy: "Loose waves",
  Long: "Shoulder length",
  Custom: "Your own",
};

export const BODY_CARDS = [
  { id: "Curvy Hourglass", hint: "Full bust, cinched waist, rounded hips.", bustSize: "Full", hipBuild: "Curvy" },
  { id: "Slim-Thick", hint: "Small waist, wide hips, thick thighs.", bustSize: "Natural Medium", hipBuild: "Bold Hourglass" },
  { id: "Bold Voluptuous", label: "Voluptuous", hint: "Fuller curves throughout, hourglass waist.", bustSize: "Very Full", hipBuild: "Bold Hourglass" },
  { id: "Athletic Curvy", hint: "Toned and strong, with an hourglass shape.", bustSize: "Full", hipBuild: "Curvy" },
  { id: "Athletic Sculpted", hint: "Lean and toned, slim hips.", bustSize: "Natural Medium", hipBuild: "Athletic" },
  { id: "Plus-Size Curvy", label: "Plus-size", hint: "Full figure, soft and curvy all over.", bustSize: "Very Full", hipBuild: "Bold Hourglass" },
] as const;

export const OUTFIT_VIBES = [
  "Niche default",
  "Satin & Silk Night-Out",
  "Sporty Chic",
  "Coastal Resort",
  "Lace Lingerie Editorial",
  "Streetwear Glam",
  "Custom",
] as const;

const OUTFIT_TEXT: Record<string, string> = {
  "Satin & Silk Night-Out": "a backless champagne satin slip dress with delicate gold jewelry",
  "Sporty Chic": "a fitted seamless sculpt set with an oversized cropped zip jacket",
  "Coastal Resort": "a white cut-out one-piece swimsuit under an open linen shirt",
  "Lace Lingerie Editorial": "a black lace bralette set with sheer stockings under an open silk robe",
  "Streetwear Glam": "a cropped corset top, low-rise cargo pants and chunky gold hoops",
};

export const NAME_SUGGESTIONS = [
  "Sienna Vale",
  "Camila Reyes",
  "Noa Laurent",
  "Jade Monroe",
  "Elise Navarro",
  "Talia Brooks",
  "Mila Sorensen",
  "Ivy Castellan",
  "Zara Whitlock",
  "Luna Ferreira",
];

export const VOICE_PRESETS: Record<string, { pitch: number; rate: number; timbre: string; tts: "buttery" | "airy" | "glassy" | "rounded" }> = {
  Sultry: { pitch: 0.8, rate: 0.85, timbre: "low, warm, breathy, unhurried", tts: "buttery" },
  "Playful / Bubbly": { pitch: 1.3, rate: 1.08, timbre: "bright, light, giggly, quick", tts: "airy" },
  "Posh / Cheeky": { pitch: 1.05, rate: 0.95, timbre: "crisp, polished, teasing, precise", tts: "glassy" },
  "Warm / Girl-Next-Door": { pitch: 1.1, rate: 1.0, timbre: "warm, friendly, soft, easy", tts: "rounded" },
  "Cool / Luxurious": { pitch: 0.9, rate: 0.9, timbre: "smooth, cool, low, measured", tts: "buttery" },
  "Deep / Smooth": { pitch: 0.85, rate: 0.9, timbre: "deep, smooth, low, unhurried", tts: "buttery" },
  "Warm / Easygoing": { pitch: 1.0, rate: 1.0, timbre: "warm, relaxed, friendly, easy", tts: "rounded" },
  "Confident / Charming": { pitch: 1.05, rate: 1.0, timbre: "confident, charming, clear, a little teasing", tts: "glassy" },
  Custom: { pitch: 1, rate: 1, timbre: "natural, warm", tts: "rounded" },
};

/* ------------------------------------------------------------ niche profiles */

interface NicheProfile {
  setting: string;
  outfit: string;
  action: string;
  light: string;
  lines: [string, string, string, string];
  xHooks: string[];
  reddit: string[];
  ppv: [string, string, string, string];
  sub: number;
}

const NICHE: Record<string, NicheProfile> = {
  "Editorial Lingerie & Stockings": {
    setting: "a sunlit boutique-hotel suite with sheer curtains and an unmade linen bed",
    outfit: "a black lace bralette set with sheer stockings under an open silk robe",
    action: "fastening a stocking clip by the window, then turning to the lens",
    light: "soft window light through sheer curtains",
    lines: ["You're early. I'm not ready yet.", "Okay — tell me the truth. Too much?", "Don't look at me like that.", "Fine. You can stay."],
    xHooks: ["The robe stays on. Probably.", "Hotel suite, sheer curtains, one rule: no peeking.", "I asked for a second opinion. You're it."],
    reddit: ["Black lace and morning light", "Hotel suite, sheer curtains", "Robe on, coffee in hand"],
    ppv: ["Morning robe set (6 photos)", "Lace & stockings editorial (10 photos)", "The Suite story arc (5 photos + captions)", "15-second robe reveal video"],
    sub: 9.99,
  },
  "Tiny Bikinis & Coastal Rocks": {
    setting: "sun-warmed coastal rocks above a turquoise cove at golden hour",
    outfit: "a tiny string bikini with a sheer sarong tied at the hip",
    action: "climbing onto a flat rock, wind catching her hair",
    light: "low golden-hour sun with sea spray glow",
    lines: ["Race you to the rocks.", "Okay, I lost my sandal. Don't laugh.", "Hold my phone — no, film me.", "Same time tomorrow?"],
    xHooks: ["Golden hour, one bikini, zero tan lines planned.", "I found a hidden cove. Want the coordinates?", "Wind 1, sarong 0."],
    reddit: ["Golden hour on the rocks", "Found a hidden cove today", "Salt hair, sunset, no plans"],
    ppv: ["Cove day set (6 photos)", "Golden-hour bikini editorial (10 photos)", "The Lost Bet story arc (5 photos)", "15-second shoreline walk video"],
    sub: 8.99,
  },
  "Fitted Gym Rompers (Mid-Squat)": {
    setting: "a quiet after-hours boutique gym with mirrored walls and warm spotlights",
    outfit: "a fitted seamless gym romper with a cropped zip jacket tied at the waist",
    action: "finishing a slow squat set, catching her own reflection",
    light: "warm overhead spotlights with mirror bounce",
    lines: ["Spot me? Just watch my form.", "Three more. Count with me.", "You're distracting me.", "Same time tomorrow — don't be late."],
    xHooks: ["Leg day. You're spotting.", "After-hours gym, music up, lights down.", "Count my reps. Out loud."],
    reddit: ["After-hours leg day", "Mirror check between sets", "New romper, old squat rack"],
    ppv: ["Warm-up mirror set (6 photos)", "Leg-day romper editorial (10 photos)", "After-Hours Gym story arc (5 photos)", "15-second squat-set video"],
    sub: 7.99,
  },
  "Backless Satin & Penthouse": {
    setting: "a penthouse living room at dusk with floor-to-ceiling windows and city lights",
    outfit: "a backless black satin slip dress with thin gold chains",
    action: "pouring two glasses of champagne by the window, glancing back",
    light: "blue-hour city glow with warm tungsten lamps",
    lines: ["You found it. Took you long enough.", "One glass. Then we'll see.", "Turn the lights down — city's prettier.", "Stay for the view?"],
    xHooks: ["Penthouse, blue hour, two glasses poured.", "The dress has no back. The night has no plans.", "Lights down. City up."],
    reddit: ["Blue hour from the penthouse", "Backless satin, city lights", "Two glasses, one view"],
    ppv: ["Blue-hour window set (6 photos)", "Backless satin editorial (10 photos)", "Lights Out story arc (5 photos)", "15-second champagne pour video"],
    sub: 12.99,
  },
  "Festival & After-Hours": {
    setting: "a desert festival after-party under string lights and a pink sky",
    outfit: "a sequin crop top, high-waist denim shorts and body glitter",
    action: "dancing near the DJ booth, then pulling the camera closer",
    light: "string lights, magenta stage wash and dusk sky",
    lines: ["Lost my friends. Found you.", "This song! Come on!", "Glitter's on you now. Sorry.", "Don't leave before the sunrise set."],
    xHooks: ["Lost my friends. Found you. Fair trade.", "Glitter everywhere. You'll find it for days.", "Sunrise set. You in?"],
    reddit: ["Golden hour at the festival", "Glitter, sequins, sunset", "Waiting for the sunrise set"],
    ppv: ["Festival day set (6 photos)", "Sequin after-party editorial (10 photos)", "Last Call story arc (5 photos)", "15-second dance-floor video"],
    sub: 8.99,
  },
  "Luxury Resort & Yacht": {
    setting: "the teak deck of a yacht at sunset off a Mediterranean coast",
    outfit: "a white cut-out one-piece swimsuit under an open linen shirt",
    action: "leaning on the yacht rail, linen shirt catching the wind",
    light: "warm sunset with sparkling sea reflections",
    lines: ["Captain says ten more minutes.", "Hold this — I want the sunset.", "You're not seasick, are you?", "Stay on deck with me."],
    xHooks: ["Yacht deck, sunset, linen shirt doing its best.", "Ten more minutes of sunset. Stay.", "Off the coast, out of signal, into you."],
    reddit: ["Sunset from the yacht deck", "Linen and sea air", "Mediterranean golden hour"],
    ppv: ["Deck day set (6 photos)", "Resort swim editorial (10 photos)", "No Rules in Mykonos story arc (5 photos)", "15-second yacht-rail video"],
    sub: 12.99,
  },
};

function niche(m: Model): NicheProfile & { name: string } {
  const male = isMale(m);
  // A man never gets a woman's niche (or the other way round): fitNiche swaps it for his own.
  const fitted = fitNiche(m.niche, male, NICHES);
  const name = resolveVal(fitted, m.customNiche);
  const p = male ? MALE_NICHE[fitted] : NICHE[fitted];
  if (p) return { ...p, name };
  return {
    name,
    setting: `a stylish location that fits "${name}"`,
    outfit: male ? "a fitted plain t-shirt with tailored trousers" : "a fitted satin dress with fine gold jewelry",
    action: "turning toward the lens with a slow smile",
    light: "warm natural light",
    lines: ["Hey. You made it.", "Tell me what you think.", "Don't look at me like that.", "Stay a little longer."],
    xHooks: [`New ${name} set. You're first to see it.`, "Tell me which one's your favorite.", "I made this one for you."],
    reddit: [`${name}, golden hour`, `New ${name} look`, "Trying something new today"],
    ppv: ["Warm-up set (6 photos)", "Signature editorial (10 photos)", "Story arc (5 photos)", "15-second reveal video"],
    sub: 9.99,
  };
}

/* ------------------------------------------------------------------- traits */

export function traits(m: Model) {
  const n = niche(m);
  const vibe = m.outfitVibe && m.outfitVibe !== "Niche default" ? m.outfitVibe : "";
  const male = isMale(m);
  const picked = styleOf(male ? "Realistic Editorial" : m.photoStyle);
  // Realistic: the light is the scene's own real light (gym spotlights, sunrise, a lamp), never two
  // competing light setups. A man gets no makeup wording.
  const sceneLight = picked.id === "Realistic Editorial";
  const shaven = facialHairText(m) === "clean-shaven";
  const style: PhotoStyle = {
    ...picked,
    light: sceneLight
      ? `real light from the scene only: ${n.light}; natural falloff and real shadows on the face and body; no studio flash, no ring light, no beauty light`
      : picked.light,
    finish: male
      ? picked.finish.replace(
          "natural minimal makeup",
          shaven ? "no makeup, natural brows, a smooth clean-shaven jaw with a faint natural shadow" : "no makeup, natural brows, real facial-hair texture",
        )
      : picked.finish,
    avoid: male ? `${picked.avoid}, makeup, lipstick, feminine features` : picked.avoid,
  };
  const nicheOutfit = n.outfit;
  const base =
    vibe === "Custom"
      ? m.customOutfitVibe?.trim() || nicheOutfit
      : vibe && !male
        ? OUTFIT_TEXT[vibe] ?? nicheOutfit
        : nicheOutfit;
  const outfit = style.wardrobe(base);
  const fittedVoice = fitVoice(m.voice, male);
  const voiceName = resolveVal(fittedVoice, m.customVoice);
  const voice = VOICE_PRESETS[fittedVoice] ?? VOICE_PRESETS.Custom;
  const body = resolveVal(m.bodyType, m.customBodyType);
  return {
    name: m.name,
    first: m.name.split(" ")[0],
    male,
    age: adultAgePhrase(m.age, male ? "Male" : "Female").toLowerCase(),
    ethnicity: resolveVal(m.ethnicity, m.customEthnicity),
    skin: resolveVal(m.skinTone, m.customSkinTone),
    hairStyle: resolveVal(fitHair(m.hairStyle, male), m.customHairStyle),
    hairColor: resolveVal(m.hairColor, m.customHairColor),
    eyes: resolveVal(m.eyeColor, m.customEyeColor),
    body: male ? `${body.toLowerCase()} masculine build` : `${body.toLowerCase()} build with a curvy hourglass silhouette`,
    bust: resolveVal(m.bustSize, m.customBustSize),
    hips: resolveVal(m.hipBuild, m.customHipBuild),
    face: [facialHairText(m), m.customFaceDetails.trim()].filter(Boolean).join(", "),
    details: m.customPhysicalDetails.trim(),
    personality: resolveVal(m.personality, m.customPersonality),
    voiceName,
    timbre: voice.timbre,
    photoStyle: style.label,
    style,
    outfit,
    action: style.action(n.action),
    setting: style.scene(n.setting),
    niche: n,
    /** The niche light, when the style's own light doesn't already include it. */
    extraLight: sceneLight ? "" : n.light,
  };
}

function hairText(t: { hairColor: string; hairStyle: string }) {
  const c = t.hairColor.trim().replace(/\s+hair$/i, "");
  const st = t.hairStyle.trim().replace(/\s+hair$/i, "");
  const h = (x: string) => (/\bhair\b/i.test(x) ? x : `${x} hair`);
  // A typed, described style ("thick, tousled, swept back"): colour first, then the description.
  if (st.includes(",")) return `${h(c)}, ${st.replace(/\s+hair\b/i, "")}`;
  if (!st || c.toLowerCase().includes(st.toLowerCase())) return h(c);
  if (st.toLowerCase().includes(c.toLowerCase())) return h(st);
  return h(`${c} ${st.toLowerCase()}`);
}

/** One line of who the model is: age, ethnicity, skin, hair, eyes, build, face, details. */
export function lookOf(m: Model) {
  return look(traits(m));
}

function look(t: ReturnType<typeof traits>) {
  return `${t.name}, a fictional ${t.age} (${t.ethnicity}), ${t.skin} skin, ${hairText(t)}, ${t.eyes.replace(/\s+eyes$/i, "")} eyes, ${t.body}${t.face ? `, ${t.face}` : ""}${t.details ? `, ${t.details}` : ""}`;
}

export const SAFE_NEG = "no nudity, nothing explicit, no teen or youthful features, no school or uniform framing, no text, no logos, no watermarks";

/* ------------------------------------------------------- 1. character sheet */

function sheetPrompt_(m: Model) {
  const t = traits(m);
  return [
    "Model: Nano Banana 3 (or Nano Banana Pro). Aspect ratio 16:9. One image, three panels side by side.",
    "",
    "3-PANEL CHARACTER REFERENCE SHEET on a seamless light-gray studio backdrop (#D9D9D9), soft even studio light, no props, no shadows on the backdrop.",
    "Panel 1 — FULL-BODY FRONT: standing straight, relaxed neutral pose, arms slightly away from the body, feet visible.",
    "Panel 2 — FULL-BODY BACK: same pose from behind, showing hair length, back and silhouette, feet visible.",
    t.male
      ? `Panel 3 — TIGHT FACE CLOSE-UP: front-facing, calm confident expression, eye colour, brows, ${t.face.startsWith("clean-shaven") ? "jawline" : "facial hair"} and skin texture sharp.`
      : "Panel 3 — TIGHT FACE CLOSE-UP: front-facing, confident soft expression, eye colour, brows, lips and skin texture sharp.",
    "",
    `Character: ${look(t)}.`,
    // A man's sheet is a clean identity reference: plain clothes that show his build, nothing held.
    `Outfit (identical in every panel): ${t.male ? "a fitted plain white crew-neck t-shirt and dark slim jeans, barefoot" : t.outfit}.`,
    "Consistency: the exact same face, hair, body proportions and outfit in all three panels. Photorealistic, natural skin texture with visible pores.",
    "",
    `Negative: panel labels or any text, different outfits between panels, cropped feet, extra fingers, ${SAFE_NEG}.`,
  ].join("\n");
}

/* -------------------------------------------------- 2. 12-section candid iPhone */

function candidPrompt_(m: Model) {
  const t = traits(m);
  return [
    `Scene: ${t.first} ${t.action}, in ${t.setting}. ${t.style.id === "Candid iPhone" ? "Front camera, held by her." : t.style.id === "Glamour Film" ? "A styled glamour shoot on location." : "A real moment, photographed by someone with her."}`,
    "",
    `Outfit Design: ${t.outfit}. Real fabric with small creases and natural drape; unbranded.`,
    "",
    `Character Appearance: ${look(t)}. ${t.personality} energy. Pose: ${t.style.pose}.`,
    "",
    `Environment: ${t.setting}; lived-in details, slightly imperfect framing, ordinary background objects.`,
    "",
    `Art Style: ${t.photoStyle} — ${t.style.hint}`,
    "",
    `Photographic Treatment: ${t.style.camera}; ${t.style.lens}.`,
    "",
    `Lighting: ${t.style.light}${t.extraLight ? `; setting light: ${t.extraLight}` : ""}.`,
    "",
    `Human Realism: ${t.style.finish}; tiny asymmetry, real hands with correct fingers.`,
    "",
    `Composition: vertical 9:16, ${t.style.framing}.`,
    "",
    `Overall Aesthetic: ${t.style.id === "Glamour Film" ? "luxurious, confident, magazine-cover glamour" : "authentic, warm, effortless — feels like a real post from her camera roll"}.`,
    "",
    `Important: fictional ${t.age}, clearly adult; keep her face, hair and body exactly as the character sheet; tasteful and suggestive, never explicit.`,
    "",
    `Negative Prompt: ${t.style.avoid}, ${t.style.id === "AI Look" ? "" : "waxy or plastic skin, CGI polish, over-sharpening, beauty filter, "}${SAFE_NEG}.`,
  ].join("\n");
}

/* ------------------------------------------------------ 3. 7-block editorial */

function prosePrompt_(m: Model, aspect = "3:4") {
  const t = traits(m);
  const st = t.style;
  return [
    "Theme:",
    `${st.label} photo — ${st.hint} (Aspect ${aspect}). Fictional AI persona, AI-disclosed.`,
    "",
    "Composition · Camera:",
    `${st.framing}. ${st.camera}; ${st.lens}.`,
    "",
    "Background · Light:",
    `Set in ${t.setting}. ${st.light}.${t.extraLight ? ` Setting light: ${t.extraLight}.` : ""}`,
    "",
    "Texture · Style:",
    `${st.finish}; fabric weave visible${st.id === "AI Look" ? "" : "; no plastic retouching"}.`,
    "",
    "Subject:",
    `${look(t)}. Keep identity locked to her character sheet.`,
    "",
    "Person · Expression:",
    `${t.personality}, confident gaze straight into the lens, ${t.eyes} eyes catching the light, ${t.hairColor} hair with fine strand detail.`,
    "",
    "Clothing · Pose:",
    `Wearing ${t.outfit}. Pose: ${st.pose}, while ${t.action}.`,
    "",
    "Avoid:",
    `${st.avoid}, slim or flat build, bad hands, ${st.id === "AI Look" ? "" : "plastic airbrushed skin, "}${SAFE_NEG}.`,
  ].join("\n");
}

/* ------------------------------------------------------- 4. structured JSON */

function jsonPrompt_(m: Model, aspect = "3:4") {
  const t = traits(m);
  return JSON.stringify(
    {
      meta: { aspect_ratio: aspect, character: t.name, disclosure: "Fictional AI-generated adult persona. Not a real person.", style: t.photoStyle },
      camera: { style: t.photoStyle, device: t.style.camera, lens: t.style.lens, framing: t.style.framing },
      lighting: t.extraLight ? { setup: t.style.light, setting_light: t.extraLight } : { setup: t.style.light },
      scene: { location: t.setting, action: t.action, pose: t.style.pose, mood: `${t.personality}, flirty, confident` },
      subject: {
        age: t.age,
        ethnicity: t.ethnicity,
        skin_tone: t.skin,
        hair: { color: t.hairColor, style: t.hairStyle },
        eyes: t.eyes,
        body: t.body,
        ...(t.male ? {} : { bust: t.bust, hips: t.hips }),
        face: t.face || (t.male ? "strong jawline, defined brows, easy confident smile" : "full lips, defined brows, confident soft smile"),
        identity_lock: "Match her 3-panel character sheet exactly.",
      },
      outfit_details: { look: t.outfit, fit: "form-fitting, tailored", branding: "none" },
      skin_effects: {
        texture: "visible pores, fine baby hairs, natural colour variation",
        finish: t.style.finish,
        details: t.details || "none",
      },
      negatives: `${t.style.avoid}, ${t.style.id === "AI Look" ? "" : "plastic or waxy skin, CGI polish, "}extra fingers, deformed limbs, ${SAFE_NEG}`,
    },
    null,
    2,
  );
}

/* ---------------------------------------------------------- 5. video (15 s) */

export type RefMode = "one" | "two" | "chain";

export function referenceMap(mode: RefMode, a: Model, b?: Model, clip = 2) {
  const A = a.name;
  const B = b?.name ?? "Character B";
  const slots: { slot: string; what: string }[] = [
    {
      slot: "<<<image_1>>>",
      what: mode === "chain" ? `First Frame = the LAST frame of clip ${clip - 1} (same aspect ratio)` : "First Frame (opening keyframe from the storyboard)",
    },
    { slot: "<<<image_2>>>", what: `Character A Sheet — ${A} (3-panel)` },
  ];
  if (mode === "two" || (mode === "chain" && b)) slots.push({ slot: "<<<image_3>>>", what: `Character B Sheet — ${B} (3-panel)` });
  slots.push({ slot: "<<<audio_1>>>", what: `Voice — ${A}'s voice lock reference` });
  return slots;
}

function videoPrompt_(m: Model, opts: { mode: RefMode; partner?: Model; clip?: number; aspect?: string }) {
  const t = traits(m);
  const n = t.niche;
  const partner = opts.mode !== "one" ? opts.partner : undefined;
  const pt = partner ? traits(partner) : undefined;
  const aspect = opts.aspect ?? "9:16";
  const map = referenceMap(opts.mode, m, partner, opts.clip ?? 2);
  const [l1, l2, l3, l4] = n.lines;
  return [
    "Seedance 2.5 / 2.6 · Muse Video 2 — 15-second clip",
    "",
    "REFERENCE MAP (upload in exactly this order, one file per slot):",
    ...map.map((r) => `${r.slot} → ${r.what}`),
    `Voice rule: match ONLY the voice timbre, pitch and pace of <<<audio_1>>> (${t.timbre}). Do NOT speak, repeat or quote any words from the audio sample.`,
    "",
    "GLOBAL RULES:",
    `- One single continuous take. Camera: ${t.style.videoCamera}. No cuts, no scene changes, no slow motion.`,
    `- Look: ${t.photoStyle} — ${t.style.light}.`,
    `- Aspect ratio ${aspect}${opts.mode === "chain" ? ", identical to the previous clip" : ""}.`,
    `- Character A = <<<image_2>>> (${t.name}, fictional ${t.age}). Face, hair, body and outfit stay identical to the sheet for the whole clip.`,
    ...(pt
      ? [`- Character B = <<<image_3>>> (${pt.name}, fictional ${pt.age}). Same identity lock. A and B are adult best friends — friendship framing only.`]
      : []),
    `- Background Extra Separation Rule: any background people are generic, soft and far away, with different hair, outfits and builds from ${pt ? "Character B" : "the lead"}. They never approach, touch, speak or look into the lens, and are never framed like a second lead.`,
    `- Outfit stays on: ${t.outfit}. Tasteful and suggestive, never explicit, no nudity.`,
    "",
    "PART 1 — TIMED SHOT BREAKDOWN:",
    `0–6s (Opening): handheld medium shot in ${t.setting}. ${t.first} is ${t.action}. She notices the camera and says: "${l1}" Camera: slight sway, slow push-in.`,
    `6–11s (Build): she steps closer${pt ? `; ${pt.first} leans into frame laughing` : ""}. She says: "${l2}" Camera: delayed follow-pan as she moves, autofocus briefly hunts then locks on her eyes.`,
    `11–13s (Turn): she turns her shoulder toward the lens with a teasing look and says: "${l3}" Camera: quick micro-jolt, warm lens flare crosses frame.`,
    `13–15s (Resolution / reveal): she holds eye contact, smiles and says: "${l4}" Camera: settles, gentle pull-back to reveal the full look and ${n.light}.`,
    "",
    "PART 2 — EFFECTS LIST:",
    "- Handheld sway (natural breathing movement)",
    "- Delayed follow-pan (operator reacts a beat late)",
    "- Micro-jolts (small bumps from footsteps)",
    "- Autofocus hunt (brief soft-to-sharp on her eyes)",
    "- Motion blur on quick turns",
    "- Warm lens flare from the main light source",
    "",
    "PART 3 — EFFECT DENSITY BY TIME:",
    "0–6s: LOW (sway only)",
    "6–11s: MEDIUM (sway + follow-pan + one autofocus hunt)",
    "11–13s: HIGH (micro-jolt + motion blur + lens flare)",
    "13–15s: LOW (camera settles for the reveal)",
    "",
    "PART 4 — MOTION FLOW:",
    `Opening (notice the camera) → Build (closer, playful) → Resolution / reveal (eye contact, full look). End on a clean, steady frame${opts.mode === "chain" ? " — it becomes <<<image_1>>> of the next clip" : " so it can open the next clip"}.`,
  ].join("\n");
}

/* --------------------------------------------- pipeline: voice + storyboard */

function voiceScript_(m: Model) {
  const t = traits(m);
  return `Hi, I'm ${t.first}. This is my voice reference — read slowly, in one take, in a quiet room. I like long dinners, slow mornings and people who make me laugh. Let's keep this between us.`;
}

function voiceLockText_(m: Model) {
  const t = traits(m);
  return [
    `Voice: ${t.voiceName} — ${t.timbre}.`,
    "Make a 10–15 second clean reference (no music, no echo) by reading the script below, or by generating it in your voice tool. Save it as audio_1.",
    "",
    `Script: "${voiceScript(m)}"`,
    "",
    "The video model copies the SOUND of this file, never its words.",
  ].join("\n");
}

function storyboardPrompt_(m: Model, aspect = "9:16") {
  const t = traits(m);
  const n = t.niche;
  return [
    `4-panel storyboard sheet (2×2 grid), each panel ${aspect}, simple numbered panels, photoreal frames.`,
    `Character: ${look(t)}. Outfit: ${t.outfit}. Setting: ${t.setting}, ${n.light}.`,
    `Panel 1 (0–6s): medium handheld shot, she is ${t.action}, noticing the camera.`,
    "Panel 2 (6–11s): she steps closer, playful smile, camera following a beat late.",
    "Panel 3 (11–13s): shoulder turn toward the lens, teasing look, warm lens flare.",
    "Panel 4 (13–15s): steady eye contact, slight pull-back revealing the full look.",
    `Negative: ${SAFE_NEG}.`,
    "",
    "OPENING FIRST-FRAME KEYFRAME (single image, becomes <<<image_1>>>):",
    `Photoreal ${aspect} frame, ${t.photoStyle} style: ${t.style.camera}, ${t.style.lens}, ${t.style.light}. ${look(t)}, wearing ${t.outfit}, ${t.action} in ${t.setting}. ${t.style.framing}. ${t.style.finish}. Negative: ${t.style.avoid}, ${SAFE_NEG}.`,
  ].join("\n");
}

export const CHAIN_STEPS = [
  "Export the LAST frame of the finished clip as a still (same resolution).",
  "Upload it as <<<image_1>>> of the next clip — it replaces the First Frame.",
  "Keep <<<image_2>>> (and <<<image_3>>>) and <<<audio_1>>> exactly the same files.",
  "Keep the identical aspect ratio. Never switch 9:16 ↔ 16:9 mid-series.",
  "Write the next 15-second prompt so its 0–6s opening continues the motion of the last frame.",
];

/* ------------------------------------------------------- monetization kit */

function monetizationKit_(m: Model) {
  const t = traits(m);
  const n = t.niche;
  const x = [
    ...n.xHooks.map((h) => `${h} (AI-generated)`),
    `${t.first} here. New set drops tonight — vote for the one you want first. (AI-generated)`,
    `If you only follow one ${n.name.split(" ")[0].toLowerCase()} account this week, make it mine 😉 Link in bio. (AI-generated)`,
  ];
  const reddit = [...n.reddit.map((r) => `[AI] ${r}`), `[AI] ${t.first}: which look should I post next?`, `[AI] My ${t.photoStyle.toLowerCase()} set — honest opinions?`];
  const sub = n.sub;
  const ladder = [
    { rung: "Subscription", price: `$${sub.toFixed(2)}/mo`, what: `Wall access: 3–4 posts a week of ${n.name.toLowerCase()} sets, stories and polls.` },
    { rung: "Bundle", price: `$${(sub * 2.5).toFixed(2)} / 3 months`, what: "Offer at 15% off for retention; mention it in the welcome DM." },
    { rung: "PPV 1 · Entry", price: "$4.99", what: n.ppv[0] },
    { rung: "PPV 2 · Core", price: "$9.99", what: n.ppv[1] },
    { rung: "PPV 3 · Story", price: "$14.99", what: n.ppv[2] },
    { rung: "PPV 4 · Premium", price: "$24.99", what: n.ppv[3] },
  ];
  const welcome = `Hey, I'm ${t.first} 💋 You're in. I post ${n.name.toLowerCase()} sets every week, and I read every message. Tell me which look you want next. (I'm a fictional AI-generated persona.)`;
  return { x, reddit, ladder, welcome };
}

/* ------------------------- gender-correct wording for every finished prompt */

export function sheetPrompt(m: Model) {
  return forGender(sheetPrompt_(m), isMale(m));
}

export function candidPrompt(m: Model) {
  return forGender(candidPrompt_(m), isMale(m));
}

export function prosePrompt(m: Model, aspect = "3:4") {
  return forGender(prosePrompt_(m, aspect), isMale(m));
}

export function jsonPrompt(m: Model, aspect = "3:4") {
  return forGender(jsonPrompt_(m, aspect), isMale(m));
}

export function videoPrompt(m: Model, opts: { mode: RefMode; partner?: Model; clip?: number; aspect?: string }) {
  return forGender(videoPrompt_(m, opts), isMale(m));
}

export function voiceScript(m: Model) {
  return forGender(voiceScript_(m), isMale(m));
}

export function voiceLockText(m: Model) {
  return forGender(voiceLockText_(m), isMale(m));
}

export function storyboardPrompt(m: Model, aspect = "9:16") {
  return forGender(storyboardPrompt_(m, aspect), isMale(m));
}

export function monetizationKit(m: Model) {
  const k = monetizationKit_(m);
  const g = (x: string) => forGender(x, isMale(m));
  return { x: k.x.map(g), reddit: k.reddit.map(g), ladder: k.ladder.map((r) => ({ ...r, what: g(r.what) })), welcome: g(k.welcome) };
}
