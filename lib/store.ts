import { clampAge } from "./age";
import { slugify } from "./catalog";
import { SEED_GPU, SEED_MODELS, SEED_STORIES } from "./seed";
import { loadStoreText, saveStoreText } from "./storage";
import type { Campaign, GpuSettings, Model, StoryArc, StoryRender, StudioStore } from "./types";

let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function ensureStore(): Promise<StudioStore> {
  // A read error throws instead of re-seeding, so a network hiccup can never wipe saved work.
  const raw = await loadStoreText();
  if (raw == null) {
    const seeded: StudioStore = {
      models: SEED_MODELS,
      stories: SEED_STORIES,
      campaigns: [],
      gpu: SEED_GPU,
    };
    await persist(seeded);
    return seeded;
  }
  const parsed = JSON.parse(raw) as StudioStore;
  return {
    models: parsed.models ?? [],
    stories: parsed.stories ?? [],
    campaigns: parsed.campaigns ?? [],
    gpu: parsed.gpu ?? SEED_GPU,
    presets: parsed.presets ?? null,
  };
}

async function persist(store: StudioStore): Promise<void> {
  await saveStoreText(JSON.stringify(store, null, 2));
}

export async function readStore(): Promise<StudioStore> {
  return withLock(() => ensureStore());
}

export async function listModels(): Promise<Model[]> {
  const store = await readStore();
  return store.models;
}

export async function getModel(id: string): Promise<Model | undefined> {
  const store = await readStore();
  return store.models.find((model) => model.id === id);
}

export async function createModel(input: Partial<Model>): Promise<Model> {
  return withLock(async () => {
    const store = await ensureStore();
    const stamp = new Date().toISOString();
    const name = (input.name || "Untitled Persona").trim();
    let id = slugify(name);
    let n = 2;
    while (store.models.some((model) => model.id === id)) {
      id = `${slugify(name)}-${n++}`;
    }
    const model: Model = {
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
    };
    store.models.unshift(model);
    await persist(store);
    return model;
  });
}

export async function updateModel(id: string, patch: Partial<Model>): Promise<Model | undefined> {
  return withLock(async () => {
    const store = await ensureStore();
    const index = store.models.findIndex((model) => model.id === id);
    if (index < 0) return undefined;
    const current = store.models[index];
    const next: Model = {
      ...current,
      ...patch,
      id: current.id,
      locked: current.locked,
      age: clampAge(Number(patch.age ?? current.age)),
      updatedAt: new Date().toISOString(),
    };
    store.models[index] = next;
    await persist(store);
    return next;
  });
}

export async function duplicateModel(id: string): Promise<Model | undefined> {
  const current = await getModel(id);
  if (!current) return undefined;
  return createModel({
    ...current,
    name: `${current.name} Copy`,
    locked: false,
  });
}

export async function deleteModel(id: string): Promise<boolean> {
  return withLock(async () => {
    const store = await ensureStore();
    const current = store.models.find((model) => model.id === id);
    if (!current || current.locked) return false;
    const before = store.models.length;
    store.models = store.models.filter((model) => model.id !== id);
    store.stories = store.stories.filter((story) => !story.modelIds.includes(id) || story.modelIds.length > 1);
    store.stories = store.stories
      .map((story) => ({ ...story, modelIds: story.modelIds.filter((modelId) => modelId !== id) }))
      .filter((story) => story.modelIds.length > 0);
    await persist(store);
    return store.models.length < before;
  });
}

export async function listStories(): Promise<StoryArc[]> {
  const store = await readStore();
  return store.stories;
}

export async function getStory(id: string): Promise<StoryArc | undefined> {
  const store = await readStore();
  return store.stories.find((story) => story.id === id);
}

export async function createStory(input: Partial<StoryArc>): Promise<StoryArc> {
  return withLock(async () => {
    const store = await ensureStore();
    const stamp = new Date().toISOString();
    const title = (input.title || "Untitled Story Arc").trim();
    let id = `story-${slugify(title)}`;
    let n = 2;
    while (store.stories.some((story) => story.id === id)) {
      id = `story-${slugify(title)}-${n++}`;
    }
    const fallback = SEED_STORIES[0];
    const story: StoryArc = {
      ...fallback,
      ...input,
      id,
      title,
      modelIds: input.modelIds?.length ? input.modelIds : [store.models[0]?.id].filter(Boolean),
      duo: Boolean(input.duo || (input.modelIds && input.modelIds.length > 1)),
      parts: (input.parts as StoryArc["parts"]) || fallback.parts,
      createdAt: stamp,
      updatedAt: stamp,
    };
    store.stories.unshift(story);
    await persist(store);
    return story;
  });
}

