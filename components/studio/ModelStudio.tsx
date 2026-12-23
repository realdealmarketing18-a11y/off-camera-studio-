"use client";

import { Camera, Check, Pencil, Play, Shuffle, Sparkles, Square, User } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { BUST_SIZES, ETHNICITIES, EYE_COLORS, FACIAL_HAIR, HAIR_COLORS, HAIR_STYLES, HIP_BUILDS, MALE_HAIR_STYLES, MALE_VOICES, NICHES, PERSONALITIES, SKIN_TONES, VOICES, ethnicityFor, fitHair, fitVoice } from "@/lib/catalog";
import {
  BODY_CARDS,
  MALE_BODY_CARDS,
  MALE_NAME_SUGGESTIONS,
  MODEL_KINDS,
  kindOf,
  ETHNICITY_TONES,
  HAIR_STYLE_HINTS,
  MALE_HAIR_STYLE_HINTS,
  NAME_SUGGESTIONS,
  OUTFIT_VIBES,
  PRO_MAX_AGE,
  PRO_MIN_AGE,
  lockProAge,
  voiceScript,
} from "@/lib/pro";
import { adultAgePhrase } from "@/lib/age";
import { previewVoice, stopVoice } from "@/lib/voice";
import { emptyDraft } from "@/lib/seed";
import { MALE_NICHES, fitNiche } from "@/lib/maleNiches";
import { PORTRAIT_LOOKS, feet, heightOf, measurements, type PortraitLook } from "@/lib/modelLook";
import { STORY_TEMPLATES, getStoryTemplate } from "@/lib/storyTemplates";
import { LOOK_ROWS_READY, OLD_LOOKS } from "@/lib/looksReady";
import type { Model } from "@/lib/types";
import { ChevronBar } from "./ChevronBar";
import { checkApi } from "./HiggsfieldPanel";
import { PortraitPicker } from "./PortraitPicker";
import { Chip, GhostButton, SectionBlock, TextInput, VoltButton } from "./ui";

/** One photo per look, all of the same example woman or man, in public/looks. */
const LOOK_FILES: Record<string, string> = {
  "Jet Black": "jet-black", "Espresso Brown": "espresso", Chestnut: "chestnut", "Honey Blonde": "honey", "Platinum Blonde": "platinum", "Copper Red": "copper", "Split-Dye / Streaks": "split", "Pastel Pink": "pink",
  Braided: "braided", Long: "long", Bangs: "bangs", Ponytail: "ponytail", Short: "short", Buns: "buns", Wavy: "wavy", Curly: "curly", "Messy Bun": "messy", "Brown with Highlights": "highlights", "Blonde, Dark Roots": "roots", "Silver": "silver", "Pastel Blue": "blue", "Cherry Red": "red", "Lavender Purple": "purple", "Emerald Green": "green", "Buzz Cut": "buzz", "Textured Crop": "crop", "Slicked Back": "slick",
  "Curvy Hourglass": "hourglass", "Slim-Thick": "slim-thick", "Bold Voluptuous": "voluptuous", "Athletic Curvy": "athletic-curvy", "Athletic Sculpted": "sculpted", "Plus-Size Curvy": "plus", Athletic: "athletic", Muscular: "muscular", Lean: "lean",
  "Dark Brown": "dark-brown", "Warm Brown": "warm-brown", "Amber / Hazel": "hazel", Green: "green", Blue: "blue", Violet: "violet", Grey: "grey",
};
const BUST_FILES: Record<string, string> = { Small: "small", "Natural Medium": "medium", Full: "large", "Very Full": "xl" };
const HIP_FILES: Record<string, string> = { Slim: "slim", Athletic: "athletic", Curvy: "medium", "Bold Hourglass": "large" };
const FACE_FILES: Record<string, string> = { "Clean-Shaven": "shaven", "Light Stubble": "light", "Heavy Stubble": "heavy", "Short Beard": "short", "Full Beard": "full", Goatee: "goatee", Mustache: "mustache" };
const NICHE_FILES: Record<string, string> = {
  "Editorial Lingerie & Stockings": "lingerie", "Tiny Bikinis & Coastal Rocks": "bikini", "Fitted Gym Rompers (Mid-Squat)": "gym", "Backless Satin & Penthouse": "satin", "Festival & After-Hours": "festival", "Luxury Resort & Yacht": "yacht",
  "After-Hours Gym & Iron": "gym", "Grey Sweats & Morning Loft": "loft", "Surf Break & Sunrise": "surf", "Rooftop Bar & Tailored Suit": "suit", "Open Shirt & Penthouse Night": "penthouse", "Mountain Cabin & Firepit": "cabin",
};
const VIBE_FILES: Record<string, string> = { "Satin & Silk Night-Out": "satin", "Sporty Chic": "sporty", "Coastal Resort": "coastal", "Lace Lingerie Editorial": "lace", "Streetwear Glam": "street" };
const lowerFiles = (list: readonly string[]) => Object.fromEntries(list.filter((x) => x !== "Custom").map((x) => [x, x.toLowerCase()]));
/** Every kind of choice and the photo file for each option. */
const PHOTO_FILES = {
  style: LOOK_FILES, color: LOOK_FILES, eyes: LOOK_FILES, body: LOOK_FILES, face: FACE_FILES, bust: BUST_FILES, hips: HIP_FILES,
  niche: NICHE_FILES, vibe: VIBE_FILES, mood: lowerFiles(PERSONALITIES), eth: lowerFiles(ETHNICITIES),
};
const lookPhoto = (kind: keyof typeof PHOTO_FILES, male: boolean, item: string) => {
  const files = PHOTO_FILES[kind] as Record<string, string>;
  const file = files[item];
  if (!file) return null;
  // A row changes to its new photos only when all of them exist, so it never mixes two looks or shows an empty picture.
  const who = male ? "m" : "w";
  if (LOOK_ROWS_READY.includes(`${who}2-${kind}`)) return `looks/${who}2-${kind}-${file}.jpg`;
  const old = `${who}-${kind}-${file}`;
  return OLD_LOOKS.includes(old) ? `looks/${old}.jpg` : null;
};

