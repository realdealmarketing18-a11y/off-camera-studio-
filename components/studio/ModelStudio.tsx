"use client";

import { Play, Shuffle, Square } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ETHNICITIES, EYE_COLORS, HAIR_COLORS, HAIR_STYLES, NICHES, PERSONALITIES, SKIN_TONES, VOICES } from "@/lib/catalog";
import {
  BODY_CARDS,
  ETHNICITY_TONES,
  HAIR_STYLE_HINTS,
  NAME_SUGGESTIONS,
  OUTFIT_VIBES,
  PHOTO_STYLES,
  PRO_MAX_AGE,
  PRO_MIN_AGE,
  lockProAge,
  voiceScript,
} from "@/lib/pro";
import { previewVoice, stopVoice } from "@/lib/voice";
import { emptyDraft } from "@/lib/seed";
import type { Model } from "@/lib/types";
import { ChevronBar } from "./ChevronBar";
import { Chip, GhostButton, SectionBlock, TextInput, VoltButton } from "./ui";

type Draft = ReturnType<typeof emptyDraft>;

/** A tappable visual card. */
function Card({ active, onClick, children, className = "" }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border text-left transition-colors ${
        active ? "border-[#D4FF39] bg-[#1B1F10]" : "border-[#2A2A32] bg-[#16161B] hover:border-[#4A4A55]"
      } ${className}`}
    >
      <span
        className={`absolute right-2.5 top-2.5 z-10 h-3.5 w-3.5 rounded-full border ${
          active ? "border-[#D4FF39] bg-[#D4FF39]" : "border-[#9A9AA3] bg-[#16161B]/70"
        }`}
      />
      {children}
    </button>
  );
}

/** A colour dot with its name underneath. */
function Dot({ hex, label, active, onClick }: { hex: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} aria-label={label} onClick={onClick} className="flex w-[64px] flex-col items-center gap-1.5">
      <span
        className={`h-10 w-10 rounded-full border-2 ${active ? "border-[#D4FF39] ring-2 ring-[#D4FF39]/40" : "border-[#2A2A32]"}`}
        style={{ background: label === "Custom" ? "conic-gradient(#E9A7BC,#D4A75A,#4B7B54,#4C82B5,#765CA8,#E9A7BC)" : hex }}
      />
      <span className={`text-center text-[10px] leading-3 ${active ? "text-[#D4FF39]" : "text-[#9A9AA3]"}`}>{label}</span>
    </button>
  );
}

function StepTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-[#9A9AA3]">{hint}</p>
    </div>
  );
}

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
    photoStyle: model.photoStyle ?? "Realistic Editorial",
    outfitVibe: model.outfitVibe ?? "Niche default",
    customOutfitVibe: model.customOutfitVibe ?? "",
  };
}

export function ModelStudio({
  model,
  step,
  onStep,
  onSave,
  toast,
  hub,
}: {
  model: Model | null;
  step: number;
  onStep: (step: number) => void;
  onSave: (draft: Draft, id?: string) => Promise<void>;
  toast: (message: string) => void;
  /** step 6: pipeline + backed prompts */
  hub: ReactNode;
}) {
  const [draft, setDraft] = useState<Draft>(draftFromModel(model));
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setDraft(draftFromModel(model));
  }, [model]);

  useEffect(() => () => stopVoice(), []);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function clean(d: Draft): Draft {
    // Wizard models are always adult women in their late 20s.
    return { ...d, age: lockProAge(d.age), gender: "Female", style: d.style === "Anime" ? "Anime" : "Realistic" };
  }

  async function persistDraft() {
    if (!model) return;
    await onSave(clean(draft), model.id);
  }

  async function goToStep(next: number) {
    if (next === 6 && !draft.name.trim()) {
      toast("Name the model first");
      onStep(5);
      return;
    }
    await persistDraft();
    onStep(next);
  }

  async function playVoice() {
    if (speaking) {
      stopVoice();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      const first = draft.name.trim().split(" ")[0] || "your model";
      await previewVoice(draft.voice, voiceScript({ ...(model as Model), ...draft, name: first } as Model));
    } catch (error) {
      toast(error instanceof Error ? error.message : "Voice preview failed");
    } finally {
      setSpeaking(false);
    }
  }

  const sample = model?.portraitUrl || "models/saylor.png";

  return (
    <div className="space-y-4">
      <h1 className="display hidden text-5xl leading-none lg:block">Create your model</h1>
      <ChevronBar step={step} onChange={(next) => void goToStep(next)} />

      {step === 1 ? (
        <div className="space-y-4">
          <StepTitle title="Style" hint="How her photos should feel. Tap one — you can change it any time." />
          <div className="grid grid-cols-3 gap-2 md:gap-3">
            {PHOTO_STYLES.map((item) => (
              <Card key={item.id} active={draft.photoStyle === item.id} onClick={() => patch({ photoStyle: item.id })}>
                <div className="relative h-[150px] bg-[#0D0D10] md:h-[260px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sample} alt="" className={`h-full w-full object-cover object-top ${item.filter}`} />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D0D10] via-[#0D0D10]/80 to-transparent p-2.5 pt-8 md:p-3">
                    <p className="text-sm font-semibold leading-4">{item.id}</p>
                    <p className="mt-1 hidden text-xs text-[#C8C8D0] md:block">{item.hint}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <p className="text-xs text-[#9A9AA3] md:hidden">{PHOTO_STYLES.find((s) => s.id === draft.photoStyle)?.hint}</p>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-5">
          <StepTitle title="Look" hint="Pick her heritage — the skin tone follows, and you can fine-tune it below." />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {ETHNICITIES.map((item) => {
              const tone = ETHNICITY_TONES[item];
              return (
                <Card
                  key={item}
                  active={draft.ethnicity === item}
                  onClick={() => patch(tone && tone.skin !== "Custom" ? { ethnicity: item, skinTone: tone.skin } : { ethnicity: item })}
                  className="p-3"
                >
                  <span className="mb-2 block h-8 w-8 rounded-full border border-white/10" style={{ background: tone?.hex }} />
                  <span className="text-sm font-semibold">{item}</span>
                </Card>
              );
            })}
          </div>
          {draft.ethnicity === "Custom" ? (
            <TextInput placeholder="Describe her heritage" value={draft.customEthnicity} onChange={(e) => patch({ customEthnicity: e.target.value })} />
          ) : null}
          <SectionBlock title="Skin tone">
            <div className="flex flex-wrap gap-1">
              {SKIN_TONES.map((tone) => (
                <Dot key={tone.label} hex={tone.hex} label={tone.label} active={draft.skinTone === tone.label} onClick={() => patch({ skinTone: tone.label })} />
              ))}
            </div>
            {draft.skinTone === "Custom" ? (
              <TextInput placeholder="Describe her skin tone" value={draft.customSkinTone} onChange={(e) => patch({ customSkinTone: e.target.value })} />
            ) : null}
          </SectionBlock>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-5">
          <StepTitle title="Face & Hair" hint="Hair style, hair colour and eyes. Defaults are already picked." />
          <SectionBlock title="Hair style">
            <div className="grid grid-cols-4 gap-2">
              {HAIR_STYLES.map((item) => (
                <Card key={item} active={draft.hairStyle === item} onClick={() => patch({ hairStyle: item })} className="px-2.5 py-3">
                  <span className="block text-sm font-semibold">{item}</span>
                  <span className="block text-[10px] leading-3 text-[#9A9AA3]">{HAIR_STYLE_HINTS[item]}</span>
                </Card>
              ))}
            </div>
            {draft.hairStyle === "Custom" ? (
              <TextInput placeholder="Describe her hair style" value={draft.customHairStyle} onChange={(e) => patch({ customHairStyle: e.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Hair colour">
            <div className="flex flex-wrap gap-1">
              {HAIR_COLORS.map((item) => (
                <Dot key={item.label} hex={item.hex} label={item.label} active={draft.hairColor === item.label} onClick={() => patch({ hairColor: item.label })} />
              ))}
            </div>
            {draft.hairColor === "Custom" ? (
              <TextInput placeholder="Describe her hair colour" value={draft.customHairColor} onChange={(e) => patch({ customHairColor: e.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Eye colour">
            <div className="flex flex-wrap gap-1">
              {EYE_COLORS.map((item) => (
                <Dot key={item.label} hex={item.hex} label={item.label} active={draft.eyeColor === item.label} onClick={() => patch({ eyeColor: item.label })} />
              ))}
            </div>
            {draft.eyeColor === "Custom" ? (
              <TextInput placeholder="Describe her eye colour" value={draft.customEyeColor} onChange={(e) => patch({ customEyeColor: e.target.value })} />
            ) : null}
          </SectionBlock>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-5">
          <StepTitle title="Body & Silhouette" hint="Every model is a fictional adult woman in her late 20s." />
          <div className="grid gap-2 sm:grid-cols-3">
            {BODY_CARDS.map((item) => (
              <Card key={item.id} active={draft.bodyType === item.id} onClick={() => patch({ bodyType: item.id })} className="p-4">
                <span className="block text-base font-semibold">{"label" in item ? item.label : item.id}</span>
                <span className="mt-1 block text-xs text-[#9A9AA3]">{item.hint}</span>
              </Card>
            ))}
          </div>
          <SectionBlock title={`Age · locked to late 20s (${PRO_MIN_AGE}–${PRO_MAX_AGE})`}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Younger"
                className="h-11 w-11 rounded-xl border border-[#2A2A32] disabled:opacity-30"
                disabled={lockProAge(draft.age) <= PRO_MIN_AGE}
                onClick={() => patch({ age: lockProAge(draft.age - 1) })}
              >
                −
              </button>
              <div className="flex-1 text-center">
                <div className="display text-4xl">{lockProAge(draft.age)}</div>
                <div className="text-xs text-[#9A9AA3]">Late 20s adult woman</div>
              </div>
              <button
                type="button"
                aria-label="Older"
                className="h-11 w-11 rounded-xl border border-[#2A2A32] disabled:opacity-30"
                disabled={lockProAge(draft.age) >= PRO_MAX_AGE}
                onClick={() => patch({ age: lockProAge(draft.age + 1) })}
              >
                +
              </button>
            </div>
          </SectionBlock>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="space-y-5">
          <StepTitle title="Voice & Personality" hint="Name, niche and vibe — then listen to her voice." />
          <SectionBlock title="Name">
            <div className="flex gap-2">
              <TextInput value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Her name" />
              <GhostButton
                aria-label="Suggest a name"
                onClick={() => {
                  const options = NAME_SUGGESTIONS.filter((n) => n !== draft.name);
                  patch({ name: options[Math.floor(Math.random() * options.length)] });
                }}
              >
                <Shuffle size={16} />
              </GhostButton>
            </div>
          </SectionBlock>
          <SectionBlock title="Niche">
            <div className="flex flex-wrap gap-2">
              {NICHES.map((item) => (
                <Chip key={item} label={item} active={draft.niche === item} onClick={() => patch({ niche: item })} />
              ))}
            </div>
            {draft.niche === "Custom" ? <TextInput placeholder="Her niche" value={draft.customNiche} onChange={(e) => patch({ customNiche: e.target.value })} /> : null}
          </SectionBlock>
          <SectionBlock title="Personality">
            <div className="flex flex-wrap gap-2">
              {PERSONALITIES.map((item) => (
                <Chip key={item} label={item} active={draft.personality === item} onClick={() => patch({ personality: item })} />
              ))}
            </div>
            {draft.personality === "Custom" ? (
              <TextInput placeholder="Her personality" value={draft.customPersonality} onChange={(e) => patch({ customPersonality: e.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Outfit vibe" hint="“Niche default” dresses her to match her niche.">
            <div className="flex flex-wrap gap-2">
              {OUTFIT_VIBES.map((item) => (
                <Chip key={item} label={item} active={(draft.outfitVibe || "Niche default") === item} onClick={() => patch({ outfitVibe: item })} />
              ))}
            </div>
            {draft.outfitVibe === "Custom" ? (
              <TextInput placeholder="Describe her outfit" value={draft.customOutfitVibe ?? ""} onChange={(e) => patch({ customOutfitVibe: e.target.value })} />
            ) : null}
          </SectionBlock>
          <SectionBlock title="Voice">
            <div className="flex flex-wrap gap-2">
              {VOICES.map((item) => (
                <Chip key={item} label={item} active={draft.voice === item} onClick={() => patch({ voice: item })} />
              ))}
            </div>
            {draft.voice === "Custom" ? <TextInput placeholder="Describe her voice" value={draft.customVoice} onChange={(e) => patch({ customVoice: e.target.value })} /> : null}
            <button
              type="button"
              onClick={() => void playVoice()}
              className="flex items-center gap-2 rounded-full border border-[#D4FF39] px-4 py-2.5 text-sm font-semibold text-[#D4FF39]"
            >
              {speaking ? <Square size={14} /> : <Play size={14} />}
              {speaking ? "Stop preview" : "Play Voice Preview"}
            </button>
          </SectionBlock>
          <SectionBlock title="Portrait (optional)" hint="Upload her best photo — it becomes her cover and reference.">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="text-sm"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.append("file", file);
                const response = await fetch("/api/upload", { method: "POST", body: form });
                const data = await response.json().catch(() => ({}));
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

      {step === 6 ? hub : null}

      <div className="sticky bottom-[calc(68px+env(safe-area-inset-bottom))] z-30 -mx-4 flex gap-2 border-t border-[#2A2A32] bg-[#0D0D10]/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border">
        {step > 1 ? (
          <GhostButton onClick={() => void goToStep(step - 1)}>← Back</GhostButton>
        ) : null}
        {step < 6 ? (
          <VoltButton onClick={() => void goToStep(step + 1)}>{step === 5 ? "Save & open pipeline →" : "Next →"}</VoltButton>
        ) : (
          <VoltButton
            onClick={async () => {
              if (!draft.name.trim()) {
                toast("Name the model first");
                onStep(5);
                return;
              }
              await onSave(clean(draft), model?.id);
              toast("Model saved");
            }}
          >
            Save model
          </VoltButton>
        )}
      </div>
    </div>
  );
}
