import type { AspectRatio, DiscoverFilter, EngineKind, GenderKind, StyleKind } from "./types";

export const STYLES: StyleKind[] = ["Realistic", "Anime"];
export const GENDERS: GenderKind[] = ["Female", "Male", "Non-binary"];
export const ENGINES: EngineKind[] = [
  "SaladCloud · Z-Image-Turbo",
  "Higgsfield · Nano Banana Pro",
  "ComfyUI · Custom LoRA",
];

export const ETHNICITIES = [
  "Asian",
  "Black",
  "White",
  "Latina",
  "Arab",
  "Indian",
  "Japanese",
  "Elf",
  "Alien",
  "Demon",
  "Angel",
  "Custom",
] as const;

export const SKIN_TONES = [
  { label: "Porcelain", hex: "#F6E4D8" },
  { label: "Light Warm", hex: "#EED0B8" },
  { label: "Sun-Kissed Golden", hex: "#DFAF82" },
  { label: "Olive", hex: "#C89F74" },
  { label: "Warm Bronze", hex: "#AE7A4E" },
  { label: "Rich Caramel", hex: "#8B5734" },
  { label: "Deep Espresso", hex: "#4D2C1D" },
  { label: "Custom", hex: "#C5A059" },
] as const;

export const HAIR_STYLES = [
  "Braided",
  "Long",
  "Bangs",
  "Ponytail",
  "Short",
  "Buns",
  "Messy Bun",
  "Wavy",
  "Curly",
  "Custom",
] as const;

export const HAIR_COLORS = [
  { label: "Jet Black", hex: "#17171B" },
  { label: "Espresso Brown", hex: "#3B2418" },
  { label: "Chestnut", hex: "#6F3F28" },
  { label: "Honey Blonde", hex: "#D4A75A" },
  { label: "Platinum Blonde", hex: "#EAE6DC" },
  { label: "Copper Red", hex: "#B54A28" },
  { label: "Split-Dye / Streaks", hex: "#9E6BA8" },
  { label: "Pastel Pink", hex: "#E9A7BC" },
  { label: "Brown with Highlights", hex: "#8A5A33" },
  { label: "Blonde, Dark Roots", hex: "#D9BC82" },
  { label: "Silver", hex: "#B9BCC2" },
  { label: "Pastel Blue", hex: "#8DB9DA" },
  { label: "Cherry Red", hex: "#8E1424" },
  { label: "Lavender Purple", hex: "#A88BC4" },
  { label: "Emerald Green", hex: "#22593A" },
  { label: "Custom", hex: "#C5A059" },
] as const;

export const EYE_COLORS = [
  { label: "Dark Brown", hex: "#3B2314" },
  { label: "Warm Brown", hex: "#6E4222" },
  { label: "Amber / Hazel", hex: "#9B7432" },
  { label: "Green", hex: "#4B7B54" },
  { label: "Blue", hex: "#4C82B5" },
  { label: "Violet", hex: "#765CA8" },
  { label: "Grey", hex: "#7E8994" },
  { label: "Custom", hex: "#C5A059" },
] as const;

export const BODY_TYPES = [
  "Curvy Hourglass",
  "Bold Voluptuous",
  "Athletic Sculpted",
  "Athletic Curvy",
  "Slim-Thick",
  "Plus-Size Curvy",
  "Custom",
] as const;

export const BUST_SIZES = ["Small", "Natural Medium", "Full", "Very Full", "Custom"] as const;
export const HIP_BUILDS = ["Slim", "Athletic", "Curvy", "Bold Hourglass", "Custom"] as const;

export const VOICES = [
  "Sultry",
  "Playful / Bubbly",
  "Posh / Cheeky",
  "Warm / Girl-Next-Door",
  "Cool / Luxurious",
  "Custom",
] as const;

/** Men's voices. "Cool / Luxurious" and "Custom" are shared with the women's list. */
export const MALE_VOICES = ["Deep / Smooth", "Warm / Easygoing", "Confident / Charming", "Cool / Luxurious", "Custom"] as const;

/** Men's hair styles. "Short", "Wavy", "Long" and "Custom" are shared with the women's list. */
export const MALE_HAIR_STYLES = ["Short", "Buzz Cut", "Textured Crop", "Slicked Back", "Wavy", "Long", "Custom"] as const;