type Draft = ReturnType<typeof emptyDraft>;

/** A suggested name nobody on the roster has yet. */
const freeName = (taken: string[], male: boolean) => {
  const all: readonly string[] = male ? MALE_NAME_SUGGESTIONS : NAME_SUGGESTIONS;
  const free = all.filter((n) => !taken.includes(n));
  return (free.length ? free : all)[Math.floor(Math.random() * (free.length || all.length))];
};

/** Everything that makes her look like herself. */
const LOOK_KEYS = [
  "age", "gender", "photoStyle", "ethnicity", "customEthnicity", "skinTone", "customSkinTone", "hairStyle", "customHairStyle", "hairColor", "customHairColor", "eyeColor", "customEyeColor",
  "bodyType", "customBodyType", "heightIn", "bustSize", "customBustSize", "hipBuild", "customHipBuild", "facialHair", "customFacialHair", "customFaceDetails", "customPhysicalDetails",
] as const satisfies readonly (keyof Draft)[];

/** Which typed boxes each card replaces. The cut and colour of her hair are often typed together, so either card clears both. */
const TYPED_FOR: Record<string, (keyof Draft)[]> = {
  ethnicity: ["customEthnicity"], skinTone: ["customSkinTone"], hairStyle: ["customHairStyle", "customHairColor"], hairColor: ["customHairColor", "customHairStyle"], eyeColor: ["customEyeColor"],
  bodyType: ["customBodyType", "customPhysicalDetails"], bustSize: ["customBustSize", "customPhysicalDetails"], hipBuild: ["customHipBuild", "customPhysicalDetails"],
  facialHair: ["customFacialHair"], voice: ["customVoice"], personality: ["customPersonality"], niche: ["customNiche"], outfitVibe: ["customOutfitVibe"],
};

/** The starter story picked in step 5, created when the model is saved. */
export interface SaveResult {
  id?: string;
  /** Title of the starter story it created, if any. */
  story?: string;
}

export interface StarterPick {
  templateId: string;
  partnerId?: string;
}

