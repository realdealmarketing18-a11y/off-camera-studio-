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
  /** Height in inches. Empty: 5'7" for a woman, 6'0" for a man. */
  heightIn?: number;
  customHipBuild: string;
  customPhysicalDetails: string;
  customFaceDetails: string;
  /** Men only: clean-shaven, stubble, beard, goatee… */
  facialHair?: string;
  customFacialHair?: string;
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
  /** Master portraits being made in Higgsfield, or the options it made, to pick from. */
  portraitJob?: PortraitJob;
  /** Character sheet: front, back and face in one picture. */
  sheetUrl?: string;
  /** Her one-tap content set (lib/contentPack.ts). The stories themselves are saved as stories. */
  pack?: ContentPack;
  createdAt: string;
  updatedAt: string;
}

export interface PackShot {
  group: string;
  title: string;
  prompt: string;
}

export interface ContentPack {
  tagline: string;
  about: string;
  posts: { title: string; copy: string }[];
  shots: PackShot[];
  storyIds: string[];
  createdAt: string;
}

export interface PipelineState {
  voiceLock: boolean;
  sheet: boolean;
  storyboard: boolean;
  mode: "one" | "two" | "chain";
  partnerId?: string;
  clip?: number;
}

/** One generated photo frame of a story's paid set (part 3), by its position in photoSequence. */
export interface StoryRender {
  index: number;
  jobId: string;
  status: string;
  url?: string;
  error?: string;
  /** "api": the hosted app, with the Higgsfield API key from Settings. "connector": the Claude page, through Claude's Higgsfield connector. */
  source?: "api" | "connector";
  /** Which Higgsfield model made it. */
  model?: string;
  startedAt?: string;
}

export interface StoryPart {
  title: string;
  channel: string;
  copy: string;
  poll?: string[];
  photoSequence?: string[];
  price?: string;
}

/** One 30-second vertical episode of a mini drama. */
export interface DramaEpisode {
  n: number;
  title: string;
  /** Episode 1 is the free teaser; the rest are paid. */
  access: "Free teaser" | "PPV";
  price?: string;
  /** Post caption, AI-disclosed. */
  caption: string;
  /** The full video prompt sent to Higgsfield (editable). */
  prompt: string;
  /** Every spoken line with its time, to burn in as captions at the edit. */
  subtitles?: string[];
  /** Higgsfield video job for this episode. */
  video?: StoryRender;
  /** Plan first: one still keyframe per shot (Nano Banana Pro), fed to the video as references. */
  keyframes?: StoryRender[];
}

export interface MiniDrama {
  episodes: DramaEpisode[];
  /** seconds per episode */
  duration: number;
  resolution: "720p" | "1080p";
  /** The drama's poster (Nano Banana Pro): scene, 3D title, tagline. */
  poster?: StoryRender;
  /** Short looping clips for the poster's corner photos: next = Episode 2, locked = Episode 3 (shown blurred). */
  teasers?: { next?: StoryRender; locked?: StoryRender };
  /** The whole poster as a moving 5s loop (scene punches in, light effect, corner clips inside the frames). Plays as the cover. */
  coverClip?: string;
  /** Higgsfield character-sheet image job per model id, used as the face reference. */
  sheets?: Record<string, StoryRender>;
  createdAt: string;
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
  /** where the story happens and what the lead wears (Story Engine) */
  place?: string;
  outfit?: string;
  /** One plain line under the poster title that sets the story up (else the hook). */
  tagline?: string;
  /** cover photo chosen for this story (else her portrait) */
  coverUrl?: string;
  /** The scene photo the storyboard frames its shots from, when the cover is a poster. */
  sceneUrl?: string;
  /** Where each cast member's face sits in the scene photo (percent of width/height), in modelIds order. */
  coverFaces?: { x: number; y: number }[];
  /** Higgsfield renders of the PPV frames */
  renders?: StoryRender[];
  /** 3-episode vertical video series built from this story. */
  drama?: MiniDrama;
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

/** One portrait run in Higgsfield: one or more requests that together make the options to pick from. */
export interface PortraitJob {
  requests: { id: string; status: string; error?: string }[];
  /** Finished options, copied into the studio's own storage. */
  urls: string[];
  model: string;
  prompt: string;
  startedAt: string;
}