/** Men's facial hair, as picker label → prompt wording. */
export const FACIAL_HAIR: Record<string, string> = {
  "Clean-Shaven": "clean-shaven",
  "Light Stubble": "light stubble",
  "Heavy Stubble": "heavy five-o'clock stubble",
  "Short Beard": "a short, neatly trimmed beard",
  "Full Beard": "a full, well-groomed beard",
  Goatee: "a neat goatee",
  Mustache: "a groomed mustache",
  Custom: "",
};

/** Facial hair as prompt wording; empty for women or when nothing is picked. */
export function facialHairText(m: { gender: string; facialHair?: string; customFacialHair?: string }): string {
  if (m.gender !== "Male") return "";
  const pickName = m.facialHair || "Light Stubble";
  if (pickName === "Custom") return (m.customFacialHair ?? "").trim();
  return FACIAL_HAIR[pickName] ?? pickName.toLowerCase();
}

/** A voice that suits the model: a man never keeps a woman's voice, or the other way round. */
export function fitVoice(voice: string, male: boolean): string {
  const list: readonly string[] = male ? MALE_VOICES : VOICES;
  if (list.includes(voice)) return voice;
  return male ? "Warm / Easygoing" : "Warm / Girl-Next-Door";
}

/** A hair style that suits the model. */
export function fitHair(style: string, male: boolean): string {
  const list: readonly string[] = male ? MALE_HAIR_STYLES : HAIR_STYLES;
  if (list.includes(style)) return style;
  return male ? "Short" : "Long";
}

export const PERSONALITIES = [
  "Playful",
  "Flirty",
  "Confident",
  "Teasing",
  "Sweet",
  "Mysterious",
  "Custom",
] as const;

export const OCCUPATIONS = [
  "Editorial Muse",
  "Fitness & Pilates Creator",
  "Luxury Travel Muse",
  "After-Hours DJ",
  "Fashion Model",
  "Swimwear Model",
  "Custom",
] as const;

export const RELATIONSHIPS = [
  "Independent",
  "Best Friend / Travel Partner",
  "Best Friend / Crush",
  "Secret Admirer",
  "Luxury Muse",
  "Custom",
] as const;

export const HOBBIES = [
  "Coastal Styling",
  "Gym & Pilates",
  "Yachts & Travel",
  "Music Festivals",
  "Beach & Coastal",
  "Nightlife & Styling",
  "Custom",
] as const;

export const NICHES = [
  "Editorial Lingerie & Stockings",
  "Tiny Bikinis & Coastal Rocks",
  "Fitted Gym Rompers (Mid-Squat)",
  "Backless Satin & Penthouse",
  "Festival & After-Hours",
  "Luxury Resort & Yacht",
  "Custom",
] as const;

export const DISCOVER_FILTERS: DiscoverFilter[] = [
  "ALL TALENT",
  "WOMEN",
  "LUXURY",
  "GYM",
  "NIGHTLIFE",
  "DUO",
  "EDITORIAL",
];

export const ASPECT_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: "3:4", label: "3:4 · Feed" },
  { value: "9:16", label: "9:16 · Stories" },
  { value: "16:9", label: "16:9 · Wide" },
];

export interface ScenePreset {
  id: string;
  label: string;
  shortDesc: string;
  location: string;
  environment: string;
  time: string;
  atmosphere: string;
  lightingDesc: string;
  lightingType: string;
  lightingSource: string;
  cameraLens: string;
  cameraAngle: string;
  colorGrade: string;
  wardrobe: string;
  topType: string;
  topColor: string;
  bottomType: string;
  bottomColor: string;
  pose: string;
  arms: string;
  jewelry: string;
}

