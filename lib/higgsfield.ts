// Higgsfield, through the viewer's own Higgsfield connector in Claude (the `mcp`
// page capability). No API key lives in the app: calls run with the viewer's
// Higgsfield login, and each one spends their Higgsfield credits.
//
// Only the iPhone / Claude build has this. On the Vercel build `available()` is
// false and the app offers "Copy prompt" for pasting into higgsfield.ai instead.

import { resolveVal } from "./catalog";
import { adultAgeShort } from "./age";
import type { Model } from "./types";

const SERVER = "Higgsfield";

type Mcp = {
  callTool(server: string, tool: string, input: unknown): Promise<{ payload?: unknown; content?: { type: string; text?: string }[] }>;
};

let mcpPromise: Promise<Mcp | null> | null = null;

function getMcp(): Promise<Mcp | null> {
  if (typeof window === "undefined" || !window.claude?.use) return Promise.resolve(null);
  mcpPromise ??= window.claude.use("mcp").then((m) => (m as Mcp) ?? null).catch(() => null);
  return mcpPromise;
}

export async function available() {
  return Boolean(await getMcp());
}

/** A tool answer as JSON: the payload, or the first JSON text block. */
function read(result: { payload?: unknown; content?: { type: string; text?: string }[] }): unknown {
  if (result.payload && typeof result.payload === "object") return result.payload;
  for (const block of result.content ?? []) {
    if (block.type !== "text" || !block.text) continue;
    try {
      return JSON.parse(block.text);
    } catch {
      /* not JSON */
    }
  }
  return result.payload ?? null;
}

/** Turn a rejected call into one plain sentence for the toast / panel. */
export function explain(error: unknown): string {
  const e = error as { code?: string; message?: string };
  if (e?.code === "server_not_connected") return "Higgsfield isn't connected to your Claude account. Connect it in Claude → Settings → Connectors.";
  if (e?.code === "approval_required" || e?.code === "not_granted") return "Allow the app to use Higgsfield when Claude asks, then try again.";
  const text = String(e?.message || error || "Higgsfield didn't answer.");
  if (/credit|balance|insufficient|plan|upgrade/i.test(text)) return "Not enough Higgsfield credits. Top up at higgsfield.ai, then try again.";
  return text.length > 220 ? `${text.slice(0, 220)}…` : text;
}

async function call(tool: string, input: unknown) {
  const mcp = await getMcp();
  if (!mcp) throw { code: "unavailable", message: "Higgsfield works in the iPhone app (inside Claude)." };
  return read(await mcp.callTool(SERVER, tool, input));
}

export async function balance(): Promise<{ credits: number; plan: string }> {
  const data = (await call("balance", {})) as { credits?: number; subscription_plan_type?: string };
  return { credits: Number(data?.credits ?? 0), plan: String(data?.subscription_plan_type ?? "unknown") };
}

/** Every object anywhere in `data` that carries a job_id. */
function jobObjects(data: unknown, out: Record<string, unknown>[] = []) {
  if (Array.isArray(data)) data.forEach((d) => jobObjects(d, out));
  else if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.job_id === "string" || (typeof obj.id === "string" && "status" in obj)) out.push(obj);
    Object.values(obj).forEach((v) => jobObjects(v, out));
  }
  return out;
}

function firstUrl(data: unknown): string | undefined {
  if (typeof data === "string") return /^https:\/\//.test(data) ? data : undefined;
  if (Array.isArray(data)) {
    for (const d of data) {
      const u = firstUrl(d);
      if (u) return u;
    }
  } else if (data && typeof data === "object") {
    for (const v of Object.values(data as Record<string, unknown>)) {
      const u = firstUrl(v);
      if (u) return u;
    }
  }
  return undefined;
}

export interface RenderJob {
  index: number;
  jobId: string;
  status: string;
  url?: string;
  error?: string;
}

