// Server-side Higgsfield API client. Never import this from a component: it reads the API key.
//
// Contract (docs.higgsfield.ai, read 2026-12-21):
//   submit  POST https://api.higgsfield.ai/<endpoint-id>   → { request_id, status, status_url, cancel_url }
//   status  GET  https://api.higgsfield.ai/requests/<id>/status → status queued|in_progress|completed|failed|nsfw|canceled,
//           completed carries images[].url (kept by Higgsfield for 7 days, so we copy it into our own storage)
//   upload  POST https://api.higgsfield.ai/files/generate-upload-url {content_type} → { upload_url, upload_headers, public_url }
//   auth    Authorization: Key <the complete credential copied from Higgsfield, as-is>
// Failed and nsfw requests are not charged.

import { randomUUID } from "crypto";
import { adultAgePhrase } from "./age";
import { resolveVal } from "./catalog";
import { loadSecret, saveSecret, saveUpload } from "./storage";
import type { FrameImage, Model, StoryArc } from "./types";

// HIGGSFIELD_API_BASE exists only to point local tests at a stand-in server; production leaves it unset.
const API = process.env.HIGGSFIELD_API_BASE || "https://api.higgsfield.ai";

export interface HiggsfieldModelOption {
  id: string;
  label: string;
  note: string;
  /** Endpoint ID from the model's API page. */
  endpoint: string;
  /** How many reference photos it takes (0 = text only). */
  maxRefs: number;
  /** Prompt length limit, if the model has one. */
  maxPrompt?: number;
  body: (prompt: string, refs: string[], aspect: string) => Record<string, unknown>;
}

export const NEGATIVES =
  "nudity, explicit content, teen or youthful features, school uniform, cartoon, low resolution, text, logos, watermarks, extra fingers, deformed limbs, plastic airbrushed skin";

export const HIGGSFIELD_MODELS: HiggsfieldModelOption[] = [
  {
    id: "qwen-image-3-edit",
    label: "Qwen Image 3 · with face references",
    note: "Sends each model's portrait as a reference, so faces stay the same across frames. Best for story sets.",
    endpoint: "alibaba/qwen-image-3/edit",
    maxRefs: 3,
    body: (prompt, refs, aspect) => ({
      prompt,
      image_urls: refs,
      resolution: "2k",
      aspect_ratio: aspect,
      negative_prompt: NEGATIVES,
    }),
  },
  {
    id: "soul-2",
    label: "Higgsfield Soul 2 · text only",
    note: "Higgsfield's own portrait and fashion look. No face reference, so faces can change between frames.",
    endpoint: "higgsfield-ai/soul/v2/standard",
    maxRefs: 0,
    body: (prompt, _refs, aspect) => ({ prompt, aspect_ratio: aspect, resolution: "1080p" }),
  },
  {
    id: "z-image-turbo",
    label: "Z-Image Turbo · text only, fastest",
    note: "Quick drafts. No face reference, and prompts are cut to 800 characters.",
    endpoint: "z-image/turbo",
    maxRefs: 0,
    maxPrompt: 800,
    body: (prompt, _refs, aspect) => ({ prompt, aspect_ratio: aspect, resolution: "2k" }),
  },
];

export const CUSTOM_MODEL_ID = "custom";

export interface HiggsfieldSettings {
  apiKey: string;
  model: string;
  /** Endpoint ID copied from a model's API page, used when model is "custom". */
  customEndpoint: string;
  /** Send the portraits to the custom model as image_urls, the field Higgsfield's image-edit models use. */
  customRefs: boolean;
}

/** What the browser is allowed to see: never the key itself. */
export interface HiggsfieldPublicSettings {
  connected: boolean;
  keyHint: string;
  fromEnvironment: boolean;
  model: string;
  customEndpoint: string;
  customRefs: boolean;
}

const DEFAULTS: HiggsfieldSettings = { apiKey: "", model: HIGGSFIELD_MODELS[0].id, customEndpoint: "", customRefs: false };

export async function loadSettings(): Promise<HiggsfieldSettings & { fromEnvironment: boolean }> {
  const raw = await loadSecret("higgsfield");
  const saved: HiggsfieldSettings = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  const envKey = process.env.HIGGSFIELD_API_KEY?.trim() ?? "";
  return { ...saved, apiKey: saved.apiKey || envKey, fromEnvironment: !saved.apiKey && Boolean(envKey) };
}

export function publicSettings(settings: HiggsfieldSettings & { fromEnvironment: boolean }): HiggsfieldPublicSettings {
  return {
    connected: Boolean(settings.apiKey),
    keyHint: settings.apiKey ? `••••${settings.apiKey.slice(-4)}` : "",
    fromEnvironment: settings.fromEnvironment,
    model: settings.model,
    customEndpoint: settings.customEndpoint,
    customRefs: settings.customRefs,
  };
}

