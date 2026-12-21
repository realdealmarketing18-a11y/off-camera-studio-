export type StyleKind = "Realistic" | "Anime";
export type GenderKind = "Female" | "Male" | "Non-binary" | "Trans";
export type EngineKind =
  | "SaladCloud · Z-Image-Turbo"
  | "Higgsfield · Nano Banana Pro"
  | "ComfyUI · Custom LoRA";
export type AspectRatio = "3:4" | "9:16" | "16:9";
export type ExploreCategory =
  | "All"
  | "Stories"
  | "Packs"
  | "Duo"
  | "Beach & Bikini"
  | "Gym"
  | "Luxury"
  | "Nightlife"
  | "Women"
  | "Editorial";

export type DiscoverFilter =
  | "ALL TALENT"
  | "WOMEN"
  | "LUXURY"
  | "GYM"
  | "NIGHTLIFE"
  | "DUO"
  | "EDITORIAL";

export interface Model {
  id: string;
  locked: boolean;
  name: string;
  age: number;
  style: StyleKind;
  gender: GenderKind;
  engine: EngineKind;
  ethnicity: string;
  customEthnicity: string;
  skinTone: string;
  customSkinTone: string;
  hairStyle: string;
  customHairStyle: string;
  hairColor: string;
  customHairColor: string;
  eyeColor: string;
  customEyeColor: string;
  bodyType: string;
  customBodyType: string;
  bustSize: string;
  customBustSize: string;
  hipBuild: string;
  customHipBuild: string;
  customPhysicalDetails: string;
  customFaceDetails: string;
  voice: string;
  customVoice: string;
  personality: string;
  customPersonality: string;
  occupation: string;
  customOccupation: string;
  relationship: string;
  customRelationship: string;
  hobby: string;
  customHobby: string;
  niche: string;
  customNiche: string;
  bio: string;
  portraitUrl: string;
  tags: string[];
  categories: ExploreCategory[];
  masterRefPath: string;
  /** wizard step 1: Realistic Editorial / Candid iPhone / Glamour Film */
  photoStyle?: string;
  outfitVibe?: string;
  customOutfitVibe?: string;
  /** Pipeline tab gates, saved per model */
  pipeline?: PipelineState;
  createdAt: string;
  updatedAt: string;
}

export interface PipelineState {
  voiceLock: boolean;
  sheet: boolean;
  storyboard: boolean;
  mode: "one" | "two" | "chain";
  partnerId?: string;
  clip?: number;
}

export interface StoryPart {
  title: string;
  channel: string;
  copy: string;
  poll?: string[];
  photoSequence?: string[];
  price?: string;
}

export interface StoryArc {
  id: string;
  title: string;
  modelIds: string[];
  duo: boolean;
  hook: string;
  draftPrice: string;
  parts: [StoryPart, StoryPart, StoryPart];
  /** set when the Story Engine wrote it */
  premiseId?: string;
  heat?: string;
  pov?: string;
  /** cover photo chosen for this story (else her portrait) */
  coverUrl?: string;
  /** Higgsfield renders of the PPV frames */
  renders?: { index: number; jobId: string; status: string; url?: string; error?: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface GpuSettings {
  endpointUrl: string;
  workflow: string;
  notes: string;
}

export interface Campaign {
  id: string;
  title: string;
  kind: "UGC" | "Branded Content";
  modelIds: string[];
  brief: string;
  deliverables: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StudioStore {
  models: Model[];
  stories: StoryArc[];
  campaigns: Campaign[];
  gpu: GpuSettings;
  /** Imported Higgsfield presets; null/absent means use the built-in library. */
  presets?: unknown[] | null;
}

export type ModelDraft = Omit<Model, "id" | "locked" | "createdAt" | "updatedAt">;