/** Submit one image per prompt (max 12). Spends credits. */
export async function submit(prompts: string[]): Promise<RenderJob[]> {
  const requests = prompts.slice(0, 12).map((prompt, index) => ({
    index,
    params: { prompt, model: "auto", use_case: "portrait_fashion", aspect_ratio: "4:5", count: 1 },
  }));
  const data = await call("generate_image_batch", {
    requests,
    context: "Render the photo frames of a fictional adult persona's story arc.",
  });
  const jobs = jobObjects(data)
    .map((j) => ({
      index: Number(j.index ?? 0),
      jobId: String(j.job_id ?? j.id ?? ""),
      status: String(j.status ?? "queued"),
      error: typeof j.error === "string" ? j.error : undefined,
    }))
    .filter((j) => j.jobId);
  if (!jobs.length) {
    const text = JSON.stringify(data ?? "").slice(0, 300);
    throw { message: /unlim/i.test(text) ? "Higgsfield wants to know which balance to use — open Higgsfield and pick credits, then retry." : `Higgsfield didn't start any jobs. ${text}` };
  }
  return jobs;
}

const DONE = /complet|succe|fail|nsfw|ip_detected|cancel|error/i;

/** Wait up to ~15 s; returns updated jobs and whether they're all finished. */
export async function wait(jobs: RenderJob[]): Promise<{ jobs: RenderJob[]; done: boolean; again: number }> {
  const data = (await call("jobs_wait", {
    jobs: jobs.map((j) => ({ index: j.index, job_id: j.jobId })),
    timeout_seconds: 15,
  })) as { all_terminal?: boolean; poll_after_seconds?: number } | null;
  const seen = jobObjects(data);
  const next = jobs.map((job) => {
    const hit = seen.find((s) => (s.job_id ?? s.id) === job.jobId) ?? seen.find((s) => Number(s.index) === job.index);
    if (!hit) return job;
    return {
      ...job,
      status: String(hit.status ?? job.status),
      url: firstUrl(hit.results ?? hit.result ?? hit.urls ?? hit.url ?? hit) ?? job.url,
      error: typeof hit.error === "string" ? hit.error : job.error,
    };
  });
  const done = data?.all_terminal ?? next.every((j) => DONE.test(j.status));
  return { jobs: next, done, again: Math.min(10, Math.max(1, Number(data?.poll_after_seconds ?? 2))) };
}

/** Text prompt for one story frame, built from her look. Suggestive, never explicit. */
export function framePrompt(model: Model | undefined, frame: string) {
  const beat = frame.replace(/^Frame \d+ · /, "");
  if (!model) return `${beat}. Fictional adult woman, photorealistic editorial photo, tasteful and suggestive, no nudity, no text or logos.`;
  const look = [
    `${adultAgeShort(model.age)} ${resolveVal(model.ethnicity, model.customEthnicity)} woman`,
    `${resolveVal(model.hairColor, model.customHairColor)} ${resolveVal(model.hairStyle, model.customHairStyle)} hair`,
    `${resolveVal(model.eyeColor, model.customEyeColor)}`,
    `${resolveVal(model.bodyType, model.customBodyType).toLowerCase()} figure`,
    model.customFaceDetails.trim(),
    model.customPhysicalDetails.trim(),
  ]
    .filter(Boolean)
    .join(", ");
  const anime = model.style === "Anime";
  return [
    anime ? "High-detail anime illustration." : "Hyper-photorealistic editorial photo, full-frame camera, 85mm, shallow depth of field, natural skin texture.",
    `Scene: ${beat}.`,
    `Her: ${model.name}, a fictional clearly adult ${look}. Keep her face and hair consistent with her character.`,
    "Mood: flirty, confident, looking at camera. Tasteful and suggestive, fully clothed or in lingerie-style fashion, no nudity, nothing explicit.",
    "Avoid: text, logos, watermarks, teen or youthful features, school uniforms, extra fingers.",
  ].join(" ");
}