/** A tappable visual card. */
function Card({ active, onClick, children, className = "" }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border text-left transition-colors ${
        active ? "border-ink bg-tint" : "border-line bg-card hover:border-muted"
      } ${className}`}
    >
      <span
        className={`absolute right-2.5 top-2.5 z-10 h-3.5 w-3.5 rounded-full border ${
          active ? "border-ink bg-ink ring-2 ring-page" : "border-muted bg-card/90"
        }`}
      />
      {children}
    </button>
  );
}

const LOOK_GRID = "grid grid-cols-3 gap-2 sm:grid-cols-5";

/** A row of photo cards that swipes sideways, with a small Custom button in the corner. */
function SwipeRow({ title, name, custom, onCustom, children }: { title: string; name: string; custom: boolean; onCustom: () => void; children: ReactNode }) {
  return (
    <section className="studio-card space-y-3 p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
        <button type="button" aria-pressed={custom} onClick={onCustom} className={`flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${custom ? "border-ink bg-ink text-page" : "border-line bg-page"}`}>
          <Pencil size={14} /> Custom
        </button>
      </div>
      <div className="hide-scroll -mx-4 grid snap-x auto-cols-[30%] grid-flow-col gap-2 overflow-x-auto px-4 py-1 md:auto-cols-[150px]" data-looks={name}>
        {children}
      </div>
    </section>
  );
}

/** One-line names for the photo cards. The full name is still what goes in the prompts. */
const SHORT_LABELS: Record<string, string> = {
  "Jet Black": "Black", "Espresso Brown": "Espresso", "Honey Blonde": "Honey", "Platinum Blonde": "Platinum", "Copper Red": "Ginger", "Split-Dye / Streaks": "Split-dye", "Pastel Pink": "Pink",
  "Brown with Highlights": "Highlights", "Blonde, Dark Roots": "Dark roots", "Pastel Blue": "Blue", "Cherry Red": "Red", "Lavender Purple": "Purple", "Emerald Green": "Green",
  "Fringe / bangs": "Bangs", "Long & sleek": "Long", "Long braids": "Braided", "High ponytail": "Ponytail", "Bob / lob": "Short", "Beach waves": "Wavy",
  "Editorial Lingerie & Stockings": "Lace & blazer", "Tiny Bikinis & Coastal Rocks": "Beach", "Fitted Gym Rompers (Mid-Squat)": "Gym", "Backless Satin & Penthouse": "Penthouse", "Festival & After-Hours": "Festival", "Luxury Resort & Yacht": "Yacht",
  "After-Hours Gym & Iron": "Gym", "Grey Sweats & Morning Loft": "Morning loft", "Surf Break & Sunrise": "Surf", "Rooftop Bar & Tailored Suit": "Rooftop suit", "Open Shirt & Penthouse Night": "Penthouse", "Mountain Cabin & Firepit": "Cabin",
  "Satin & Silk Night-Out": "Satin night", "Coastal Resort": "Coastal", "Lace Lingerie Editorial": "Lace & silk", "Streetwear Glam": "Streetwear",
  "Curvy Hourglass": "Hourglass", "Athletic Sculpted": "Sculpted", "Athletic Curvy": "Fit & curvy",
};

/** A look shown on a model: the photo fills the card with its name on top. "Custom" is a full-width bar. */
function LookCard({ photo, label, active, onClick, wide, tall, hex, below, className = "" }: { photo: string | null; below?: boolean; label: string; active: boolean; onClick: () => void; wide?: boolean; tall?: boolean; hex?: string; className?: string }) {
  const ring = active ? "border-ink ring-2 ring-ink" : "border-line";
  if (label === "Custom") {
    return (
      <button type="button" aria-pressed={active} onClick={onClick} className={`col-span-full flex min-h-14 items-center justify-center gap-2.5 rounded-2xl border-2 bg-page text-sm font-semibold ${ring}`}>
        <span className="grid h-8 w-8 place-items-center rounded-full border border-dashed border-accent text-accent"><Pencil size={14} /></span>
        Describe your own
      </button>
    );
  }
  if (!photo && !hex) {
    return (
      <button type="button" aria-pressed={active} onClick={onClick} className={`flex min-h-14 items-center justify-center rounded-2xl border-2 px-2 text-center text-sm font-semibold ${active ? "border-ink bg-ink text-page" : "border-line bg-page"} ${className}`}>
        {label}
      </button>
    );
  }
  // Size photos keep the label underneath, so it never covers the part being shown.
  if (below && photo) {
    return (
      <button type="button" aria-pressed={active} onClick={onClick} className={`relative block w-full overflow-hidden rounded-2xl border-2 bg-white ${ring} ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" loading="lazy" className={`${tall ? "aspect-[10/13]" : "aspect-square"} w-full object-cover`} />
        <span className="block py-1.5 text-center text-[13px] font-semibold leading-4">{SHORT_LABELS[label] ?? label}</span>
        {active ? <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink text-page"><Check size={14} /></span> : null}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`relative block w-full overflow-hidden rounded-2xl border-2 bg-white text-left ${wide ? "aspect-[2/1]" : tall ? "aspect-[10/13]" : "aspect-square"} ${ring} ${className}`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0" style={{ background: hex }} />
      )}
      <span className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 pb-1.5 ${wide ? "pt-3" : "pt-6"} text-[13px] font-semibold leading-4 text-white`}>{SHORT_LABELS[label] ?? label}</span>
      {active ? <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink text-page"><Check size={14} /></span> : null}
    </button>
  );
}

/** A colour dot with its name underneath. */
function Dot({ hex, label, active, onClick }: { hex: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} aria-label={label} onClick={onClick} className="flex w-[64px] flex-col items-center gap-1.5">
      <span
        className={`h-10 w-10 rounded-full border-2 ${active ? "border-ink ring-2 ring-ink/40" : "border-line"}`}
        style={{ background: label === "Custom" ? "conic-gradient(#E9A7BC,#D4A75A,#4B7B54,#4C82B5,#765CA8,#E9A7BC)" : hex }}
      />
      <span className={`text-center text-[10px] leading-3 ${active ? "text-accent" : "text-muted"}`}>{label}</span>
    </button>
  );
}

function StepTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{hint}</p>
    </div>
  );
}

function draftFromModel(model: Model | null): Draft {
  if (!model) return emptyDraft();
  return {
    name: model.name,
    age: model.age,
    style: model.style,
    gender: model.gender,
    engine: model.engine,
    ethnicity: model.ethnicity,
    customEthnicity: model.customEthnicity,
    skinTone: model.skinTone,
    customSkinTone: model.customSkinTone,
    hairStyle: model.hairStyle,
    customHairStyle: model.customHairStyle,
    hairColor: model.hairColor,
    customHairColor: model.customHairColor,
    eyeColor: model.eyeColor,
    customEyeColor: model.customEyeColor,
    bodyType: model.bodyType,
    customBodyType: model.customBodyType,
    heightIn: model.heightIn,
    bustSize: model.bustSize,
    customBustSize: model.customBustSize,
    hipBuild: model.hipBuild,
    customHipBuild: model.customHipBuild,
    customPhysicalDetails: model.customPhysicalDetails,
    customFaceDetails: model.customFaceDetails,
    facialHair: model.facialHair ?? "Light Stubble",
    customFacialHair: model.customFacialHair ?? "",
    voice: model.voice,
    customVoice: model.customVoice,
    personality: model.personality,
    customPersonality: model.customPersonality,
    occupation: model.occupation,
    customOccupation: model.customOccupation,
    relationship: model.relationship,
    customRelationship: model.customRelationship,
    hobby: model.hobby,
    customHobby: model.customHobby,
    niche: model.niche,
    customNiche: model.customNiche,
    bio: model.bio,
    portraitUrl: model.portraitUrl,
    tags: model.tags,
    categories: model.categories,
    masterRefPath: model.masterRefPath,
    photoStyle: model.photoStyle ?? "Realistic Editorial",
    outfitVibe: model.outfitVibe ?? "Niche default",
    customOutfitVibe: model.customOutfitVibe ?? "",
  };
}

export function ModelStudio({
  model,
  models,
  step,
  onStep,
  onSave,
  onRefresh,
  toast,
  hub,
}: {
  model: Model | null;
  /** The whole roster, to pick a partner for a two-person starter story. */
  models: Model[];
  step: number;
  onStep: (step: number) => void;
  /** Resolves to the saved id and the title of a starter story it created, if any. */
  onSave: (draft: Draft, id?: string, starter?: StarterPick) => Promise<SaveResult>;
  /** Reloads the roster. */
  onRefresh: () => Promise<void>;
  toast: (message: string) => void;
  /** step 6: pipeline + backed prompts */
  hub: ReactNode;
}) {
  const [draft, setDraft] = useState<Draft>(draftFromModel(model));
  const [speaking, setSpeaking] = useState("");
  const [starterId, setStarterId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [hfConnected, setHfConnected] = useState(false);
  // On by default for a model with no portrait yet: Save sends her master portrait to Higgsfield.
  const [autoPortrait, setAutoPortrait] = useState(true);
  const [portraitLook, setPortraitLook] = useState<PortraitLook>("editorial");
  const starter = getStoryTemplate(starterId);
  const partners = models.filter((other) => other.id !== model?.id);

  useEffect(() => {
    setDraft(draftFromModel(model));
  }, [model]);

  // A different model was opened: its starter pick starts empty.
  useEffect(() => {
    setStarterId("");
    setPartnerId("");
  }, [model?.id]);

  useEffect(() => {
    void checkApi().then(setHfConnected);
  }, []);

  const kind = kindOf(draft);
  const male = kind === "male";
  const her = male ? "his" : "her";
  const sized = { ...draft, id: model?.id };

  function pickKind(next: (typeof MODEL_KINDS)[number]["id"]) {
    const maleBodies: string[] = MALE_BODY_CARDS.map((c) => c.id);
    const toMale = next === "male";
    // Switching between a man and a woman: her voice, hair and photo don't carry over to him (or back).
    const swapped = (draft.gender === "Male") !== toMale;
    const fit = {
      voice: fitVoice(draft.voice, toMale),
      hairStyle: fitHair(draft.hairStyle, toMale),
      niche: fitNiche(draft.niche, toMale, NICHES),
      // Her name and her own typed details (lips, hair, figure) are about her, so they go too.
      ...(swapped
        ? { name: "", portraitUrl: "", masterRefPath: "", customFaceDetails: "", customPhysicalDetails: "", heightIn: undefined, ...(draft.hairStyle === "Custom" ? { hairStyle: toMale ? "Short" : "Long", customHairStyle: "" } : {}), ...(draft.hairColor === "Custom" ? { hairColor: "Espresso Brown", customHairColor: "" } : {}), ...(draft.niche === "Custom" ? { customNiche: "" } : {}) }
        : {}),
    };
    if (toMale) {
      patch({ ...fit, gender: "Male", photoStyle: "Realistic Editorial", bodyType: maleBodies.includes(draft.bodyType) ? draft.bodyType : "Athletic", outfitVibe: "Niche default" }, true);
    } else {
      patch({
        ...fit,
        gender: "Female",
        photoStyle: next === "ai" ? "AI Look" : "Realistic Editorial",
        bodyType: maleBodies.includes(draft.bodyType) ? "Curvy Hourglass" : draft.bodyType,
      }, true);
    }
  }

  const sendPortrait = hfConnected && autoPortrait && !draft.portraitUrl;

  async function generatePortraits(modelId: string): Promise<boolean> {
    const response = await fetch("/api/higgsfield/portrait", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId, look: portraitLook }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      toast(data.error || "Higgsfield didn't take the portrait job");
      return false;
    }
    await onRefresh();
    return true;
  }

  useEffect(() => () => stopVoice(), []);

  function patch(partial: Partial<Draft>, keepTyped = false) {
    setDraft((current) => {
      const next: Draft = { ...current, ...partial };
      if (keepTyped) return next;
      // Typed words beat the cards in every prompt, so tapping a card has to clear the words it replaces.
      for (const [key, typed] of Object.entries(TYPED_FOR)) {
        const value = partial[key as keyof Draft];
        if (value === undefined || value === "Custom") continue;
        for (const field of typed) if (!(field in partial)) (next as unknown as Record<string, string>)[field] = "";
      }
      if (partial.eyeColor && !("customFaceDetails" in partial))
        next.customFaceDetails = current.customFaceDetails.split(",").filter((bit) => !/\beyes?\b/i.test(bit)).join(",").trim();
      return next;
    });
  }

  function clean(d: Draft): Draft {
    // Wizard models are always adults aged 23–45: a woman (realistic or AI look) or a man.
    const isMan = d.gender === "Male";
    return {
      ...d,
      age: lockProAge(d.age),
      gender: isMan ? "Male" : "Female",
      style: d.style === "Anime" ? "Anime" : "Realistic",
      voice: fitVoice(d.voice, isMan),
      hairStyle: fitHair(d.hairStyle, isMan),
      niche: fitNiche(d.niche, isMan, NICHES),
    };
  }

  // A locked model keeps her look. Changing it here builds a new model instead of saving over her.
  const saved = draftFromModel(model);
  const buildingNew = Boolean(model?.locked) && LOOK_KEYS.some((key) => (draft[key] ?? "") !== (saved[key] ?? ""));

  /** What to save and where: over the open model, or as a new one without the old one's name and pictures. */
  function saveTarget(): [Draft, string | undefined] {
    if (!buildingNew) return [clean(draft), model?.id];
    // Her photo and the typed notes about her face and figure are hers alone, unless they were changed here.
    const fresh = {
      ...(draft.portraitUrl === saved.portraitUrl ? { portraitUrl: "", masterRefPath: "" } : {}),
      ...(draft.customFaceDetails === saved.customFaceDetails ? { customFaceDetails: "" } : {}),
      ...(draft.customPhysicalDetails === saved.customPhysicalDetails ? { customPhysicalDetails: "" } : {}),
    };
    const name = !draft.name.trim() || draft.name === saved.name ? freeName(models.map((m) => m.name), male) : draft.name;
    return [clean({ ...draft, ...fresh, name, bio: draft.bio === saved.bio ? "" : draft.bio }), undefined];
  }

  async function persistDraft(finished: boolean): Promise<string | undefined> {
    // The new model is saved once, at the end. Until then her choices stay on this screen.
    if (!model || (buildingNew && !finished)) return;
    const [next, id] = saveTarget();
    const result = await onSave(next, id);
    if (!id) toast(`${next.name} saved as a new model`);
    return result.id;
  }

  async function goToStep(next: number) {
    if (next === 6 && !draft.name.trim()) {
      toast("Name the model first");
      onStep(5);
      return;
    }
    await persistDraft(next === 6);
    onStep(next);
  }

  /** Plays a sample of one voice. Tapping the one that is playing stops it; tapping another switches to it. */
  async function playVoice(voice: string) {
    stopVoice();
    if (speaking === voice) {
      setSpeaking("");
      return;
    }
    setSpeaking(voice);
    try {
      const first = draft.name.trim().split(" ")[0] || "your model";
      await previewVoice(voice, voiceScript({ ...(model as Model), ...draft, voice, name: first } as Model), male);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Voice preview failed");
    } finally {
      setSpeaking((now) => (now === voice ? "" : now));
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="display hidden text-5xl leading-none lg:block">Create your model</h1>
      <ChevronBar step={step} onChange={(next) => void goToStep(next)} />
      {buildingNew ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-tint p-3 text-sm" data-building-new>
          <p className="text-ink">You&apos;re building a new model. {saved.name.split(" ")[0] || "The open one"} won&apos;t be changed.</p>
          <button type="button" className="shrink-0 text-xs font-semibold underline" onClick={() => setDraft(saved)}>Undo</button>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <StepTitle title="Model type" hint="Pick what you're making. It sets the look of every prompt." />
          <div className="grid gap-2 md:grid-cols-3 md:gap-3">
            {MODEL_KINDS.map((item) => {
              const Icon = item.id === "ai" ? Sparkles : item.id === "male" ? User : Camera;
              const on = kind === item.id;
              const spec =
                item.id === "ai"
                  ? ["Plastic-smooth skin, no pores", "Glossy sheen, heavy glam", "Dramatic glow, ultra-sharp"]
                  : item.id === "male"
                    ? ["Adult man, 23–45", "Warm lamp light, city bokeh", "Real camera, real skin"]
                    : ["Real light: window or lamps", "Real camera: 35–50mm, soft bokeh", "Real skin: pores, no shine"];
              return (
                <Card key={item.id} active={on} onClick={() => pickKind(item.id)} className="flex gap-3 p-3 md:flex-col">
                  <div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl bg-card md:w-full">
                    {
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.id === "ai" ? "examples/ai-look.jpg" : item.id === "male" ? "examples/male.jpg" : "examples/realistic.jpg"}
                        alt={`${item.label} example`}
                        className="h-full w-full object-cover object-top"
                      />
                    }
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-on-photo">
                      Example
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${on ? "bg-ink text-page" : "bg-tint text-accent"}`}>
                      <Icon size={16} />
                    </span>
                    <p className="text-base font-semibold leading-5">{item.label}</p>
                  </div>
                  <p className="mt-1.5 text-xs leading-4 text-muted">{item.hint}</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                    {spec.map((x) => (
                      <li key={x} className="rounded-full border border-line px-2 py-0.5 text-soft">
                        {x}
                      </li>
                    ))}
                  </ul>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-5">
          <StepTitle title="Model & Ethnicity" hint={`Tap the model that looks closest to ${her} ethnicity. The skin tone follows, and you can fine-tune it below.`} />
          <div className={LOOK_GRID} data-looks="ethnicity">
            {ETHNICITIES.map((item) => {
              const tone = ETHNICITY_TONES[item];
              return (
                <LookCard
                  key={item}
                  tall
                  photo={lookPhoto("eth", male, item)}
                  hex={tone?.hex}
                  label={ethnicityFor(item, male)}
                  active={draft.ethnicity === item}
                  onClick={() => patch(tone && tone.skin !== "Custom" ? { ethnicity: item, skinTone: tone.skin } : { ethnicity: item })}
                />
              );
            })}
          </div>
          {draft.ethnicity === "Custom" ? (
            <TextInput placeholder={`Describe ${her} ethnicity`} value={draft.customEthnicity} onChange={(e) => patch({ customEthnicity: e.target.value })} />
          ) : null}
          <SectionBlock title="Skin tone">
            <div className="flex flex-wrap gap-1">
              {SKIN_TONES.map((tone) => (
                <Dot key={tone.label} hex={tone.hex} label={tone.label} active={draft.skinTone === tone.label} onClick={() => patch({ skinTone: tone.label })} />
              ))}
            </div>
            {draft.skinTone === "Custom" ? (
              <TextInput placeholder={`Describe ${her} skin tone`} value={draft.customSkinTone} onChange={(e) => patch({ customSkinTone: e.target.value })} />
            ) : null}
          </SectionBlock>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-5">
          <StepTitle title="Face & Hair" hint={male ? "Tap the look you want for him. These are example faces; his own comes from your choices." : "Tap the look you want for her. These are example faces; her own comes from your choices."} />
          <SectionBlock title="Hair style">
            <div className={LOOK_GRID} data-looks="style">
              {(male ? MALE_HAIR_STYLES : HAIR_STYLES).map((item) => (
                <LookCard key={item} below photo={lookPhoto("style", male, item)} label={item === "Custom" ? item : (male ? MALE_HAIR_STYLE_HINTS : HAIR_STYLE_HINTS)[item]} active={fitHair(draft.hairStyle, male) === item} onClick={() => patch({ hairStyle: item })} />
              ))}
            </div>
            {draft.hairStyle === "Custom" ? (
              <TextInput placeholder={`Describe ${her} hair style`} value={draft.customHairStyle} onChange={(e) => patch({ customHairStyle: e.target.value })} />
            ) : null}
          </SectionBlock>
          {male ? (
            <SectionBlock title="Facial hair">
              <div className={LOOK_GRID} data-looks="face">
                {Object.keys(FACIAL_HAIR).map((item) => (
                  <LookCard key={item} below photo={lookPhoto("face", male, item)} label={item} active={(draft.facialHair || "Light Stubble") === item} onClick={() => patch({ facialHair: item })} />
                ))}
              </div>
              {draft.facialHair === "Custom" ? (
                <TextInput placeholder="Describe his facial hair" value={draft.customFacialHair ?? ""} onChange={(e) => patch({ customFacialHair: e.target.value })} />
              ) : null}
            </SectionBlock>
          ) : null}
          <SectionBlock title="Hair colour">
            <div className={LOOK_GRID} data-looks="color">
              {HAIR_COLORS.map((item) => (
                <LookCard key={item.label} photo={lookPhoto("color", male, item.label)} label={item.label} hex={item.hex} active={draft.hairColor === item.label} onClick={() => patch({ hairColor: item.label })} />
              ))}
            </div>
            {draft.hairColor === "Custom" ? (
              <TextInput placeholder={`Describe ${her} hair colour`} value={draft.customHairColor} onChange={(e) => patch({ customHairColor: e.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Eye colour">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-looks="eyes">
              {EYE_COLORS.map((item) => (
                <LookCard key={item.label} wide photo={lookPhoto("eyes", male, item.label)} label={item.label} hex={item.hex} active={draft.eyeColor === item.label} onClick={() => patch({ eyeColor: item.label })} />
              ))}
            </div>
            {draft.eyeColor === "Custom" ? (
              <TextInput placeholder={`Describe ${her} eye colour`} value={draft.customEyeColor} onChange={(e) => patch({ customEyeColor: e.target.value })} />
            ) : null}
          </SectionBlock>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-5">
          <StepTitle title="Body & Silhouette" hint={`Every model is a fictional adult ${male ? "man" : "woman"}, ${PRO_MIN_AGE}–${PRO_MAX_AGE}.`} />
          <SwipeRow title="Body type" name="body" custom={draft.bodyType === "Custom"} onCustom={() => patch({ bodyType: "Custom" })}>
            {(male ? MALE_BODY_CARDS : BODY_CARDS).map((item) => (
              <LookCard
                key={item.id}
                tall
                below
                photo={lookPhoto("body", male, item.id)}
                label={"label" in item ? item.label : item.id}
                active={draft.bodyType === item.id}
                onClick={() => patch({ bodyType: item.id, ...("bustSize" in item ? { bustSize: item.bustSize, hipBuild: item.hipBuild } : {}) })}
              />
            ))}
          </SwipeRow>
          {draft.bodyType === "Custom" ? <TextInput placeholder={`Describe ${her} body`} value={draft.customBodyType} onChange={(e) => patch({ customBodyType: e.target.value })} /> : null}
          {male ? null : (
            <>
              <SwipeRow title="Breast size" name="bust" custom={draft.bustSize === "Custom"} onCustom={() => patch({ bustSize: "Custom" })}>
                {BUST_SIZES.filter((item) => item !== "Custom").map((item) => (
                  <LookCard key={item} tall below photo={lookPhoto("bust", male, item)} label={item === "Natural Medium" ? "Medium" : item === "Full" ? "Large" : item === "Very Full" ? "XL" : item} active={draft.bustSize === item} onClick={() => patch({ bustSize: item })} />
                ))}
              </SwipeRow>
              {draft.bustSize === "Custom" ? <TextInput placeholder="Describe her breast size" value={draft.customBustSize} onChange={(e) => patch({ customBustSize: e.target.value })} /> : null}
              <SwipeRow title="Butt size" name="hips" custom={draft.hipBuild === "Custom"} onCustom={() => patch({ hipBuild: "Custom" })}>
                {HIP_BUILDS.filter((item) => item !== "Custom").map((item) => (
                  <LookCard key={item} tall below photo={lookPhoto("hips", male, item)} label={item === "Slim" ? "Skinny" : item === "Curvy" ? "Medium" : item === "Bold Hourglass" ? "Large" : item} active={draft.hipBuild === item} onClick={() => patch({ hipBuild: item })} />
                ))}
              </SwipeRow>
              {draft.hipBuild === "Custom" ? <TextInput placeholder="Describe her butt size" value={draft.customHipBuild} onChange={(e) => patch({ customHipBuild: e.target.value })} /> : null}
            </>
          )}
          <SectionBlock title="Height and measurements" hint={`These go into every prompt, so ${her} body stays the same.`}>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Shorter" className="h-11 w-11 rounded-xl border border-line disabled:opacity-30" disabled={heightOf(sized) <= (male ? 66 : 62)} onClick={() => patch({ heightIn: heightOf(sized) - 1 })}>
                −
              </button>
              <div className="display flex-1 text-center text-4xl">{feet(heightOf(sized))}</div>
              <button type="button" aria-label="Taller" className="h-11 w-11 rounded-xl border border-line disabled:opacity-30" disabled={heightOf(sized) >= (male ? 78 : 74)} onClick={() => patch({ heightIn: heightOf(sized) + 1 })}>
                +
              </button>
            </div>
            <p className="text-center text-sm font-semibold text-ink" data-measurements>{measurements(sized)}</p>
          </SectionBlock>
          <SectionBlock title={`Age · ${PRO_MIN_AGE}–${PRO_MAX_AGE}`}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Younger"
                className="h-11 w-11 rounded-xl border border-line disabled:opacity-30"
                disabled={lockProAge(draft.age) <= PRO_MIN_AGE}
                onClick={() => patch({ age: lockProAge(draft.age - 1) })}
              >
                −
              </button>
              <div className="flex-1 text-center">
                <div className="display text-4xl">{lockProAge(draft.age)}</div>
                <div className="text-xs text-muted">{adultAgePhrase(draft.age, male ? "Male" : "Female")}</div>
              </div>
              <button
                type="button"
                aria-label="Older"
                className="h-11 w-11 rounded-xl border border-line disabled:opacity-30"
                disabled={lockProAge(draft.age) >= PRO_MAX_AGE}
                onClick={() => patch({ age: lockProAge(draft.age + 1) })}
              >
                +
              </button>
            </div>
          </SectionBlock>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="space-y-5">
          <StepTitle title="Voice & Personality" hint={`Name, niche and vibe — then listen to ${her} voice.`} />
          <SectionBlock title="Name">
            <div className="flex gap-2">
              <TextInput value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder={male ? "His name" : "Her name"} />
              <GhostButton
                aria-label="Suggest a name"
                onClick={() => {
                  const options = (male ? MALE_NAME_SUGGESTIONS : NAME_SUGGESTIONS).filter((n) => n !== draft.name);
                  patch({ name: options[Math.floor(Math.random() * options.length)] });
                }}
              >
                <Shuffle size={16} />
              </GhostButton>
            </div>
          </SectionBlock>
          <SwipeRow title="Niche" name="niche" custom={draft.niche === "Custom"} onCustom={() => patch({ niche: "Custom" })}>
            {(male ? MALE_NICHES : NICHES).filter((item) => item !== "Custom").map((item) => (
              <LookCard key={item} tall photo={lookPhoto("niche", male, item)} label={item} active={fitNiche(draft.niche, male, NICHES) === item} onClick={() => patch({ niche: item })} />
            ))}
          </SwipeRow>
          {draft.niche === "Custom" ? <TextInput placeholder={male ? "His niche" : "Her niche"} value={draft.customNiche} onChange={(e) => patch({ customNiche: e.target.value })} /> : null}
          <SwipeRow title="Personality" name="mood" custom={draft.personality === "Custom"} onCustom={() => patch({ personality: "Custom" })}>
            {PERSONALITIES.filter((item) => item !== "Custom").map((item) => (
              <LookCard key={item} photo={lookPhoto("mood", male, item)} label={item} active={draft.personality === item} onClick={() => patch({ personality: item })} />
            ))}
          </SwipeRow>
          {draft.personality === "Custom" ? (
            <TextInput placeholder={male ? "His personality" : "Her personality"} value={draft.customPersonality} onChange={(e) => patch({ customPersonality: e.target.value })} />
          ) : null}
          <SwipeRow title="Outfit vibe" name="vibe" custom={draft.outfitVibe === "Custom"} onCustom={() => patch({ outfitVibe: "Custom" })}>
            {OUTFIT_VIBES.filter((v) => v !== "Custom" && (!male || v === "Niche default")).map((item) => (
              <LookCard
                key={item}
                tall
                photo={item === "Niche default" ? lookPhoto("niche", male, fitNiche(draft.niche, male, NICHES)) : lookPhoto("vibe", male, item)}
                label={item === "Niche default" ? `Match ${her} niche` : item}
                active={(draft.outfitVibe || "Niche default") === item}
                onClick={() => patch({ outfitVibe: item })}
              />
            ))}
          </SwipeRow>
          {draft.outfitVibe === "Custom" ? (
            <TextInput placeholder={`Describe ${her} outfit`} value={draft.customOutfitVibe ?? ""} onChange={(e) => patch({ customOutfitVibe: e.target.value })} />
          ) : null}
          <SectionBlock title="Voice" hint="Tap a voice to hear it.">
            <div className="grid grid-cols-2 gap-2" data-looks="voice">
              {(male ? MALE_VOICES : VOICES).filter((item) => item !== "Custom").map((item) => {
                const on = fitVoice(draft.voice, male) === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      patch({ voice: item });
                      void playVoice(item);
                    }}
                    className={`flex min-h-[72px] items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left ${on ? "border-ink bg-ink text-page" : "border-line bg-page"}`}
                  >
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${on ? "bg-page text-ink" : "bg-ink text-page"}`}>{speaking === item ? <Square size={13} /> : <Play size={13} />}</span>
                    <span className="min-w-0 text-sm font-semibold leading-4">{item}</span>
                  </button>
                );
              })}
              <LookCard photo={null} label="Custom" active={draft.voice === "Custom"} onClick={() => patch({ voice: "Custom" })} />
            </div>
            {draft.voice === "Custom" ? <TextInput placeholder={`Describe ${her} voice`} value={draft.customVoice} onChange={(e) => patch({ customVoice: e.target.value })} /> : null}
          </SectionBlock>
          <SectionBlock title="Starter story · created when you save the model">
            <div className={LOOK_GRID} data-looks="story">
              {STORY_TEMPLATES.map((template) => (
                <LookCard key={template.id} tall photo={lookPhoto("niche", male, male ? "After-Hours Gym & Iron" : "Fitted Gym Rompers (Mid-Squat)")} label={template.title} active={starterId === template.id} onClick={() => setStarterId(template.id)} />
              ))}
              <LookCard photo={null} label="No story" active={!starter} onClick={() => setStarterId("")} />
            </div>
            {starter ? (
              <div className="space-y-3">
                <p className="text-sm leading-6 text-soft">{starter.summary}</p>
                <p className="text-sm text-muted">
                  {draft.name.trim() || "This model"}: {starter.leadRole}
                </p>
                {starter.duo ? (
                  <div>
                    <p className="mb-2 text-sm text-muted">Partner model: {starter.partnerRole}</p>
                    {partners.length ? (
                      <div className="flex flex-wrap gap-2">
                        {partners.map((other) => (
                          <Chip key={other.id} label={other.name} active={partnerId === other.id} onClick={() => setPartnerId(other.id)} />
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-danger">Add a second model to the roster first.</p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}
          </SectionBlock>
          {hfConnected ? (
            <SectionBlock title="Portrait · made in Higgsfield">
              <div className="flex flex-wrap gap-2">
                {PORTRAIT_LOOKS.map((option) => (
                  <Chip key={option.id} label={option.label} active={portraitLook === option.id} onClick={() => setPortraitLook(option.id)} />
                ))}
              </div>
              <p className="text-xs leading-5 text-muted">
                {PORTRAIT_LOOKS.find((option) => option.id === portraitLook)?.note}
                {draft.style === "Anime" && portraitLook === "candid" ? " Anime models always use the editorial format." : ""}
              </p>
              <label className="flex items-start gap-3 text-sm leading-6 text-soft">
                <input type="checkbox" className="mt-1.5" checked={autoPortrait} onChange={(event) => setAutoPortrait(event.target.checked)} />
                <span>
                  When I save, send {her} portrait to Higgsfield: 4 options, built from every choice above. Uses Higgsfield
                  credits. {draft.portraitUrl ? "Skipped while a portrait is attached." : ""}
                </span>
              </label>
              {model ? (
                <GhostButton
                  onClick={async () => {
                    const id = await persistDraft(true);
                    if (id && (await generatePortraits(id))) toast("Sent to Higgsfield · 4 portraits on the way");
                  }}
                >
                  Generate 4 portraits now
                </GhostButton>
              ) : null}
            </SectionBlock>
          ) : null}
          <SectionBlock title={hfConnected ? "Or upload a portrait" : "Portrait (optional)"} hint={`Upload ${her} best photo — it becomes ${her} cover and reference.`}>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="block w-full min-w-0 max-w-full text-sm"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.append("file", file);
                const response = await fetch("/api/upload", { method: "POST", body: form });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                  toast(data.error || "Upload failed");
                  return;
                }
                patch({ portraitUrl: data.url, masterRefPath: data.url });
                toast("Portrait attached");
              }}
            />
            {draft.portraitUrl ? (
              <div className="flex items-center gap-3">
                <img src={draft.portraitUrl} alt="" className="h-16 w-12 rounded-lg object-cover object-top" />
                <GhostButton onClick={() => patch({ portraitUrl: "", masterRefPath: "" })}>Remove photo</GhostButton>
              </div>
            ) : null}
          </SectionBlock>
        </div>
      ) : null}

      {step === 6 ? hub : null}

      {model?.portraitJob && step >= 5 ? (
        <PortraitPicker
          model={model}
          onChanged={onRefresh}
          onRegenerate={async () => {
            if (await generatePortraits(model.id)) toast("Sent to Higgsfield · 4 new portraits on the way");
          }}
          toast={toast}
        />
      ) : null}

      <div className="sticky bottom-[calc(61px+env(safe-area-inset-bottom))] z-30 -mx-4 flex gap-2 border-t border-line bg-page px-4 py-3 lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border">
        {step > 1 ? (
          <GhostButton onClick={() => void goToStep(step - 1)}>← Back</GhostButton>
        ) : null}
        {step < 6 ? (
          <VoltButton onClick={() => void goToStep(step + 1)}>{step === 5 ? "Save & open pipeline →" : "Next →"}</VoltButton>
        ) : (
          <VoltButton
            onClick={async () => {
              if (!draft.name.trim()) {
                toast("Name the model first");
                onStep(5);
                return;
              }
              if (starter?.duo && !partnerId) {
                toast("Pick a partner model for the starter story");
                onStep(5);
                return;
              }
              const [next, id] = saveTarget();
              const result = await onSave(
                next,
                id,
                starter ? { templateId: starter.id, partnerId: partnerId || undefined } : undefined,
              );
              const busy = model?.portraitJob?.requests.some((r) => !["completed", "failed", "nsfw", "canceled"].includes(r.status));
              const sent = sendPortrait && result.id && !busy ? await generatePortraits(result.id) : false;
              toast(
                ["Model saved", result.story ? `story “${result.story}” created` : "", sent ? "4 portraits generating in Higgsfield" : ""]
                  .filter(Boolean)
                  .join(" · "),
              );
            }}
          >
            {sendPortrait ? "Save model & generate portraits" : "Save model"}
          </VoltButton>
        )}
      </div>
    </div>
  );
}
