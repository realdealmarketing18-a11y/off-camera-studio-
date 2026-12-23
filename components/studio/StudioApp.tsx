"use client";

import { installClientApi } from "@/lib/clientApi";
// Only the iPhone (Claude page) build answers /api/* in the browser; the hosted app uses its server.
if (process.env.NEXT_PUBLIC_PHONE_BUILD === "1") installClientApi();

import { Aperture, BadgeDollarSign, Menu, Settings, Sparkles, Users, WandSparkles, Workflow } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { buildCharacterCard } from "@/lib/prompts";
import { getStoryTemplate, hasStoryFromTemplate } from "@/lib/storyTemplates";
import type { Campaign, GpuSettings, Model, StoryArc } from "@/lib/types";
import { ContentPack } from "./ContentPack";
import { GenerateTab } from "./GenerateTab";
import { LiveProfile } from "./LiveProfile";
import { BrandLockup } from "./Logo";
import { LookLockToggle, copyText } from "./ui";
import { ModelStudio } from "./ModelStudio";
import { ModelsTab } from "./ModelsTab";
import { PromptLab } from "./PromptLab";
import { MonetizeTab, PipelinePanel, ProPrompts } from "./Pro";
import { NAME_SUGGESTIONS } from "@/lib/pro";
import { SettingsTab } from "./SettingsTab";

type TabId = "studio" | "generate" | "roster" | "pipeline" | "prompts" | "monetize" | "settings";

const NAV: { id: TabId; label: string; short: string; icon: typeof Aperture }[] = [
  { id: "studio", label: "Model Studio", short: "Studio", icon: Aperture },
  { id: "generate", label: "Generate", short: "Generate", icon: WandSparkles },
  { id: "roster", label: "My Roster", short: "Roster", icon: Users },
  { id: "pipeline", label: "Pipeline", short: "Pipeline", icon: Workflow },
  { id: "prompts", label: "Prompt Lab", short: "Prompts", icon: Sparkles },
  { id: "monetize", label: "Monetization Kit", short: "Monetize", icon: BadgeDollarSign },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings },
];

function suggestName(taken: string[]) {
  const free = NAME_SUGGESTIONS.filter((n) => !taken.includes(n));
  const list = free.length ? free : NAME_SUGGESTIONS;
  return list[Math.floor(Math.random() * list.length)];
}

const leave = () => window.dispatchEvent(new Event("fan"));

