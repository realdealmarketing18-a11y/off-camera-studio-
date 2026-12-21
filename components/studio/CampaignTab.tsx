"use client";

import { useMemo, useState } from "react";
import { HEATS, MALE_HEAT_HINTS, POVS, availablePremises, generateStory, povLabel, type Heat, type Pov } from "@/lib/storyEngine";
import type { Campaign, Model, StoryArc, StoryPart, StoryRender } from "@/lib/types";
import { StoryCover } from "./StoryCover";
import { HiggsfieldPanel } from "./HiggsfieldPanel";
import { DramaPanel } from "./DramaPanel";
import { Chip, GhostButton, SectionBlock, TextArea, TextInput, VoltButton, copyText } from "./ui";

/** Heat label on each story card; older stories saved without a heat show none. */
const HEAT_BADGE: Record<string, string> = {
  Flirty: "bg-[#F9A8D4] text-[#3B0A24]",
  Spicy: "bg-[#FB923C] text-[#2A1003]",
  Sizzling: "bg-[#EF4444] text-white",
};

function emptyParts(): StoryArc["parts"] {
  return [
    { title: "Part 1 · Free X hook + poll", channel: "X · Free", copy: "", poll: ["Option A", "Option B", "Option C"] },
    { title: "Part 2 · Fanvue wall teaser", channel: "Fanvue · Wall teaser", copy: "" },
    {
      title: "Part 3 · Paid 5-photo Fanvue PPV",
      channel: "Fanvue · PPV",
      copy: "",
      price: "$9.99",
      photoSequence: ["Frame 1", "Frame 2", "Frame 3", "Frame 4", "Frame 5"],
    },
  ];
}

