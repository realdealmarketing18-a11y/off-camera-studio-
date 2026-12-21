"use client";

// Phone build: the original app saved to files on a Node server through /api/* routes.
// This page is hosted as a static Claude artifact, so this module answers those same
// /api/* calls in the browser. Data lives in the artifact's cloud database ("db"),
// uploads go to its asset store ("assets"). If those are unavailable (e.g. a local
// preview), it falls back to this browser's localStorage so the app still works.

import { clampAge } from "./age";
import { slugify } from "./catalog";
import { SEED_GPU, SEED_MODELS, SEED_STORIES } from "./seed";
import type { Campaign, GpuSettings, Model, StoryArc } from "./types";

type Kind = "models" | "stories" | "campaigns";
type Row = { id: string; sortKey?: number } & Record<string, unknown>;

interface Snap {
  exists: boolean;
  data(): Record<string, unknown>;
  id?: string;
}
interface Db {
  collection(path: string): { get(): Promise<{ docs: Snap[] }> };
  doc(path: string): {
    get(): Promise<Snap>;
    set(value: unknown): Promise<void>;
    delete(): Promise<void>;
  };
}
interface Assets {
  upload(blob: Blob): Promise<{ id: string; url: string }>;
}
declare global {
  interface Window {
    claude?: { use(name: string): Promise<unknown> };
  }
}

const LS_KEY = "off-camera-store-v1";

export function fixImg(url: unknown): string {
  if (typeof url !== "string") return "";
  return url.startsWith("/models/") ? url.slice(1) : url;
}

function normalize<T extends Row>(row: T): T {
  if ("portraitUrl" in row) {
    return { ...row, portraitUrl: fixImg(row.portraitUrl), masterRefPath: fixImg(row.masterRefPath) };
  }
  return row;
}

// ---------- backends ----------

interface Backend {
  list(kind: Kind): Promise<Row[]>;
  put(kind: Kind, row: Row): Promise<void>;
  remove(kind: Kind, id: string): Promise<void>;
  getGpu(): Promise<GpuSettings>;
  putGpu(gpu: GpuSettings): Promise<void>;
  getPresets(): Promise<unknown[] | null>;
  putPresets(presets: unknown[] | null): Promise<void>;
  upload(file: File): Promise<string>;
}

function seededLocal() {
  return {
    models: SEED_MODELS.map((m, i) => ({ ...m, sortKey: i })) as unknown as Row[],
    stories: SEED_STORIES.map((s, i) => ({ ...s, sortKey: i })) as unknown as Row[],
    campaigns: [] as Row[],
    gpu: SEED_GPU,
    presets: null as unknown[] | null,
  };
}

function localBackend(): Backend {
  let mem: ReturnType<typeof seededLocal>;
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    mem = raw ? JSON.parse(raw) : seededLocal();
  } catch {
    mem = seededLocal();
  }
  const save = () => {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(mem));
    } catch {
      /* storage full or blocked: keep in memory */
    }
  };
  return {
    async list(kind) {
      return mem[kind];
    },
    async put(kind, row) {
      const i = mem[kind].findIndex((r) => r.id === row.id);
      if (i >= 0) mem[kind][i] = row;
      else mem[kind].push(row);
      save();
    },
    async remove(kind, id) {
      mem[kind] = mem[kind].filter((r) => r.id !== id);
      save();
    },
    async getGpu() {
      return mem.gpu;
    },
    async putGpu(gpu) {
      mem.gpu = gpu;
      save();
    },
    async getPresets() {
      return mem.presets ?? null;
    },
    async putPresets(presets) {
      mem.presets = presets;
      save();
    },
    async upload(file) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
    },
  };
}

function dbBackend(db: Db, assets: Assets | null): Backend {
  return {
    async list(kind) {
      const snap = await db.collection(kind).get();
      return snap.docs.map((d) => ({ ...(d.data() as Row) }));
    },
    async put(kind, row) {
      await db.doc(`${kind}/${row.id}`).set(row);
    },
    async remove(kind, id) {
      await db.doc(`${kind}/${id}`).delete();
    },
    async getGpu() {
      const snap = await db.doc("settings/gpu").get();
      return snap.exists ? ({ ...SEED_GPU, ...(snap.data() as Partial<GpuSettings>) } as GpuSettings) : SEED_GPU;
    },
    async putGpu(gpu) {
      await db.doc("settings/gpu").set(gpu);
    },
    async getPresets() {
      const snap = await db.doc("settings/presets").get();
      const items = snap.exists ? (snap.data() as { items?: unknown[] | null }).items : null;
      return Array.isArray(items) ? items : null;
    },
    async putPresets(presets) {
      await db.doc("settings/presets").set({ items: presets, updatedAt: new Date().toISOString() });
    },
    async upload(file) {
      if (!assets) throw new Error("Uploads need edit access to this page");
      const res = await assets.upload(file);
      return res.url;
    },
  };
}

