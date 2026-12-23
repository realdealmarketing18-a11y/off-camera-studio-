"use client";

import { useState } from "react";
import type { Campaign, GpuSettings, Model, StoryArc } from "@/lib/types";
import { CoverPrompts } from "./CoverPrompts";
import { CampaignTab } from "./CampaignTab";
import { PresetsTab } from "./PresetsTab";
import { ProPrompts } from "./Pro";
import { Chip, GhostButton, SectionBlock, TextArea, TextInput, VoltButton } from "./ui";

export function PromptLab({
  models,
  stories,
  campaigns,
  selectedId,
  gpu,
  onSelect,
  onOpenPipeline,
  startOnStories = false,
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
  onOpenPipeline?: () => void;
  /** Start on her stories instead of the prompts. */
  startOnStories?: boolean;
  onSaveGpu: (gpu: GpuSettings) => Promise<void>;
  onSaveStory: (story: Partial<StoryArc> & { id?: string }) => Promise<void>;
  onDeleteStory: (id: string) => Promise<void>;
  onSaveCampaign: (campaign: Partial<Campaign> & { id?: string }) => Promise<void>;
  onDeleteCampaign: (id: string) => Promise<void>;
  toast: (message: string) => void;
}) {
  const model = models.find((item) => item.id === selectedId) ?? models[0];
  const [view, setView] = useState<"presets" | "formats" | "covers">("presets");
  const [gpuDraft, setGpuDraft] = useState(gpu);
  const [showCampaigns, setShowCampaigns] = useState(startOnStories);

  if (!model) return <p className="text-sm text-muted">Select a model to generate prompts.</p>;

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
          <p className="mt-2 text-sm text-muted">Ready-to-paste Higgsfield prompts for the selected model.</p>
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

      <div className="flex gap-2">
        <Chip label="Presets" active={view === "presets"} onClick={() => setView("presets")} />
        <Chip label="5 Formats" active={view === "formats"} onClick={() => setView("formats")} />
        <Chip label="Cover photos" active={view === "covers"} onClick={() => setView("covers")} />
      </div>

      {view === "presets" ? (
        <PresetsTab model={model} toast={toast} />
      ) : view === "covers" ? (
        <CoverPrompts toast={toast} />
      ) : (
        <ProPrompts model={model} toast={toast} onOpenPipeline={onOpenPipeline} />
      )}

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