export const SCENES: ScenePreset[] = [
  {
    id: "bikini-rocks",
    label: "Tiny Bikini · Coastal Rocks",
    shortDesc: "Sun-drenched coastal rocks, glistening skin, refined string swimwear",
    location: "Sun-bleached coastal limestone rocks overlooking turquoise ocean swells",
    environment: "Outdoor coastal luxury setting",
    time: "Golden Hour / Late afternoon",
    atmosphere: "Sun-drenched, high-impact summer glamour",
    lightingDesc: "Intense warm Golden Hour sunlight from the side with ocean specular bounce",
    lightingType: "Natural sunlight",
    lightingSource: "Side lighting + rim glow",
    cameraLens: "50mm prime lens",
    cameraAngle: "Slight low angle",
    colorGrade: "Warm golden hour calibration, sun-drenched bronze highlights, deep teal water contrast",
    wardrobe: "Unbranded minimalist metallic-ring string bikini with micro-ribbed texture",
    topType: "Triangle string halter bikini top",
    topColor: "Deep coral or metallic bronze with polished gold rings",
    bottomType: "High-cut tie-side bikini bottom",
    bottomColor: "Matching micro-ribbed fabric, zero logos",
    pose: "Leaning back slightly on sun-warmed coastal rock with arched waist and one knee bent toward camera",
    arms: "One hand braced on the stone behind her, the other resting lightly along her hip",
    jewelry: "Delicate unbranded gold body chain and small hoop earrings",
  },
  {
    id: "gym-romper",
    label: "Fitted Gym Romper · Mid-Squat",
    shortDesc: "Ultra-fitted athletic romper mid-squat in a sunlit luxury studio",
    location: "Sunlit private luxury gym studio with matte black squat rack and tall windows",
    environment: "Indoor high-end fitness studio",
    time: "Bright morning golden sun",
    atmosphere: "High-energy, sculpted, scroll-stopping athletic glamour",
    lightingDesc: "Crisp directional morning sunlight cutting through tall studio windows with warm rim highlights",
    lightingType: "Directional window sunlight",
    lightingSource: "Side-back rim lighting",
    cameraLens: "35mm prime lens",
    cameraAngle: "Dynamic low three-quarter angle",
    colorGrade: "Clean high-contrast editorial tone with warm skin highlights and crisp architectural shadows",
    wardrobe: "Ultra-fitted seamless ribbed athletic romper bodysuit with open back",
    topType: "Halter-neck sculpted athletic romper upper",
    topColor: "Rich terracotta or obsidian matte ribbed stretch fabric",
    bottomType: "High-compression contour fitted romper shorts",
    bottomColor: "Matching seamless matte stretch, zero logos",
    pose: "Dynamic mid-squat action stance inside the rack, torso angled three-quarters, looking back over her shoulder at the lens",
    arms: "Hands gripping the knurled barbell cleanly with natural athletic tension",
    jewelry: "Minimalist stud earrings and thin gold wrist bangle",
  },
  {
    id: "penthouse-satin",
    label: "Penthouse Satin Slip · Golden Hour",
    shortDesc: "Backless liquid satin slip dress by floor-to-ceiling skyline glass",
    location: "High-rise penthouse terrace lounge with floor-to-ceiling glass and city skyline views",
    environment: "Indoor-outdoor luxury penthouse",
    time: "Late golden hour transitioning into twilight",
    atmosphere: "Intimate, opulent, magnetic editorial elegance",
    lightingDesc: "Warm amber sunset pouring across the skyline with soft interior tungsten fill",
    lightingType: "Golden hour sunset + warm tungsten bounce",
    lightingSource: "Side-angled sunset key light",
    cameraLens: "85mm prime portrait lens",
    cameraAngle: "Eye-level slight low tilt",
    colorGrade: "Warm luxury champagne and amber highlights with deep velvet shadows",
    wardrobe: "Unbranded backless liquid silk-satin slip dress with bias-cut drape",
    topType: "Cowl-neck plunging backless satin slip bodice",
    topColor: "Champagne gold or deep crimson liquid satin",
    bottomType: "Form-skimming bias-cut mini slip skirt with subtle side slit",
    bottomColor: "Matching high-sheen silk satin, zero logos",
    pose: "Standing angled beside the glass railing, hip angled, torso turned slightly to reveal the open back while glancing directly into the lens",
    arms: "One hand resting gracefully on the glass ledge, other fingertips grazing her collarbone",
    jewelry: "Fine unbranded drop earrings and two minimalist gold rings",
  },
  {
    id: "flash-nightlife",
    label: "Flash Paparazzi · After-Hours",
    shortDesc: "Candid 35mm direct-flash nightlife shot outside a neon-lit lounge",
    location: "Velvet-rope side street outside an upscale after-hours lounge with blurred city neon",
    environment: "Outdoor urban nightlife",
    time: "Late night / After-hours",
    atmosphere: "Raw, candid, viral paparazzi flash energy",
    lightingDesc: "Crisp on-camera direct flash illuminating dewy skin against moody bokeh neon city lights",
    lightingType: "Direct 35mm camera flash + ambient neon",
    lightingSource: "Front-axis flash",
    cameraLens: "35mm reportage lens",
    cameraAngle: "Candid street-level slight low angle",
    colorGrade: "High-contrast 35mm film flash look with glossy skin speculars and rich night blacks",
    wardrobe: "Unbranded glossy patent-trim cutout mini dress with sheer mesh paneling",
    topType: "Structured cutout halter bodice",
    topColor: "Jet black gloss and sheer mesh with silver ring hardware",
    bottomType: "Sculpted mini skirt with side lace-up accent",
    bottomColor: "Matching jet black, zero logos",
    pose: "Caught mid-stride turning back toward the camera with a teasing smirk and dynamic silhouette",
    arms: "One hand tucking hair behind her ear, other holding a sleek unbranded clutch",
    jewelry: "Bold silver hoop earrings and layered delicate chains",
  },
  {
    id: "yacht-sunset",
    label: "Yacht Deck Halter · Sunset",
    shortDesc: "Teak yacht deck at twilight with warm ocean horizon glow",
    location: "Polished teak deck of a luxury yacht anchored off a glowing twilight coastline",
    environment: "Outdoor marine luxury setting",
    time: "Sunset / Blue-hour edge",
    atmosphere: "Jet-set, breezy, high-status resort allure",
    lightingDesc: "Warm coral sunset horizon backlighting the silhouette with soft deck LED bounce on skin",
    lightingType: "Sunset backlight + warm deck bounce",
    lightingSource: "Back-side golden rim light",
    cameraLens: "50mm prime lens",
    cameraAngle: "Slight low angle framing horizon",
    colorGrade: "Rich coral-gold twilight tones with deep navy sea shadows and glistening skin sheen",
    wardrobe: "Unbranded plunging cutout halter resort look with draped sheer sarong wrap",
    topType: "Deep-V twisted halter cutout top with gold clasp",
    topColor: "Ivory white or emerald resort stretch fabric",
    bottomType: "High-leg sculpted resort cut with sheer tied hip wrap",
    bottomColor: "Matching unbranded luxury resort fabric",
    pose: "Leaning back against the polished chrome deck rail, one leg stepped forward, wind catching fine hair strands",
    arms: "Both hands resting lightly along the chrome rail behind her to accentuate her posture",
    jewelry: "Polished gold cuff bracelet and minimalist unbranded rings",
  },
  {
    id: "lingerie-lamp",
    label: "Lingerie & Stockings · Soft Bedroom Lamp",
    shortDesc: "Warm bedside lamp glow, lace lingerie set and sheer thigh-high stockings",
    location: "Minimalist boutique hotel suite with linen drapery and warm bedside amber lamp",
    environment: "Indoor intimate luxury suite",
    time: "Evening / Warm lamp glow",
    atmosphere: "Soft, editorial boudoir fashion allure",
    lightingDesc: "Warm low-key bedside lamp casting soft golden highlights and gentle sculptural shadows",
    lightingType: "Warm practical tungsten lamp",
    lightingSource: "Soft side key light",
    cameraLens: "85mm prime lens",
    cameraAngle: "Intimate eye-level three-quarter framing",
    colorGrade: "Warm cinematic film tone, soft shadow roll-off, luminous natural skin pores",
    wardrobe: "Unbranded scalloped floral lace lingerie set paired with sheer thigh-high stockings",
    topType: "Structured sheer lace balconette top with satin straps",
    topColor: "Obsidian black or deep wine lace",
    bottomType: "High-waist lace brief with garter straps and sheer stockings",
    bottomColor: "Matching fine lace and matte sheer nylon, zero logos",
    pose: "Seated on the edge of the crisp linen bed, leaning slightly forward with knees angled to highlight her silhouette",
    arms: "One hand resting on the mattress for balance, the other brushing softly along her thigh",
    jewelry: "Delicate minimalist gold pendant and thin rings",
  },
];

export function resolveVal(value: string, custom: string): string {
  if (value === "Custom" && custom.trim()) return custom.trim();
  if (custom.trim() && value !== "Custom") return custom.trim() || value;
  return value === "Custom" ? "Custom signature detail" : value;
}

export function slugify(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "new-ai-model";
}

/** The ethnicity as it should read for him or her: a man is Latino, not Latina. */
export const ethnicityFor = (ethnicity: string, male: boolean) => (male && ethnicity === "Latina" ? "Latino" : ethnicity);