export async function updateStory(id: string, patch: Partial<StoryArc>): Promise<StoryArc | undefined> {
  return withLock(async () => {
    const store = await ensureStore();
    const index = store.stories.findIndex((story) => story.id === id);
    if (index < 0) return undefined;
    const current = store.stories[index];
    const next: StoryArc = {
      ...current,
      ...patch,
      id: current.id,
      duo: Boolean(patch.duo ?? ((patch.modelIds ?? current.modelIds).length > 1)),
      updatedAt: new Date().toISOString(),
    };
    store.stories[index] = next;
    await persist(store);
    return next;
  });
}

/** Records one generated frame (by its index in the paid photo set), replacing any earlier one for that frame. */
export async function setRender(storyId: string, render: StoryRender): Promise<StoryArc | undefined> {
  return withLock(async () => {
    const store = await ensureStore();
    const story = store.stories.find((item) => item.id === storyId);
    if (!story) return undefined;
    story.renders = [...(story.renders ?? []).filter((item) => item.index !== render.index), render].sort((x, y) => x.index - y.index);
    story.updatedAt = new Date().toISOString();
    await persist(store);
    return story;
  });
}

export async function deleteStory(id: string): Promise<boolean> {
  return withLock(async () => {
    const store = await ensureStore();
    const before = store.stories.length;
    store.stories = store.stories.filter((story) => story.id !== id);
    await persist(store);
    return store.stories.length < before;
  });
}

export async function listCampaigns(): Promise<Campaign[]> {
  const store = await readStore();
  return store.campaigns;
}

export async function createCampaign(input: Partial<Campaign>): Promise<Campaign> {
  return withLock(async () => {
    const store = await ensureStore();
    const stamp = new Date().toISOString();
    const title = (input.title || "Untitled Campaign").trim();
    let id = `campaign-${slugify(title)}`;
    let n = 2;
    while (store.campaigns.some((campaign) => campaign.id === id)) {
      id = `campaign-${slugify(title)}-${n++}`;
    }
    const campaign: Campaign = {
      id,
      title,
      kind: input.kind === "Branded Content" ? "Branded Content" : "UGC",
      modelIds: input.modelIds?.length ? input.modelIds : [store.models[0]?.id].filter(Boolean),
      brief: input.brief || "",
      deliverables: input.deliverables?.length ? input.deliverables : ["Hero still", "Story frame", "Caption pack"],
      createdAt: stamp,
      updatedAt: stamp,
    };
    store.campaigns.unshift(campaign);
    await persist(store);
    return campaign;
  });
}

export async function updateCampaign(id: string, patch: Partial<Campaign>): Promise<Campaign | undefined> {
  return withLock(async () => {
    const store = await ensureStore();
    const index = store.campaigns.findIndex((campaign) => campaign.id === id);
    if (index < 0) return undefined;
    const next = { ...store.campaigns[index], ...patch, id, updatedAt: new Date().toISOString() };
    store.campaigns[index] = next;
    await persist(store);
    return next;
  });
}

export async function deleteCampaign(id: string): Promise<boolean> {
  return withLock(async () => {
    const store = await ensureStore();
    const before = store.campaigns.length;
    store.campaigns = store.campaigns.filter((campaign) => campaign.id !== id);
    await persist(store);
    return store.campaigns.length < before;
  });
}

export async function getGpu(): Promise<GpuSettings> {
  const store = await readStore();
  return store.gpu;
}

export async function updateGpu(patch: Partial<GpuSettings>): Promise<GpuSettings> {
  return withLock(async () => {
    const store = await ensureStore();
    store.gpu = { ...store.gpu, ...patch };
    await persist(store);
    return store.gpu;
  });
}

export async function getPresets(): Promise<unknown[] | null> {
  const store = await readStore();
  return store.presets ?? null;
}

export async function setPresets(presets: unknown[] | null): Promise<unknown[] | null> {
  return withLock(async () => {
    const store = await ensureStore();
    store.presets = presets;
    await persist(store);
    return store.presets;
  });
}
