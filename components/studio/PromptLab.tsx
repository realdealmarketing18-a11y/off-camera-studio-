"use client";

import { useMemo, useState } from "react";
import { ASPECT_OPTIONS, SCENES } from "@/lib/catalog";
import { buildCharacterCard, buildEditorialProse, buildStructuredJson } from "@/lib/prompts";
import type { AspectRatio, Campaign, GpuSettings, Model, StoryArc } from "@/lib/types";
import { CampaignTab } from "./CampaignTab";
import { Chip, GhostButton, SectionBlock, TextArea, TextInput, VoltButton, copyText } from "./ui";

type OutputTab = "prose" | "json" | "card";

export function PromptLab({
  models,
  stories,
  campaigns,
  selectedId,
  lookLock,
  gpu,
  onSelect,
  onSaveGpu,
  onSaveStory,
  onDeleteStory,
  onSaveCampaign,
  onDeleteCampaign,
  toast,
}: {
  models: Model[];
  stories: StoryArc[];
  campaigns: Campaign[];
  selectedId: string | null;
  lookLock: boolean;
  gpu: GpuSettings;
  onSelect: (id: string) => void;
  onSaveGpu: (gpu: GpuSettings) => Promise<void>;
  onSaveStory: (story: Partial<StoryArc> & { id?: string }) => Promise<void>;
  onDeleteStory: (id: string) => Promise<void>;
  onSaveCampaign: (campaign: Partial<Campaign> & { id?: string }) => Promise<void>;
  onDeleteCampaign: (id: string) => Promise<void>;
  toast: (message: string) => void;
}) {
  const model = models.find((item) => item.id === selectedId) ?? models[0];
  const [sceneId, setSceneId] = useState(SCENES[0].id);
  const [aspect, setAspect] = useState<AspectRatio>("3:4");
  const [output, setOutput] = useState<OutputTab>("prose");
  const [gpuDraft, setGpuDraft] = useState(gpu);
  const [showCampaigns, setShowCampaigns] = useState(false);

  const prose = useMemo(
    () => (model ? buildEditorialProse(model, sceneId, aspect, lookLock) : ""),
    [model, sceneId, aspect, lookLock],
  );
  const json = useMemo(
    () => (model ? buildStructuredJson(model, sceneId, aspect, lookLock) : ""),
    [model, sceneId, aspect, lookLock],
  );
  const card = useMemo(() => (model ? buildCharacterCard(model) : ""), [model]);
  const current = output === "prose" ? prose : output === "json" ? json : card;

  if (!model) return <p className="text-sm text-[#9A9AA3]">Select a model to generate prompts.</p>;

  if (showCampaigns) {
    return (
      <div className="space-y-4">
        <GhostButton onClick={() => setShowCampaigns(false)}>← Back to prompts</GhostButton>
        <CampaignTab
          models={models}
          stories={stories}
          campaigns={campaigns}
          focusModelId={null}
          onSaveStory={onSaveStory}
          onDeleteStory={onDeleteStory}
          onSaveCampaign={onSaveCampaign}
          onDeleteCampaign={onDeleteCampaign}
          toast={toast}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="display text-4xl leading-none">Prompt Lab</h2>
          <p className="mt-2 text-sm text-[#9A9AA3]">Live editorial prompts for the selected adult model.</p>
        </div>
        <GhostButton onClick={() => setShowCampaigns(true)}>Campaigns / Stories</GhostButton>
      </div>

      <SectionBlock title="Model">
        <div className="flex flex-wrap gap-2">
          {models.map((item) => (
            <Chip key={item.id} label={item.name} active={item.id === model.id} onClick={() => onSelect(item.id)} />
          ))}
        </div>
      </SectionBlock>

      <SectionBlock title="Scene presets">
        <div className="grid gap-2 md:grid-cols-2">
          {SCENES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => setSceneId(scene.id)}
              className={`rounded-xl border p-3 text-left ${
                sceneId === scene.id ? "border-[#D4FF39] bg-[#D4FF39] text-[#101013]" : "border-[#2A2A32] bg-[#0D0D10]"
              }`}
            >
              <p className="font-semibold">{scene.label}</p>
              <p className={`mt-1 text-xs ${sceneId === scene.id ? "text-[#101013]/70" : "text-[#9A9AA3]"}`}>{scene.shortDesc}</p>
            </button>
          ))}
        </div>
      </SectionBlock>

      <SectionBlock title="Aspect ratio">
        <div className="flex flex-wrap gap-2">
          {ASPECT_OPTIONS.map((option) => (
            <Chip key={option.value} label={option.label} active={aspect === option.value} onClick={() => setAspect(option.value)} />
          ))}
        </div>
      </SectionBlock>

      <SectionBlock title="Live prompts">
        <div className="mb-3 flex flex-wrap gap-2">
          <Chip label="7-Block Editorial Prose" active={output === "prose"} onClick={() => setOutput("prose")} />
          <Chip label="Structured JSON" active={output === "json"} onClick={() => setOutput("json")} />
          <Chip label="Character Card" active={output === "card"} onClick={() => setOutput("card")} />
        </div>
        <div className="mb-3 flex justify-end">
          <VoltButton
            className="w-auto px-5"
            onClick={async () => {
              await copyText(current);
              toast("Copied to clipboard");
            }}
          >
            Copy
          </VoltButton>
        </div>
        <pre className="max-h-[380px] overflow-auto whitespace-pre-wrap rounded-xl bg-[#0D0D10] p-4 text-xs leading-5 text-[#E8E8EE]">
          {current}
        </pre>
      </SectionBlock>

      <SectionBlock title="SaladCloud GPU Status" hint="Public ComfyUI / Z-Image-Turbo endpoint only. No secrets.">
        <div className="space-y-3">
          <TextInput
            value={gpuDraft.endpointUrl}
            onChange={(event) => setGpuDraft({ ...gpuDraft, endpointUrl: event.target.value })}
            placeholder="https://your-comfy-endpoint.example"
          />
          <TextInput value={gpuDraft.workflow} onChange={(event) => setGpuDraft({ ...gpuDraft, workflow: event.target.value })} />
          <TextArea rows={3} value={gpuDraft.notes} onChange={(event) => setGpuDraft({ ...gpuDraft, notes: event.target.value })} />
          <VoltButton
            onClick={async () => {
              await onSaveGpu(gpuDraft);
              toast("GPU settings saved");
            }}
          >
            Save endpoint
          </VoltButton>
        </div>
      </SectionBlock>
    </div>
  );
}
