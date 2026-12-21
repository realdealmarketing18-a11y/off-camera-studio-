"use client";

import { CircleDot, Mars, Venus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { clampAge, MAX_AGE, MIN_AGE } from "@/lib/age";
import {
  BODY_TYPES,
  BUST_SIZES,
  ENGINES,
  ETHNICITIES,
  EYE_COLORS,
  GENDERS,
  HAIR_COLORS,
  HAIR_STYLES,
  HIP_BUILDS,
  HOBBIES,
  NICHES,
  OCCUPATIONS,
  PERSONALITIES,
  RELATIONSHIPS,
  SKIN_TONES,
  VOICES,
} from "@/lib/catalog";
import { emptyDraft } from "@/lib/seed";
import { PORTRAIT_LOOKS, type PortraitLook } from "@/lib/modelLook";
import { STORY_TEMPLATES, getStoryTemplate } from "@/lib/storyTemplates";
import type { Model } from "@/lib/types";
import { ChevronBar } from "./ChevronBar";
import { checkApi } from "./HiggsfieldPanel";
import { PortraitPicker } from "./PortraitPicker";
import { Chip, GhostButton, SectionBlock, TextArea, TextInput, VoltButton } from "./ui";

type Draft = ReturnType<typeof emptyDraft>;

/** The starter story picked in step 4, created when the model is saved. */
export interface SaveResult {
  id?: string;
  /** Title of the starter story it created, if any. */
  story?: string;
}

export interface StarterPick {
  templateId: string;
  partnerId?: string;
}

const ANIME_PORTRAITS: Record<string, string> = {
  "saylor-rowan": "models/anime/saylor.jpg",
  "marnie-harrow": "models/anime/marnie.jpg",
  "leona-halden": "models/anime/leona.jpg",
  "aiko-calder": "models/anime/aiko.jpg",
};

const GENDER_ICONS = {
  Female: Venus,
  Male: Mars,
  "Non-binary": CircleDot,
} as const;

function draftFromModel(model: Model | null): Draft {
  if (!model) return emptyDraft();
  return {
    name: model.name,
    age: model.age,
    style: model.style,
    gender: model.gender,
    engine: model.engine,
    ethnicity: model.ethnicity,
    customEthnicity: model.customEthnicity,
    skinTone: model.skinTone,
    customSkinTone: model.customSkinTone,
    hairStyle: model.hairStyle,
    customHairStyle: model.customHairStyle,
    hairColor: model.hairColor,
    customHairColor: model.customHairColor,
    eyeColor: model.eyeColor,
    customEyeColor: model.customEyeColor,
    bodyType: model.bodyType,
    customBodyType: model.customBodyType,
    bustSize: model.bustSize,
    customBustSize: model.customBustSize,
    hipBuild: model.hipBuild,
    customHipBuild: model.customHipBuild,
    customPhysicalDetails: model.customPhysicalDetails,
    customFaceDetails: model.customFaceDetails,
    voice: model.voice,
    customVoice: model.customVoice,
    personality: model.personality,
    customPersonality: model.customPersonality,
    occupation: model.occupation,
    customOccupation: model.customOccupation,
    relationship: model.relationship,
    customRelationship: model.customRelationship,
    hobby: model.hobby,
    customHobby: model.customHobby,
    niche: model.niche,
    customNiche: model.customNiche,
    bio: model.bio,
    portraitUrl: model.portraitUrl,
    tags: model.tags,
    categories: model.categories,
    masterRefPath: model.masterRefPath,
  };
}

export function ModelStudio({
  model,
  models,
  step,
  onStep,
  onSave,
  onRefresh,
  toast,
  promptPanel,
}: {
  model: Model | null;
  /** The whole roster, to pick a partner for a two-person starter story. */
  models: Model[];
  step: number;
  onStep: (step: number) => void;
  /** Resolves to the title of a starter story it created, if any. */
  onSave: (draft: Draft, id?: string, starter?: StarterPick) => Promise<SaveResult>;
  /** Reloads the roster. */
  onRefresh: () => Promise<void>;
  toast: (message: string) => void;
  promptPanel: ReactNode;
}) {
  const [draft, setDraft] = useState<Draft>(draftFromModel(model));
  const [starterId, setStarterId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [hfConnected, setHfConnected] = useState(false);
  // On by default for a model with no portrait yet: Save sends her master portrait to Higgsfield.
  const [autoPortrait, setAutoPortrait] = useState(true);
  const [portraitLook, setPortraitLook] = useState<PortraitLook>("editorial");
  const starter = getStoryTemplate(starterId);
  const partners = models.filter((other) => other.id !== model?.id);

  useEffect(() => {
    setDraft(draftFromModel(model));
  }, [model]);

  // A different model was opened: its starter pick starts empty.
  useEffect(() => {
    setStarterId("");
    setPartnerId("");
  }, [model?.id]);

  useEffect(() => {
    void checkApi().then(setHfConnected);
  }, []);

  const sendPortrait = hfConnected && autoPortrait && !draft.portraitUrl;

  async function generatePortraits(modelId: string): Promise<boolean> {
    const response = await fetch("/api/higgsfield/portrait", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId, look: portraitLook }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      toast(data.error || "Higgsfield didn't take the portrait job");
      return false;
    }
    await onRefresh();
    return true;
  }

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  async function persistDraft() {
    if (!model) return;
    await onSave({ ...draft, age: clampAge(draft.age) }, model.id);
  }

  async function goToStep(next: number) {
    await persistDraft();
    onStep(next);
  }

  async function saveAndNext() {
    if (step === 4 && !draft.name.trim()) {
      toast("Name the model before continuing");
      return;
    }
    await persistDraft();
    onStep(Math.min(5, step + 1));
  }

  return (
    <div className="space-y-4">
      <h1 className="display hidden text-5xl leading-none lg:block">Create your model</h1>
      <ChevronBar step={step} onChange={(next) => void goToStep(next)} />

      {model?.portraitJob && step >= 4 ? (
        <PortraitPicker
          model={model}
          onChanged={onRefresh}
          onRegenerate={async () => {
            if (await generatePortraits(model.id)) toast("Sent to Higgsfield · 4 new portraits on the way");
          }}
          toast={toast}
        />
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-semibold">Style & gender</h2>
            <p className="mt-1 text-sm text-[#9A9AA3]">Choose a visual style for your model and set the gender.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["Realistic", "Photorealistic", "Realistic, editorial-style results for fashion, casting, and campaigns."],
                ["Anime", "Anime", "Stylized, high-detail illustration with a modern fashion look."],
              ] as const
            ).map(([value, label, hint]) => {
              const active = draft.style === value;
              const animeSrc = model ? ANIME_PORTRAITS[model.id] : "";
              const src = value === "Anime" ? animeSrc || model?.portraitUrl : model?.portraitUrl;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => patch({ style: value })}
                  className={`relative overflow-hidden rounded-2xl border text-left ${
                    active ? "border-[#D4FF39]" : "border-[#2A2A32]"
                  } bg-[#16161B]`}
                >
                  <span
                    className={`absolute right-3 top-3 z-10 h-4 w-4 rounded-full border ${
                      active ? "border-[#D4FF39] bg-[#D4FF39]" : "border-[#9A9AA3] bg-[#16161B]/70"
                    }`}
                  />
                  <div className="relative h-[132px] bg-[#0D0D10] md:h-[250px] lg:h-[340px]">
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt=""
                        className={`h-full w-full object-cover object-top ${
                          value === "Anime" && !animeSrc ? "contrast-125 saturate-[1.35] hue-rotate-6" : ""
                        }`}
                      />
                    ) : null}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D0D10] via-[#0D0D10]/80 to-transparent p-3 pt-10">
                      <p className="font-semibold">{label}</p>
                      <p className="mt-1 text-[11px] leading-4 text-[#C8C8D0] sm:text-xs sm:leading-5">{hint}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold">Gender</p>
            <div className="flex flex-wrap gap-2">
              {GENDERS.map((gender) => {
                const Icon = GENDER_ICONS[gender as keyof typeof GENDER_ICONS];
                return (
                  <Chip
                    key={gender}
                    label={gender}
                    icon={<Icon size={14} />}
                    active={draft.gender === gender}
                    onClick={() => patch({ gender })}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Render engine</p>
            <div className="hidden gap-2 md:grid md:grid-cols-3">
              {ENGINES.map((engine) => {
                const active = draft.engine === engine;
                const [brand, detail] = engine.split(" · ");
                return (
                  <button
                    key={engine}
                    type="button"
                    onClick={() => patch({ engine })}
                    className={`flex items-start gap-2 rounded-xl border px-3 py-3 text-left ${
                      active ? "border-[#D4FF39] bg-[#D4FF39] text-[#101013]" : "border-[#2A2A32] bg-[#16161B] text-white"
                    }`}
                  >
                    <span
                      className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${
                        active ? "border-[#101013] bg-[#101013]" : "border-[#9A9AA3]"
                      }`}
                    />
                    <span>
                      <span className="block text-sm font-semibold">{brand}</span>
                      <span className={`block text-xs ${active ? "text-[#101013]/70" : "text-[#9A9AA3]"}`}>{detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <select
              className="w-full rounded-xl border border-[#2A2A32] bg-[#0D0D10] px-4 py-3 text-white md:hidden"
              value={draft.engine}
              onChange={(event) => patch({ engine: event.target.value as Draft["engine"] })}
            >
              {ENGINES.map((engine) => (
                <option key={engine}>{engine}</option>
              ))}
            </select>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-5">
          <SectionBlock title="Ethnicity" hint="Twelve casting options, including custom.">
            <div className="flex flex-wrap gap-2">
              {ETHNICITIES.map((item) => (
                <Chip key={item} label={item} active={draft.ethnicity === item} onClick={() => patch({ ethnicity: item })} />
              ))}
            </div>
            {draft.ethnicity === "Custom" ? (
              <TextInput value={draft.customEthnicity} onChange={(event) => patch({ customEthnicity: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Skin tone">
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((tone) => (
                <Chip key={tone.label} label={tone.label} active={draft.skinTone === tone.label} onClick={() => patch({ skinTone: tone.label })} />
              ))}
            </div>
            {draft.skinTone === "Custom" ? (
              <TextInput value={draft.customSkinTone} onChange={(event) => patch({ customSkinTone: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Body type">
            <div className="flex flex-wrap gap-2">
              {BODY_TYPES.map((item) => (
                <Chip key={item} label={item} active={draft.bodyType === item} onClick={() => patch({ bodyType: item })} />
              ))}
            </div>
            {draft.bodyType === "Custom" ? (
              <TextInput value={draft.customBodyType} onChange={(event) => patch({ customBodyType: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Bust size">
            <div className="flex flex-wrap gap-2">
              {BUST_SIZES.map((item) => (
                <Chip key={item} label={item} active={draft.bustSize === item} onClick={() => patch({ bustSize: item })} />
              ))}
            </div>
            {draft.bustSize === "Custom" ? (
              <TextInput value={draft.customBustSize} onChange={(event) => patch({ customBustSize: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Hip / glute build">
            <div className="flex flex-wrap gap-2">
              {HIP_BUILDS.map((item) => (
                <Chip key={item} label={item} active={draft.hipBuild === item} onClick={() => patch({ hipBuild: item })} />
              ))}
            </div>
            {draft.hipBuild === "Custom" ? (
              <TextInput value={draft.customHipBuild} onChange={(event) => patch({ customHipBuild: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Custom physical details">
            <TextArea rows={3} value={draft.customPhysicalDetails} onChange={(event) => patch({ customPhysicalDetails: event.target.value })} />
          </SectionBlock>
          <SectionBlock title="Custom face details">
            <TextArea rows={3} value={draft.customFaceDetails} onChange={(event) => patch({ customFaceDetails: event.target.value })} />
          </SectionBlock>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-5">
          <SectionBlock title="Hair style">
            <div className="flex flex-wrap gap-2">
              {HAIR_STYLES.map((item) => (
                <Chip key={item} label={item} active={draft.hairStyle === item} onClick={() => patch({ hairStyle: item })} />
              ))}
            </div>
            {draft.hairStyle === "Custom" ? (
              <TextInput value={draft.customHairStyle} onChange={(event) => patch({ customHairStyle: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Hair color">
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((item) => (
                <Chip key={item.label} label={item.label} active={draft.hairColor === item.label} onClick={() => patch({ hairColor: item.label })} />
              ))}
            </div>
            {draft.hairColor === "Custom" ? (
              <TextInput value={draft.customHairColor} onChange={(event) => patch({ customHairColor: event.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Eye color">
            <div className="flex flex-wrap gap-2">
              {EYE_COLORS.map((item) => (
                <Chip key={item.label} label={item.label} active={draft.eyeColor === item.label} onClick={() => patch({ eyeColor: item.label })} />
              ))}
            </div>
            {draft.eyeColor === "Custom" ? (
              <TextInput value={draft.customEyeColor} onChange={(event) => patch({ customEyeColor: event.target.value })} />
            ) : null}
          </SectionBlock>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-5">
          <SectionBlock title="Name">
            <TextInput value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
          </SectionBlock>
          <SectionBlock title={`Age · adults only ${MIN_AGE}–${MAX_AGE}`}>
            <div className="flex items-center gap-3">
              <button type="button" className="h-11 w-11 rounded-xl border border-[#2A2A32]" onClick={() => patch({ age: clampAge(draft.age - 1) })}>
                −
              </button>
              <div className="display flex-1 text-center text-4xl">{draft.age}</div>
              <button type="button" className="h-11 w-11 rounded-xl border border-[#2A2A32]" onClick={() => patch({ age: clampAge(draft.age + 1) })}>
                +
              </button>
            </div>
          </SectionBlock>
          {(
            [
              ["Voice", VOICES, "voice"],
              ["Personality", PERSONALITIES, "personality"],
              ["Occupation", OCCUPATIONS, "occupation"],
              ["Relationship", RELATIONSHIPS, "relationship"],
              ["Hobby", HOBBIES, "hobby"],
              ["Niche", NICHES, "niche"],
            ] as const
          ).map(([label, options, key]) => {
            const customKey = `custom${key[0].toUpperCase()}${key.slice(1)}` as
              | "customVoice"
              | "customPersonality"
              | "customOccupation"
              | "customRelationship"
              | "customHobby"
              | "customNiche";
            return (
              <SectionBlock key={key} title={label}>
                <div className="flex flex-wrap gap-2">
                  {options.map((item) => (
                    <Chip key={item} label={item} active={draft[key] === item} onClick={() => patch({ [key]: item })} />
                  ))}
                </div>
                {draft[key] === "Custom" ? (
                  <TextInput value={draft[customKey]} onChange={(event) => patch({ [customKey]: event.target.value })} />
                ) : null}
              </SectionBlock>
            );
          })}
          <SectionBlock title="Story hook">
            <TextArea rows={3} value={draft.bio} onChange={(event) => patch({ bio: event.target.value })} />
          </SectionBlock>
          <SectionBlock title="Starter story · created when you save the model">
            <div className="flex flex-wrap gap-2">
              <Chip label="None" active={!starter} onClick={() => setStarterId("")} />
              {STORY_TEMPLATES.map((template) => (
                <Chip key={template.id} label={template.title} active={starterId === template.id} onClick={() => setStarterId(template.id)} />
              ))}
            </div>
            {starter ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm leading-6 text-[#C8C8D0]">{starter.summary}</p>
                <p className="text-sm text-[#9A9AA3]">
                  {draft.name.trim() || "This model"}: {starter.leadRole}
                </p>
                {starter.duo ? (
                  <div>
                    <p className="mb-2 text-sm text-[#9A9AA3]">Partner model: {starter.partnerRole}</p>
                    {partners.length ? (
                      <div className="flex flex-wrap gap-2">
                        {partners.map((other) => (
                          <Chip key={other.id} label={other.name} active={partnerId === other.id} onClick={() => setPartnerId(other.id)} />
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#FF8A8A]">Add a second model to the roster first.</p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}
          </SectionBlock>
          {hfConnected ? (
            <SectionBlock title="Portrait · made in Higgsfield">
              <div className="mb-3 flex flex-wrap gap-2">
                {PORTRAIT_LOOKS.map((option) => (
                  <Chip key={option.id} label={option.label} active={portraitLook === option.id} onClick={() => setPortraitLook(option.id)} />
                ))}
              </div>
              <p className="mb-3 text-xs leading-5 text-[#9A9AA3]">
                {PORTRAIT_LOOKS.find((option) => option.id === portraitLook)?.note}
                {draft.style === "Anime" && portraitLook === "candid" ? " Anime models always use the editorial format." : ""}
              </p>
              <label className="flex items-start gap-3 text-sm leading-6 text-[#C8C8D0]">
                <input
                  type="checkbox"
                  className="mt-1.5"
                  checked={autoPortrait}
                  onChange={(event) => setAutoPortrait(event.target.checked)}
                />
                <span>
                  When I save, send her portrait to Higgsfield: 4 options, built from every choice above. Uses Higgsfield
                  credits. {draft.portraitUrl ? "Skipped while a portrait is attached." : ""}
                </span>
              </label>
              {model ? (
                <GhostButton
                  className="mt-3"
                  onClick={async () => {
                    await persistDraft();
                    if (await generatePortraits(model.id)) toast("Sent to Higgsfield · 4 portraits on the way");
                  }}
                >
                  Generate 4 portraits now
                </GhostButton>
              ) : null}
            </SectionBlock>
          ) : null}
          <SectionBlock title={hfConnected ? "Or upload a portrait" : "Portrait upload"}>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.append("file", file);
                const response = await fetch("/api/upload", { method: "POST", body: form });
                const data = await response.json();
                if (!response.ok) {
                  toast(data.error || "Upload failed");
                  return;
                }
                patch({ portraitUrl: data.url, masterRefPath: data.url });
                toast("Portrait attached");
              }}
            />
          </SectionBlock>
        </div>
      ) : null}

      {step === 5 ? promptPanel : null}


      {step < 5 ? (
        <VoltButton onClick={() => void saveAndNext()}>Next step →</VoltButton>
      ) : (
        <VoltButton
          onClick={async () => {
            if (!draft.name.trim()) {
              toast("Name the model first");
              onStep(4);
              return;
            }
            if (starter?.duo && !partnerId) {
              toast("Pick a partner model for the starter story");
              onStep(4);
              return;
            }
            const result = await onSave(
              { ...draft, age: clampAge(draft.age) },
              model?.id,
              starter ? { templateId: starter.id, partnerId: partnerId || undefined } : undefined,
            );
            const sent = sendPortrait && result.id && !model?.portraitJob?.requests.some((r) => !["completed", "failed", "nsfw", "canceled"].includes(r.status))
              ? await generatePortraits(result.id)
              : false;
            toast(
              [
                "Model saved",
                result.story ? `story “${result.story}” created` : "",
                sent ? "4 portraits generating in Higgsfield" : "",
              ]
                .filter(Boolean)
                .join(" · "),
            );
          }}
        >
          {sendPortrait ? "Save model & generate portraits" : "Save model"}
        </VoltButton>
      )}
    </div>
  );
}
