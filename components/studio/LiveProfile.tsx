"use client";

import { Download, IdCard } from "lucide-react";
import type { Model } from "@/lib/types";
import { GhostButton, LookLockToggle } from "./ui";

export function LiveProfile({
  model,
  lookLock,
  onToggleLock,
  onCharacterCard,
  onExportPrompts,
}: {
  model: Model | null;
  lookLock: boolean;
  onToggleLock: () => void;
  onCharacterCard: () => void;
  onExportPrompts: () => void;
}) {
  if (!model) {
    return (
      <aside className="studio-card p-4">
        <p className="text-sm text-[#9A9AA3]">Select a model to preview.</p>
      </aside>
    );
  }

  return (
    <aside className="space-y-3">
      <p className="flex items-center gap-2 text-sm text-white">
        <span className="h-2 w-2 rounded-full bg-[#D4FF39]" />
        Live model profile
      </p>
      <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-[#2A2A32] bg-[#16161B]">
        {model.portraitUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={model.portraitUrl} alt={model.name} className="h-full w-full object-cover object-top" />
        ) : (
          <div className="grid h-full place-items-center text-sm text-[#9A9AA3]">No portrait yet</div>
        )}
      </div>
      <div>
        <h2 className="display text-[1.85rem] leading-none">{model.name}</h2>
        <p className="mt-2 text-sm text-[#9A9AA3]">{model.age} · AI-generated</p>
      </div>
      <LookLockToggle on={lookLock} onToggle={onToggleLock} />
      <GhostButton className="w-full justify-between" onClick={onCharacterCard}>
        <span className="flex items-center gap-2">
          <IdCard size={16} />
          Character card
        </span>
        <span>→</span>
      </GhostButton>
      <GhostButton className="w-full justify-between" onClick={onExportPrompts}>
        <span className="flex items-center gap-2">
          <Download size={16} />
          Export prompts
        </span>
        <span>→</span>
      </GhostButton>
    </aside>
  );
}