export async function saveSettings(patch: Partial<HiggsfieldSettings>): Promise<HiggsfieldPublicSettings> {
  const raw = await loadSecret("higgsfield");
  const current: HiggsfieldSettings = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  const next: HiggsfieldSettings = {
    apiKey: patch.apiKey !== undefined ? patch.apiKey.trim().replace(/^Key\s+/i, "") : current.apiKey,
    model: patch.model ?? current.model,
    customEndpoint: patch.customEndpoint !== undefined ? patch.customEndpoint.trim().replace(/^\/+|\/+$/g, "") : current.customEndpoint,
    customRefs: patch.customRefs ?? current.customRefs,
  };
  await saveSecret("higgsfield", JSON.stringify(next));
  return publicSettings(await loadSettings());
}

export class HiggsfieldError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function explain(status: number, detail: unknown): string {
  const text = typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : "";
  if (status === 401) return "Higgsfield refused the API key. Paste it again in Settings → Higgsfield.";
  if (status === 403) return "Your Higgsfield balance is too low. Add credits at open.higgsfield.ai.";
  if (status === 404) return "Higgsfield doesn't offer that model to this account. Pick another in Settings.";
  if (status === 423 || status === 503) return "That Higgsfield model is busy or paused right now. Try again in a minute.";
  if (status === 429) return "Too many Higgsfield jobs waiting. Try again in a minute.";
  if (status === 400 || status === 422) return `Higgsfield rejected the request: ${text || "invalid input"}`;
  return `Higgsfield error ${status}${text ? `: ${text}` : ""}`;
}