let backendPromise: Promise<Backend> | null = null;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

function getBackend(): Promise<Backend> {
  if (!backendPromise) {
    backendPromise = (async () => {
      const use = window.claude?.use;
      if (!use) return localBackend();
      const db = (await withTimeout(window.claude!.use("db"), 15000).catch(() => null)) as Db | null;
      if (!db) return localBackend();
      const assets = (await withTimeout(window.claude!.use("assets"), 8000).catch(() => null)) as Assets | null;
      return dbBackend(db, assets);
    })();
  }
  return backendPromise;
}

// serialize writes so read-modify-write stays consistent
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function sorted(kind: Kind): Promise<Row[]> {
  const b = await getBackend();
  const rows = (await b.list(kind)).map(normalize);
  return rows.sort((a, z) => (a.sortKey ?? 0) - (z.sortKey ?? 0));
}

const newKey = () => -Date.now();

// ---------- handlers (mirror the old lib/store.ts) ----------

async function createModel(input: Partial<Model>): Promise<Model> {
  const models = (await sorted("models")) as unknown as Model[];
  const stamp = new Date().toISOString();
  const name = (input.name || "Untitled Persona").trim();
  let id = slugify(name);
  let n = 2;
  while (models.some((m) => m.id === id)) id = `${slugify(name)}-${n++}`;
  const model = {
    ...(SEED_MODELS[0] as Model),
    ...input,
    id,
    locked: false,
    name,
    age: clampAge(Number(input.age ?? 27)),
    portraitUrl: input.portraitUrl || "",
    masterRefPath: input.masterRefPath || input.portraitUrl || "",
    createdAt: stamp,
    updatedAt: stamp,
    sortKey: newKey(),
  };
  await (await getBackend()).put("models", model as unknown as Row);
  return model as Model;
}