export function StudioApp() {
  const [tab, setTab] = useState<TabId>("studio");
  const [step, setStep] = useState(1);
  const [storiesFirst, setStoriesFirst] = useState(false);
  useEffect(() => {
    if (tab !== "prompts") setStoriesFirst(false);
    window.scrollTo(0, 0);
  }, [tab]);
  const [models, setModels] = useState<Model[]>([]);
  const [stories, setStories] = useState<StoryArc[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [gpu, setGpu] = useState<GpuSettings>({ endpointUrl: "", workflow: "Z-Image-Turbo", notes: "" });
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [lookLock, setLookLock] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  const selected = useMemo(
    () => models.find((model) => model.id === selectedModelId) ?? models[0] ?? null,
    [models, selectedModelId],
  );

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }

  async function refresh() {
    const [modelRes, storyRes, campaignRes, gpuRes] = await Promise.all([
      fetch("/api/models"),
      fetch("/api/stories"),
      fetch("/api/campaigns"),
      fetch("/api/gpu"),
    ]);
    const failed = [modelRes, storyRes, campaignRes, gpuRes].find((res) => !res.ok);
    if (failed) {
      const body = await failed.json().catch(() => ({}));
      setLoadError(body.error || "The studio couldn't load its saved data.");
      return;
    }
    setLoadError("");
    const modelData = await modelRes.json();
    const storyData = await storyRes.json();
    const campaignData = await campaignRes.json();
    const gpuData = await gpuRes.json();
    const nextModels = modelData.models ?? [];
    setModels(nextModels);
    setStories(storyData.stories ?? []);
    setCampaigns(campaignData.campaigns ?? []);
    setGpu(gpuData.gpu);
    setSelectedModelId((current) => current ?? nextModels[0]?.id ?? null);
    setReady(true);
  }

  useEffect(() => {
    void refresh();
    try {
      const saved = window.localStorage.getItem("off-camera-look-lock");
      if (saved) setLookLock(saved === "1");
    } catch {}
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setCardOpen(false);
      setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleLock() {
    setLookLock((current) => {
      const next = !current;
      try {
        window.localStorage.setItem("off-camera-look-lock", next ? "1" : "0");
      } catch {}
      return next;
    });
  }

  async function saveModelPatch(id: string, patch: Partial<Model>) {
    await fetch(`/api/models/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await refresh();
  }

  const pipelinePanel = selected ? (
    <PipelinePanel model={selected} models={models} onSaveModel={saveModelPatch} toast={showToast} />
  ) : null;

  const hub = selected ? (
    <div className="space-y-8">
      {pipelinePanel}
      <div className="space-y-3">
        <h2 className="display text-4xl leading-none">Backed prompts</h2>
        <ProPrompts model={selected} toast={showToast} />
      </div>
    </div>
  ) : null;

  const promptPanel = (
    <PromptLab
      models={models}
      stories={stories}
      campaigns={campaigns}
      selectedId={selected?.id ?? null}
      lookLock={lookLock}
      gpu={gpu}
      onSelect={setSelectedModelId}
      toast={showToast}
      onOpenPipeline={() => setTab("pipeline")}
      startOnStories={storiesFirst}
      onSaveGpu={async (next) => {
        const response = await fetch("/api/gpu", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        const data = await response.json();
        setGpu(data.gpu);
      }}
      onSaveStory={async (story) => {
        if (story.id) {
          await fetch(`/api/stories/${story.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(story),
          });
        } else {
          await fetch("/api/stories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(story),
          });
        }
        await refresh();
      }}
      onDeleteStory={async (id) => {
        await fetch(`/api/stories/${id}`, { method: "DELETE" });
        await refresh();
      }}
      onSaveCampaign={async (campaign) => {
        await fetch("/api/campaigns", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(campaign),
        });
        await refresh();
      }}
      onDeleteCampaign={async (id) => {
        await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
        await refresh();
      }}
    />
  );

  return (
    <div className="min-h-dvh bg-page text-ink lg:h-dvh lg:overflow-hidden">
      <div className="mx-auto flex min-h-dvh max-w-[1440px] lg:h-full">
        <aside className="hidden w-[240px] shrink-0 flex-col border-r border-line bg-page p-4 lg:flex lg:h-full lg:overflow-y-auto">
          <BrandLockup />
          <button type="button" onClick={leave} className="mt-5 rounded-xl border border-line px-3 py-2 text-left text-sm font-semibold hover:border-ink">
            ← Fan app
          </button>
          <nav className="mt-4 space-y-2">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                    active ? "bg-ink font-semibold text-page" : "text-ink hover:bg-card"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="my-4 border-t border-line" />
          <button
            type="button"
            className="mb-3 w-full rounded-xl border border-line px-3 py-2 text-left text-sm text-ink hover:border-ink"
            onClick={async () => {
              const response = await fetch("/api/models", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: suggestName(models.map((m) => m.name)), age: 27, photoStyle: "Realistic Editorial", outfitVibe: "Niche default" }),
              });
              const data = await response.json();
              await refresh();
              setSelectedModelId(data.model.id);
              setTab("studio");
              setStep(1);
            }}
          >
            + New model
          </button>
          <div className="hide-scroll space-y-2 overflow-y-auto">
            {models.map((model) => (
              <button
                key={model.id}
                type="button"
                onClick={() => setSelectedModelId(model.id)}
                className={`flex w-full items-center gap-3 rounded-xl p-2 text-left ${
                  selected?.id === model.id ? "bg-card" : "hover:bg-card"
                }`}
              >
                <span className="h-11 w-11 overflow-hidden rounded-lg bg-card">
                  {model.portraitUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={model.portraitUrl} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </span>
                <span className="text-sm leading-4">
                  {model.name.split(" ").map((part) => (
                    <span key={part} className="block">
                      {part}
                    </span>
                  ))}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
          <header className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
            <BrandLockup />
            <button type="button" onClick={leave} className="ml-auto mr-4 rounded-full border border-line px-4 py-2 text-sm font-semibold">
              Fan app
            </button>
            <button type="button" aria-label="Open menu" onClick={() => setMenuOpen((open) => !open)}>
              <Menu />
            </button>
          </header>
          {menuOpen ? (
            <div className="space-y-2 border-b border-line px-4 py-3 lg:hidden">
              <p className="text-sm text-muted">Fictional adult roster · AI-disclosed · Ages 23–45</p>
              {NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMenuOpen(false);
                  }}
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-card"
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}

          {tab === "studio" && selected ? (
            <div className="border-b border-line lg:hidden">
              <div>
                {selected.portraitUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selected.portraitUrl} alt="" className="h-[22vh] max-h-[176px] w-full object-cover object-top" />
                ) : (
                  <p className="grid h-24 place-items-center bg-card text-sm text-muted">Photo needed</p>
                )}
                <div className="px-4 py-3">
                  <h2 className="display text-3xl">{selected.name}</h2>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className="text-sm text-muted">{selected.age} · AI-generated</p>
                    <LookLockToggle compact on={lookLock} onToggle={toggleLock} />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid flex-1 gap-4 p-4 pb-28 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-5 lg:overflow-hidden lg:pb-5">
            <main id="studio-main" className="min-w-0 lg:overflow-y-auto lg:pr-1">
              {!ready && !loadError ? <p className="py-16 text-center text-sm text-muted">Opening the studio…</p> : null}
              {loadError ? (
                <p role="alert" className="mx-auto max-w-md py-16 text-center text-sm text-danger">
                  {loadError}
                </p>
              ) : null}
              {ready && tab === "studio" && selected ? (
                <ContentPack
                  key={selected.id}
                  model={selected}
                  stories={stories}
                  onRefresh={refresh}
                  onOpenStories={() => {
                    setStoriesFirst(true);
                    setTab("prompts");
                  }}
                  toast={showToast}
                />
              ) : null}
              {ready && tab === "studio" ? (
                <ModelStudio
                  model={selected}
                  models={models}
                  step={step}
                  onStep={setStep}
                  toast={showToast}
                  hub={hub}
                  onRefresh={refresh}
                  onSave={async (draft, id, starter) => {
                    let saved: Model;
                    if (id) {
                      const response = await fetch(`/api/models/${id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(draft),
                      });
                      saved = (await response.json()).model;
                    } else {
                      const response = await fetch("/api/models", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(draft),
                      });
                      saved = (await response.json()).model;
                      setSelectedModelId(saved.id);
                    }
                    // The starter story is made in the same save, from the saved model and its partner.
                    let created: string | undefined;
                    const template = starter ? getStoryTemplate(starter.templateId) : undefined;
                    if (template && saved && !hasStoryFromTemplate(stories, template, saved.id)) {
                      const partner = models.find((other) => other.id === starter?.partnerId);
                      if (!template.duo || partner) {
                        const response = await fetch("/api/stories", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(template.build(saved, partner)),
                        });
                        if (response.ok) created = template.title;
                      }
                    }
                    await refresh();
                    return { id: saved?.id, story: created };
                  }}
                />
              ) : null}
              {ready && tab === "generate" ? (
                <GenerateTab
                  models={models}
                  selectedId={selected?.id ?? null}
                  onSelect={setSelectedModelId}
                  onOpenPipeline={() => setTab("pipeline")}
                  toast={showToast}
                />
              ) : null}
              {ready && tab === "roster" ? (
                <ModelsTab
                  models={models}
                  editingId={editingId}
                  onEdit={setEditingId}
                  toast={showToast}
                  onCreate={async () => {
                    const response = await fetch("/api/models", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ name: suggestName(models.map((m) => m.name)), age: 27, photoStyle: "Realistic Editorial", outfitVibe: "Niche default" }),
                    });
                    const data = await response.json();
                    await refresh();
                    setSelectedModelId(data.model.id);
                    setTab("studio");
                    setStep(1);
                  }}
                  onSelect={(id) => {
                    setSelectedModelId(id);
                    setTab("studio");
                  }}
                  onSave={async (id, patch) => {
                    await fetch(`/api/models/${id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(patch),
                    });
                    await refresh();
                  }}
                  onDuplicate={async (id) => {
                    await fetch(`/api/models/${id}/duplicate`, { method: "POST" });
                    await refresh();
                    showToast("Model duplicated");
                  }}
                  onDelete={async (id) => {
                    await fetch(`/api/models/${id}`, { method: "DELETE" });
                    await refresh();
                    showToast("Model deleted");
                  }}
                />
              ) : null}
              {ready && tab === "pipeline" ? pipelinePanel : null}
              {ready && tab === "prompts" ? promptPanel : null}
              {ready && tab === "monetize" ? (
                <MonetizeTab models={models} selectedId={selected?.id ?? null} onSelect={setSelectedModelId} toast={showToast} />
              ) : null}
              {ready && tab === "settings" ? (
                <SettingsTab
                  gpu={gpu}
                  toast={showToast}
                  onSaveGpu={async (next) => {
                    const response = await fetch("/api/gpu", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(next),
                    });
                    const data = await response.json();
                    setGpu(data.gpu);
                  }}
                />
              ) : null}
            </main>

            <div className="hidden lg:block lg:overflow-y-auto">
              <LiveProfile
                model={selected}
                lookLock={lookLock}
                onToggleLock={toggleLock}
                onCharacterCard={() => setCardOpen(true)}
                onExportPrompts={() => {
                  setTab("studio");
                  setStep(6);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="grid grid-cols-7 px-1 pt-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setTab(item.id)} className="flex flex-col items-center gap-1 py-2">
                <Icon size={18} className={active ? "text-ink" : "text-muted"} />
                <span className={`text-[10px] ${active ? "font-semibold text-ink" : "text-muted"}`}>{item.short}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {cardOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 md:items-center">
          <div className="studio-card max-h-[80vh] w-full max-w-lg overflow-auto p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Character card</h3>
              <button type="button" onClick={() => setCardOpen(false)}>
                Close
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-xs leading-5 text-ink">{buildCharacterCard(selected)}</pre>
            <button
              type="button"
              className="mt-4 w-full rounded-xl bg-ink py-3 text-sm font-bold text-page"
              onClick={async () => {
                await copyText(buildCharacterCard(selected));
                showToast("Character card copied");
              }}
            >
              Copy markdown
            </button>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-page lg:bottom-8">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
