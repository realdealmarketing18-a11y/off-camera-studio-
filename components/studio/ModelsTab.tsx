"use client";

import { useState } from "react";
import { clampAge, MAX_AGE, MIN_AGE } from "@/lib/age";
import { buildCharacterCard } from "@/lib/prompts";
import type { Model } from "@/lib/types";
import { GhostButton, SectionBlock, TextArea, TextInput, VoltButton, downloadFile } from "./ui";

export function ModelsTab({
  models,
  editingId,
  onEdit,
  onSave,
  onDuplicate,
  onDelete,
  onSelect,
  onCreate,
  toast,
}: {
  models: Model[];
  editingId: string | null;
  onEdit: (id: string | null) => void;
  onSave: (id: string, patch: Partial<Model>) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onSelect: (id: string) => void;
  onCreate?: () => void;
  toast: (message: string) => void;
}) {
  const editing = models.find((model) => model.id === editingId) ?? null;
  if (editing) {
    return <ModelEditor model={editing} onCancel={() => onEdit(null)} onSave={onSave} toast={toast} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="display text-5xl leading-none">My Roster</h1>
        <VoltButton className="w-auto px-4" onClick={() => onCreate?.()}>
          New model
        </VoltButton>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {models.map((model) => (
          <SectionBlock key={model.id} title={model.name} hint={`${model.age} · AI-generated`}>
            <div className="flex gap-3">
              <button type="button" onClick={() => onSelect(model.id)} className="h-28 w-20 overflow-hidden rounded-xl bg-[#0D0D10]">
                {model.portraitUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={model.portraitUrl} alt="" className="h-full w-full object-cover" />
                ) : null}
              </button>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-3 text-sm text-[#9A9AA3]">{model.bio}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton className="px-3 py-2 text-xs" onClick={() => onEdit(model.id)}>
                    Edit
                  </GhostButton>
                  <GhostButton className="px-3 py-2 text-xs" onClick={() => onDuplicate(model.id)}>
                    Duplicate
                  </GhostButton>
                  <GhostButton
                    className="px-3 py-2 text-xs"
                    onClick={() => downloadFile(`${model.id}.json`, JSON.stringify(model, null, 2), "application/json")}
                  >
                    JSON
                  </GhostButton>
                  <GhostButton
                    className="px-3 py-2 text-xs"
                    onClick={() => downloadFile(`${model.id}.md`, buildCharacterCard(model), "text/markdown")}
                  >
                    Markdown
                  </GhostButton>
                  {model.locked ? null : (
                    <GhostButton className="px-3 py-2 text-xs" onClick={() => onDelete(model.id)}>
                      Delete
                    </GhostButton>
                  )}
                </div>
              </div>
            </div>
          </SectionBlock>
        ))}
      </div>
    </div>
  );
}

function ModelEditor({
  model,
  onCancel,
  onSave,
  toast,
}: {
  model: Model;
  onCancel: () => void;
  onSave: (id: string, patch: Partial<Model>) => Promise<void>;
  toast: (message: string) => void;
}) {
  const [draft, setDraft] = useState(model);

  return (
    <div className="space-y-4">
      <h1 className="display text-4xl">{model.name}</h1>
      <SectionBlock title="Name">
        <TextInput value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
      </SectionBlock>
      <SectionBlock title={`Age · ${MIN_AGE}–${MAX_AGE}`}>
        <TextInput
          type="number"
          min={MIN_AGE}
          max={MAX_AGE}
          value={draft.age}
          onChange={(event) => setDraft({ ...draft, age: clampAge(Number(event.target.value)) })}
        />
      </SectionBlock>
      <SectionBlock title="Story hook">
        <TextArea rows={3} value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} />
      </SectionBlock>
      <SectionBlock title="Portrait upload">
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
            setDraft((current) => ({ ...current, portraitUrl: data.url, masterRefPath: data.url }));
          }}
        />
      </SectionBlock>
      <div className="flex gap-2">
        <GhostButton onClick={onCancel}>Cancel</GhostButton>
        <VoltButton
          className="w-auto"
          onClick={async () => {
            await onSave(model.id, draft);
            toast("Model updated");
            onCancel();
          }}
        >
          Save changes
        </VoltButton>
      </div>
    </div>
  );
}