async function route(method: string, path: string, body: unknown): Promise<[number, unknown]> {
  const b = await getBackend();
  const parts = path.replace(/^\/api\//, "").split("/").map(decodeURIComponent);
  const [kind, id, extra] = parts;
  const input = (body ?? {}) as Record<string, unknown>;

  if (kind === "higgsfield") {
    return [501, { error: "On this iPhone page, Higgsfield runs through your Claude connector, so no API key is needed here. The key in Settings is for the Vercel site." }];
  }

  if (kind === "upload" && method === "POST") {
    const file = (body as FormData).get("file");
    if (!(file instanceof File)) return [400, { error: "Missing file" }];
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return [400, { error: "Use a JPG, PNG, or WebP portrait" }];
    if (file.size > 8 * 1024 * 1024) return [400, { error: "Portrait must be under 8MB" }];
    try {
      return [200, { url: await b.upload(file) }];
    } catch (e) {
      return [400, { error: e instanceof Error ? e.message : "Upload failed" }];
    }
  }

  if (kind === "gpu") {
    if (method === "GET") return [200, { gpu: await b.getGpu() }];
    const cur = await b.getGpu();
    const next = { ...cur };
    for (const k of ["endpointUrl", "workflow", "notes"] as const)
      if (typeof input[k] === "string") next[k] = input[k] as string;
    await b.putGpu(next);
    return [200, { gpu: next }];
  }

  if (kind === "presets") {
    if (method === "GET") return [200, { presets: await b.getPresets() }];
    const items = (input as { presets?: unknown }).presets;
    const next = Array.isArray(items) ? items : null;
    await b.putPresets(next);
    return [200, { presets: next }];
  }

  if (kind === "health") return [200, { ok: true, brand: "AI MODEL AGENCY" }];

  if (kind === "models") {
    if (!id) {
      if (method === "GET") return [200, { models: await sorted("models") }];
      return [201, { model: await createModel(input as Partial<Model>) }];
    }
    const models = await sorted("models");
    const current = models.find((m) => m.id === id) as unknown as Model | undefined;
    if (!current) return [404, { error: "Not found" }];
    if (extra === "duplicate")
      return [201, { model: await createModel({ ...current, name: `${current.name} Copy`, locked: false }) }];
    if (method === "GET") return [200, { model: current }];
    if (method === "PATCH") {
      const next = {
        ...current,
        ...input,
        id: current.id,
        locked: current.locked,
        age: clampAge(Number(input.age ?? current.age)),
        updatedAt: new Date().toISOString(),
      };
      await b.put("models", next as unknown as Row);
      return [200, { model: next }];
    }
    if (method === "DELETE") {
      if (current.locked) return [404, { error: "Not found" }];
      await b.remove("models", id);
      for (const s of (await sorted("stories")) as unknown as StoryArc[]) {
        if (!s.modelIds.includes(id)) continue;
        const left = s.modelIds.filter((m) => m !== id);
        if (left.length === 0) await b.remove("stories", s.id);
        else await b.put("stories", { ...s, modelIds: left } as unknown as Row);
      }
      return [200, { ok: true }];
    }
  }

  if (kind === "stories" || kind === "campaigns") {
    const rows = await sorted(kind);
    if (!id) {
      if (method === "GET") return [200, { [kind]: rows }];
      const stamp = new Date().toISOString();
      const models = await sorted("models");
      const prefix = kind === "stories" ? "story" : "campaign";
      const title = String(input.title || (kind === "stories" ? "Untitled Story Arc" : "Untitled Campaign")).trim();
      let newId = `${prefix}-${slugify(title)}`;
      let n = 2;
      while (rows.some((r) => r.id === newId)) newId = `${prefix}-${slugify(title)}-${n++}`;
      const modelIds = Array.isArray(input.modelIds) && input.modelIds.length ? input.modelIds : [models[0]?.id].filter(Boolean);
      let row: Row;
      if (kind === "stories") {
        const fallback = SEED_STORIES[0];
        row = {
          ...fallback,
          ...input,
          id: newId,
          title,
          modelIds,
          duo: Boolean(input.duo || modelIds.length > 1),
          parts: (input.parts as StoryArc["parts"]) || fallback.parts,
          createdAt: stamp,
          updatedAt: stamp,
          sortKey: newKey(),
        } as Row;
      } else {
        const deliverables = input.deliverables as string[] | undefined;
        row = {
          id: newId,
          title,
          kind: input.kind === "Branded Content" ? "Branded Content" : "UGC",
          modelIds,
          brief: String(input.brief || ""),
          deliverables: deliverables?.length ? deliverables : ["Hero still", "Story frame", "Caption pack"],
          createdAt: stamp,
          updatedAt: stamp,
          sortKey: newKey(),
        } satisfies Campaign & { sortKey: number } as unknown as Row;
      }
      await b.put(kind, row);
      return [201, { [kind === "stories" ? "story" : "campaign"]: row }];
    }
    const current = rows.find((r) => r.id === id);
    if (!current) return [404, { error: "Not found" }];
    const single = kind === "stories" ? "story" : "campaign";
    if (method === "GET") return [200, { [single]: current }];
    if (method === "PATCH") {
      const next: Row = { ...current, ...input, id, updatedAt: new Date().toISOString() };
      if (kind === "stories")
        next.duo = Boolean(input.duo ?? ((next.modelIds as string[]) ?? []).length > 1);
      await b.put(kind, next);
      return [200, { [single]: next }];
    }
    if (method === "DELETE") {
      await b.remove(kind, id);
      return [200, { ok: true }];
    }
  }

  return [404, { error: "Not found" }];
}

let installed = false;

export function installClientApi() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith("/api/")) return realFetch(input, init);
    const method = (init?.method || "GET").toUpperCase();
    let body: unknown = undefined;
    if (init?.body instanceof FormData) body = init.body;
    else if (typeof init?.body === "string") {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = {};
      }
    }
    try {
      const [status, data] = await locked(() => route(method, url.split("?")[0], body));
      return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
    } catch (e) {
      console.error(e);
      return new Response(JSON.stringify({ error: "Could not save. Check your connection and try again." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  };
}
