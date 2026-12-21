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
  createdAt: string;
  updatedAt: string;
}

/** One photo frame sent to Higgsfield. `url` is set once the finished image is saved in the studio. */
export interface FrameImage {
  status: "queued" | "in_progress" | "completed" | "failed" | "nsfw" | "canceled";
  requestId: string;
  model: string;
  url?: string;
  error?: string;
  startedAt: string;
}

export interface StoryPart {
  title: string;
  channel: string;
  copy: string;
  poll?: string[];
  photoSequence?: string[];
  /** Same order as photoSequence; empty slots are frames not generated yet. */
  frameImages?: (FrameImage | null)[];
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
}

export type ModelDraft = Omit<Model, "id" | "locked" | "createdAt" | "updatedAt">;
