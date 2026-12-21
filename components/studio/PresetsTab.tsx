"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BUILT_IN_PRESETS,
  PRESET_CATEGORIES,
  fillPreset,
  fillSteps,
  parsePresets,
  type HiggsfieldPreset,
} from "@/lib/presets";
import { traits } from "@/lib/pro";
import type { Model } from "@/lib/types";
import { PromptBox } from "./Pro";
import { Chip, GhostButton, TextArea, VoltButton, copyText } from "./ui";

export function PresetsTab({ model, toast }: { model: Model; toast: (m: string) => void }) {
  const [custom, setCustom] = useState<HiggsfieldPreset[] | null>(null);
  const [filter, setFilter] = useState<string>("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/presets")
      .then((r) => r.json())
      .then((d) => {
        if (!Array.isArray(d.presets)) return;
        const checked = parsePresets(JSON.stringify(d.presets));
        if ("presets" in checked) setCustom(checked.presets);
      })
      .catch(() => undefined);
  }, []);

  const presets = custom ?? BUILT_IN_PRESETS;
  const shown = useMemo(
    () => (filter === "All" ? presets : presets.filter((p) => p.category === filter)),
    [presets, filter],
  );
  const open = presets.find((p) => p.id === openId) ?? null;

  async function save(next: HiggsfieldPreset[] | null) {
    const r = await fetch("/api/presets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ presets: next }),
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Couldn't save presets");
    setCustom(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#9A9AA3]">
          {presets.length} presets · {custom ? "your imported library" : "built-in library"} · filled for{" "}
          <span className="font-semibold text-white">{model.name}</span> ({traits(model).age})
        </p>
        <div className="flex gap-2">
          {custom ? (
            <GhostButton
              onClick={async () => {
                await save(null);
                toast("Back to the built-in presets");
              }}
            >
              Reset to built-in
            </GhostButton>
          ) : null}
          <GhostButton
            onClick={() => {
              setPaste(JSON.stringify(presets, null, 2));
              setError("");
              setImporting((v) => !v);
            }}
          >
            Import / Paste Updated JSON
          </GhostButton>
        </div>
      </div>

      {importing ? (
        <section className="studio-card space-y-3 p-4">
          <p className="text-sm text-[#9A9AA3]">
            Paste the full preset list. Each needs id, title, category, recommendedModel, steps, promptTemplate,
            aspectRatio (9:16, 3:4 or 16:9) and lastVerifiedDate. Tokens: {"{{name}} {{age}} {{hair}} {{eyes}} {{skin}} {{build}} {{outfit}} {{niche}} {{voice}}"}.
          </p>
          <TextArea rows={12} value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Preset JSON" />
          {error ? <p className="text-sm text-[#FF7A7A]">{error}</p> : null}
          <div className="flex gap-2">
            <VoltButton
              className="w-auto px-5"
              onClick={async () => {
                const checked = parsePresets(paste);
                if ("error" in checked) return setError(checked.error);
                try {
                  await save(checked.presets);
                  setImporting(false);
                  setOpenId(null);
                  toast(`Imported ${checked.presets.length} presets`);
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Couldn't save presets");
                }
              }}
            >
              Save presets
            </VoltButton>
            <GhostButton onClick={() => setImporting(false)}>Cancel</GhostButton>
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {["All", ...PRESET_CATEGORIES].map((c) => (
          <Chip key={c} label={c} active={filter === c} onClick={() => setFilter(c)} />
        ))}
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        {shown.map((p) => (
          <button
            key={p.id}
            type="button"
            data-preset={p.id}
            onClick={() => setOpenId(openId === p.id ? null : p.id)}
            className={`rounded-xl border p-3 text-left ${
              openId === p.id ? "border-[#D4FF39] bg-[#16161B]" : "border-[#2A2A32] bg-[#0D0D10]"
            }`}
          >
            <p className="font-semibold">{p.title}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-full bg-[#D4FF39] px-2 py-0.5 font-bold text-[#101013]">{p.recommendedModel}</span>
              <span className="rounded-full border border-[#2A2A32] px-2 py-0.5 text-[#9A9AA3]">{p.category}</span>
              <span className="rounded-full border border-[#2A2A32] px-2 py-0.5 text-[#9A9AA3]">{p.aspectRatio}</span>
            </div>
          </button>
        ))}
        {shown.length === 0 ? <p className="text-sm text-[#9A9AA3]">No presets in this category yet.</p> : null}
      </div>

      {open ? (
        <div className="space-y-3">
          <section className="studio-card space-y-2 p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">Steps in Higgsfield</h3>
              <span className="text-[11px] text-[#9A9AA3]">
                {open.lastVerifiedDate ? `Last checked ${open.lastVerifiedDate}` : "Not checked against Higgsfield yet"}
              </span>
            </div>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-[#E8E8EE]">
              {fillSteps(open, model).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </section>
          <PromptBox
            title={open.title}
            hint={`${open.recommendedModel} · ${open.aspectRatio} · edit before copying if you like`}
            text={fillPreset(open, model)}
            toast={toast}
            rows={14}
          />
          <GhostButton
            onClick={async () => {
              await copyText(JSON.stringify({ ...open, filledPrompt: fillPreset(open, model) }, null, 2));
              toast("Preset JSON copied");
            }}
          >
            Copy as JSON
          </GhostButton>
        </div>
      ) : (
        <p className="text-sm text-[#9A9AA3]">Tap a preset to fill it with {model.name}&apos;s look.</p>
      )}
    </div>
  );
}