export function CampaignTab({
  models,
  stories,
  campaigns,
  focusModelId,
  onSaveStory,
  onDeleteStory,
  onSaveCampaign,
  onDeleteCampaign,
  toast,
}: {
  models: Model[];
  stories: StoryArc[];
  campaigns: Campaign[];
  focusModelId?: string | null;
  onSaveStory: (story: Partial<StoryArc> & { id?: string }) => Promise<void>;
  onDeleteStory: (id: string) => Promise<void>;
  onSaveCampaign: (campaign: Partial<Campaign> & { id?: string }) => Promise<void>;
  onDeleteCampaign: (id: string) => Promise<void>;
  toast: (message: string) => void;
}) {
  const focused = useMemo(
    () => (focusModelId ? stories.filter((story) => story.modelIds.includes(focusModelId)) : stories),
    [focusModelId, stories],
  );
  const [editing, setEditing] = useState<Partial<StoryArc> | null>(null);
  const [heat, setHeat] = useState<Heat>("Spicy");
  const [pov, setPov] = useState<Pov>("Her story");
  const [premiseId, setPremiseId] = useState<string>("surprise");
  // Character sheets made for any story's mini drama: each face is made once and reused.
  const knownSheets = useMemo(() => {
    const out: Record<string, StoryRender> = {};
    for (const story of stories) for (const [id, sheet] of Object.entries(story.drama?.sheets ?? {})) if (sheet?.url) out[id] = sheet;
    return out;
  }, [stories]);
  const leadMale = models.find((model) => model.id === editing?.modelIds?.[0])?.gender === "Male";

  function usedPremises(modelIds: string[]) {
    return stories
      .filter((story) => story.id !== editing?.id && story.modelIds.some((id) => modelIds.includes(id)))
      .map((story) => story.premiseId)
      .filter((id): id is string => Boolean(id));
  }

  function generate() {
    if (!editing) return;
    const chosen = models.filter((model) => editing.modelIds?.includes(model.id)).slice(0, 2);
    if (!chosen.length) {
      toast("Pick a model first");
      return;
    }
    const draft = generateStory({
      models: chosen,
      heat,
      pov,
      premiseId: premiseId === "surprise" ? undefined : premiseId,
      // Shuffle never lands on the premise already on screen.
      used: [...usedPremises(chosen.map((m) => m.id)), ...(editing.premiseId ? [editing.premiseId] : [])],
    });
    setEditing({ ...editing, ...draft, id: editing.id });
    toast("Story drafted — edit anything below");
  }
  const [campaignDraft, setCampaignDraft] = useState<Partial<Campaign>>({
    title: "",
    kind: "UGC",
    modelIds: models[0] ? [models[0].id] : [],
    brief: "",
    deliverables: ["Hero still", "Story frame", "Caption pack"],
  });

  function updatePart(index: number, patch: Partial<StoryPart>) {
    if (!editing?.parts) return;
    const parts = [...editing.parts] as StoryArc["parts"];
    parts[index] = { ...parts[index], ...patch };
    setEditing({ ...editing, parts });
  }

  if (editing) {
    return (
      <div className="space-y-4">
        <h2 className="display text-4xl">{editing.id ? "Edit story arc" : "New story arc"}</h2>
        <SectionBlock title="Story engine" hint="Pick the model(s) below, then generate. Shuffle as often as you like.">
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs text-[#9A9AA3]">Premise</p>
              <div className="flex flex-wrap gap-2">
                <Chip label="Surprise me" active={premiseId === "surprise"} onClick={() => setPremiseId("surprise")} />
                {availablePremises((editing.modelIds?.length ?? 0) > 1, usedPremises(editing.modelIds ?? [])).map((p) => (
                  <Chip
                    key={p.id}
                    label={p.used ? `${p.label} · used` : p.label}
                    active={premiseId === p.id}
                    onClick={() => setPremiseId(p.id)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs text-[#9A9AA3]">Heat · {leadMale ? MALE_HEAT_HINTS[heat] : HEATS.find((h) => h.id === heat)?.hint}</p>
              <div className="flex flex-wrap gap-2">
                {HEATS.map((h) => (
                  <Chip key={h.id} label={h.id} active={heat === h.id} onClick={() => setHeat(h.id)} />
                ))}
              </div>
              {(editing.modelIds?.length ?? 0) > 1 && heat === "Sizzling" ? (
                <p className="mt-2 text-xs text-[#9A9AA3]">Duo arcs stay at Spicy — they&apos;re best friends.</p>
              ) : null}
            </div>
            <div>
              <p className="mb-2 text-xs text-[#9A9AA3]">Told as · {leadMale ? POVS.find((v) => v.id === pov)?.hint.replace(/\bher\b/g, "him").replace(/\bHer\b/g, "His") : POVS.find((v) => v.id === pov)?.hint}</p>
              <div className="flex flex-wrap gap-2">
                {POVS.map((v) => (
                  <Chip key={v.id} label={povLabel(v.id, leadMale)} active={pov === v.id} onClick={() => setPov(v.id)} />
                ))}
              </div>
            </div>
            <VoltButton className="w-auto" onClick={generate}>
              {editing.premiseId ? "Shuffle" : "Generate story"}
            </VoltButton>
          </div>
        </SectionBlock>
        {editing.title?.trim() ? (
          <SectionBlock title="Cover" hint={`Builds itself from the title and ${leadMale ? "his" : "her"} photo. Saves as a 4:5 image.`}>
            <StoryCover story={editing} models={models} toast={toast} onCoverChange={(url) => setEditing({ ...editing, coverUrl: url })} />
          </SectionBlock>
        ) : null}
        <SectionBlock title="Story details">
          <div className="space-y-3">
            <TextInput value={editing.title ?? ""} onChange={(event) => setEditing({ ...editing, title: event.target.value })} placeholder="Story title" />
            <TextArea rows={3} value={editing.hook ?? ""} onChange={(event) => setEditing({ ...editing, hook: event.target.value })} placeholder="Story hook" />
            <TextInput value={editing.draftPrice ?? ""} onChange={(event) => setEditing({ ...editing, draftPrice: event.target.value })} placeholder="Draft price" />
          </div>
        </SectionBlock>
        <SectionBlock title="Tied models">
          <div className="flex flex-wrap gap-2">
            {models.map((model) => {
              const selected = editing.modelIds?.includes(model.id);
              return (
                <Chip
                  key={model.id}
                  label={model.name}
                  active={Boolean(selected)}
                  onClick={() => {
                    const current = editing.modelIds ?? [];
                    const next = selected ? current.filter((id) => id !== model.id) : [...current, model.id];
                    setEditing({ ...editing, modelIds: next, duo: next.length > 1 });
                  }}
                />
              );
            })}
          </div>
        </SectionBlock>
        {editing.parts?.map((part, index) => (
          <SectionBlock key={part.title} title={part.title} hint={part.channel}>
            <div className="space-y-3">
              <TextArea rows={4} value={part.copy} onChange={(event) => updatePart(index, { copy: event.target.value })} />
              {part.poll ? (
                <TextInput
                  value={part.poll.join(" | ")}
                  onChange={(event) => updatePart(index, { poll: event.target.value.split("|").map((item) => item.trim()) })}
                />
              ) : null}
              {part.photoSequence ? (
                <TextArea
                  rows={5}
                  value={part.photoSequence.join("\n")}
                  onChange={(event) => updatePart(index, { photoSequence: event.target.value.split("\n").filter(Boolean) })}
                />
              ) : null}
            </div>
          </SectionBlock>
        ))}
        <div className="flex gap-2">
          <GhostButton
            onClick={() => {
              setEditing(null);
              window.scrollTo(0, 0);
              document.getElementById("studio-main")?.scrollTo(0, 0);
            }}
          >
            Cancel
          </GhostButton>
          <VoltButton
            className="w-auto"
            onClick={async () => {
              if (!editing.title?.trim()) {
                toast("Add a story title first");
                return;
              }
              // Generated images are saved as they finish; the form's copy may be older, so it isn't sent.
              const { renders: _renders, ...text } = editing;
              void _renders;
              await onSaveStory(text);
              setEditing(null);
              toast("Story arc saved");
            }}
          >
            Save arc
          </VoltButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="display text-4xl">Campaigns / Stories</h2>
        <VoltButton
          className="w-auto"
          onClick={() =>
            setEditing({
              title: "",
              hook: "",
              modelIds: models[0] ? [models[0].id] : [],
              duo: false,
              draftPrice: "$9.99",
              parts: emptyParts(),
            })
          }
        >
          New arc
        </VoltButton>
      </div>
      {focused.map((story) => (
        <SectionBlock
          key={story.id}
          title={story.title}
          hint={`${story.duo ? "Duo arc" : "Solo arc"} · ${story.draftPrice}`}
        >
          {story.heat ? (
            <span data-testid="heat-badge" className={`inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${HEAT_BADGE[story.heat] ?? "bg-[#2A2A32] text-white"}`}>
              {story.heat}
            </span>
          ) : null}
          <StoryCover story={story} models={models} toast={toast} onCoverChange={(url) => onSaveStory({ id: story.id, coverUrl: url })} />
          <p className="text-sm leading-6 text-[#C8C8D0]">{story.hook}</p>
          <div className="space-y-3">
            {story.parts.map((part) => (
              <div key={part.title} className="rounded-xl border border-[#2A2A32] bg-[#0D0D10] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#9A9AA3]">{part.title}</p>
                  <button
                    type="button"
                    className="text-xs text-[#D4FF39]"
                    onClick={async () => {
                      await copyText(`${part.title}\n\n${part.copy}`);
                      toast("Copied story part");
                    }}
                  >
                    Copy
                  </button>
                </div>
                <p className="text-sm leading-6">{part.copy}</p>
              </div>
            ))}
          </div>
          <DramaPanel story={story} models={models} knownSheets={knownSheets} onSaveStory={onSaveStory} toast={toast} />
          <HiggsfieldPanel story={story} models={models} onSaveStory={onSaveStory} toast={toast} />
          <div className="flex flex-wrap gap-2">
            <GhostButton onClick={() => setEditing(story)}>Edit</GhostButton>
            <GhostButton onClick={() => onDeleteStory(story.id)}>Delete</GhostButton>
          </div>
        </SectionBlock>
      ))}

      <SectionBlock title="UGC / branded campaign">
        <div className="space-y-3">
          <TextInput
            value={campaignDraft.title ?? ""}
            onChange={(event) => setCampaignDraft({ ...campaignDraft, title: event.target.value })}
            placeholder="Campaign title"
          />
          <div className="flex gap-2">
            <Chip label="UGC" active={campaignDraft.kind === "UGC"} onClick={() => setCampaignDraft({ ...campaignDraft, kind: "UGC" })} />
            <Chip
              label="Branded Content"
              active={campaignDraft.kind === "Branded Content"}
              onClick={() => setCampaignDraft({ ...campaignDraft, kind: "Branded Content" })}
            />
          </div>
          <TextArea
            rows={3}
            value={campaignDraft.brief ?? ""}
            onChange={(event) => setCampaignDraft({ ...campaignDraft, brief: event.target.value })}
            placeholder="Campaign brief"
          />
          <VoltButton
            onClick={async () => {
              if (!campaignDraft.title?.trim()) {
                toast("Name the campaign first");
                return;
              }
              await onSaveCampaign(campaignDraft);
              toast("Campaign saved");
            }}
          >
            Save campaign
          </VoltButton>
        </div>
      </SectionBlock>
      {campaigns.map((campaign) => (
        <SectionBlock key={campaign.id} title={campaign.title} hint={campaign.kind}>
          <p className="text-sm text-[#C8C8D0]">{campaign.brief}</p>
          <GhostButton onClick={() => onDeleteCampaign(campaign.id)}>Delete</GhostButton>
        </SectionBlock>
      ))}
    </div>
  );
}