async function call(apiKey: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${API}/${path.replace(/^\//, "")}`, {
    method,
    headers: {
      Authorization: `Key ${apiKey}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new HiggsfieldError(explain(response.status, (data as { detail?: unknown }).detail), response.status);
  return data as Record<string, unknown>;
}

/** Checks the key without spending anything: a made-up request ID answers 404 for a good key, 401 for a bad one. */
export async function testKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  try {
    await call(apiKey, "GET", `requests/${randomUUID()}/status`);
    return { ok: true, message: "Connected to Higgsfield" };
  } catch (error) {
    if (error instanceof HiggsfieldError && error.status === 404) return { ok: true, message: "Connected to Higgsfield" };
    return { ok: false, message: error instanceof Error ? error.message : "Couldn't reach Higgsfield" };
  }
}

export function resolveModel(settings: HiggsfieldSettings): HiggsfieldModelOption {
  if (settings.model === CUSTOM_MODEL_ID && settings.customEndpoint) {
    // A model picked from the Higgsfield console. Its exact inputs aren't known here, so it gets
    // the fields Higgsfield's image models share; Higgsfield answers 422, shown to you, if it wants others.
    return {
      id: CUSTOM_MODEL_ID,
      label: settings.customEndpoint,
      note: "",
      endpoint: settings.customEndpoint,
      maxRefs: settings.customRefs ? 3 : 0,
      body: (prompt, refs, aspect) => ({ prompt, aspect_ratio: aspect, ...(refs.length ? { image_urls: refs } : {}) }),
    };
  }
  return HIGGSFIELD_MODELS.find((option) => option.id === settings.model) ?? HIGGSFIELD_MODELS[0];
}

function describe(model: Model): string {
  const hair = model.customHairColor.trim() || model.hairColor;
  const style = model.customHairStyle.trim() || model.hairStyle;
  return [
    `${model.name}, ${adultAgePhrase(model.age, model.gender)}`,
    resolveVal(model.ethnicity, model.customEthnicity),
    `${resolveVal(model.skinTone, model.customSkinTone)} skin`,
    `${hair} hair, ${style}`,
    resolveVal(model.eyeColor, model.customEyeColor),
    model.customFaceDetails,
    model.customPhysicalDetails || resolveVal(model.bodyType, model.customBodyType),
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join("; ");
}

/** The prompt for one photo frame of a story. With references, each woman is tied to her reference photo by order. */
export function buildFramePrompt(story: StoryArc, frame: string, cast: Model[], withRefs: boolean, maxLength?: number): string {
  const castLines = cast.map((model, index) =>
    withRefs ? `Woman in reference image ${index + 1}: ${describe(model)}.` : `${describe(model)}.`,
  );
  const lines = [
    `Photorealistic cinematic still from a fictional romance story, "${story.title}". All characters are fictional AI-generated adults. Tasteful, fully clothed, no nudity.`,
    `Scene: ${frame}.`,
    ...castLines,
    withRefs
      ? "Keep each woman's face, hair and build exactly as in her reference image."
      : "Keep each woman's look consistent with the description.",
    "Natural skin texture, warm natural light, shallow depth of field, soft film grain.",
  ];
  const full = lines.join("\n");
  if (!maxLength || full.length <= maxLength) return full;
  // Short prompt for models with a length limit: scene first, then each woman's name, hair and age.
  const short = [
    `Photorealistic cinematic still, fictional adults, tasteful, fully clothed. Scene: ${frame}.`,
    ...cast.map((model) => `${model.name}: ${adultAgePhrase(model.age, model.gender)}, ${model.customHairColor.trim() || model.hairColor} hair.`),
  ].join(" ");
  return short.slice(0, maxLength);
}

/** Copies a reference portrait to Higgsfield's storage, which gives the public URL its models need. */
async function uploadReference(apiKey: string, bytes: ArrayBuffer, contentType: string): Promise<string> {
  const upload = (await call(apiKey, "POST", "files/generate-upload-url", { content_type: contentType })) as {
    upload_url: string;
    upload_headers?: Record<string, string>;
    public_url: string;
  };
  // The signed storage URL takes only the headers Higgsfield returned: never the API key.
  const put = await fetch(upload.upload_url, { method: "PUT", headers: upload.upload_headers ?? { "Content-Type": contentType }, body: bytes });
  if (!put.ok) throw new HiggsfieldError(`Couldn't upload a reference photo to Higgsfield (${put.status})`, put.status);
  return upload.public_url;
}

/** Fetches a model's portrait from this studio. The studio is password-locked, so the server signs in as itself. */
async function fetchPortrait(model: Model, origin: string): Promise<{ bytes: ArrayBuffer; type: string } | null> {
  const ref = model.masterRefPath || model.portraitUrl;
  if (!ref) return null;
  const url = new URL(ref, `${origin}/`);
  if (url.origin !== origin) return null;
  const password = process.env.STUDIO_PASSWORD;
  const response = await fetch(url, {
    headers: password ? { Authorization: `Basic ${Buffer.from(`studio:${password}`).toString("base64")}` } : {},
    cache: "no-store",
  });
  if (!response.ok) return null;
  const type = (response.headers.get("content-type") || "image/png").split(";")[0];
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return null;
  return { bytes: await response.arrayBuffer(), type };
}

export interface StartedFrame {
  image: FrameImage;
  prompt: string;
}

export async function startFrame(story: StoryArc, frameIndex: number, cast: Model[], origin: string): Promise<StartedFrame> {
  const settings = await loadSettings();
  if (!settings.apiKey) throw new HiggsfieldError("Connect your Higgsfield API key in Settings first.", 400);
  const option = resolveModel(settings);
  const frame = story.parts[2]?.photoSequence?.[frameIndex];
  if (!frame) throw new HiggsfieldError("That frame doesn't exist in this story.", 404);
  const aspect = "3:4";

  let refs: string[] = [];
  if (option.maxRefs > 0) {
    const portraits = await Promise.all(cast.slice(0, option.maxRefs).map((model) => fetchPortrait(model, origin)));
    const missing = cast.slice(0, option.maxRefs).filter((_, index) => !portraits[index]);
    if (missing.length) {
      throw new HiggsfieldError(`Add a portrait for ${missing.map((model) => model.name).join(" and ")} first: this model uses portraits as face references.`, 400);
    }
    refs = await Promise.all(portraits.map((portrait) => uploadReference(settings.apiKey, portrait!.bytes, portrait!.type)));
  }

  const prompt = buildFramePrompt(story, frame, cast, refs.length > 0, option.maxPrompt);
  const submitted = await call(settings.apiKey, "POST", option.endpoint, option.body(prompt, refs, aspect), {
    "Idempotency-Key": randomUUID(),
  });
  const requestId = String(submitted.request_id ?? "");
  if (!requestId) throw new HiggsfieldError("Higgsfield accepted the job but returned no request ID.", 502);
  return {
    prompt,
    image: {
      status: (submitted.status as FrameImage["status"]) || "queued",
      requestId,
      model: option.label,
      startedAt: new Date().toISOString(),
    },
  };
}

const TERMINAL = new Set(["completed", "failed", "nsfw", "canceled"]);

/** Checks one frame once. When it's finished, the image is copied into the studio's own storage. */
export async function checkFrame(image: FrameImage, storyId: string, frameIndex: number): Promise<FrameImage> {
  if (TERMINAL.has(image.status)) return image;
  const settings = await loadSettings();
  if (!settings.apiKey) throw new HiggsfieldError("Connect your Higgsfield API key in Settings first.", 400);
  const data = await call(settings.apiKey, "GET", `requests/${image.requestId}/status`);
  const status = String(data.status ?? image.status) as FrameImage["status"];
  if (status === "completed") {
    const source = (data.images as { url?: string }[] | undefined)?.[0]?.url;
    if (!source) return { ...image, status: "failed", error: "Higgsfield finished but sent no image." };
    const download = await fetch(source, { cache: "no-store" });
    if (!download.ok) return { ...image, status: "failed", error: `Couldn't download the finished image (${download.status}).` };
    const type = (download.headers.get("content-type") || "image/png").split(";")[0];
    const ext = type === "image/jpeg" ? "jpg" : type === "image/webp" ? "webp" : "png";
    const name = `gen-${storyId}-${frameIndex + 1}-${Date.now()}.${ext}`;
    await saveUpload(name, Buffer.from(await download.arrayBuffer()), type);
    return { ...image, status, url: `/api/uploads/${name}`, error: undefined };
  }
  if (status === "nsfw") return { ...image, status, error: "Higgsfield's content filter blocked this frame (not charged)." };
  if (status === "failed") return { ...image, status, error: String(data.error ?? "Generation failed (not charged).") };
  return { ...image, status };
}
