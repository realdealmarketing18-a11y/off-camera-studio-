"use client";

import { Camera, Check, Copy, Dices, ImageIcon, Lock, TriangleAlert, Video, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CAMERA_MOVES,
  FORMATS,
  QUALITY,
  STUDIO_ACTIONS,
  STUDIO_OUTFITS,
  STUDIO_SCENES,
  addRecent,
  buildStudioPrompt,
  byId,
  defaultSetup,
  lintPrompt,
  loadRecent,
  missingLocks,
  outfitLabel,
  withPhoto,
  surprise,
  withMedium,
  type PickItem,
  type Setup,
} from "@/lib/studioPresets";
import type { Model } from "@/lib/types";
import { Chip, GhostButton, TextArea, TextInput, copyText, savePicture } from "./ui";

type Slot = "action" | "scene";
const SLOTS: { id: Slot; label: string; items: PickItem[] }[] = [
  { id: "action", label: "Action", items: withPhoto(STUDIO_ACTIONS) },
  { id: "scene", label: "Scene", items: withPhoto(STUDIO_SCENES) },
];

function Photo({ src }: { src: string | null }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
  ) : (
    <span className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-page text-muted">
      <Camera size={20} />
      <span className="text-[11px]">Photo needed</span>
    </span>
  );
}

function Heading({ children }: { children: string }) {
  return <h3 className="text-sm font-semibold text-ink">{children}</h3>;
}

export function GenerateTab({
  models,
  selectedId,
  onSelect,
  onOpenPipeline,
  toast,
}: {
  models: Model[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenPipeline: () => void;
  toast: (m: string) => void;
}) {
  const cast = useMemo(
    // Every outfit and pose here is written for a woman.
    () => models.filter((m) => m.gender !== "Male").sort((a, z) => Number(Boolean(z.portraitUrl)) - Number(Boolean(a.portraitUrl))),
    [models],
  );
  const [setup, setSetup] = useState<Setup>(() => defaultSetup(cast.find((m) => m.id === selectedId)?.id ?? cast[0]?.id ?? ""));
  const [open, setOpen] = useState<Slot | null>(null);
  const [recent, setRecent] = useState<Setup[]>([]);
  const model = cast.find((m) => m.id === setup.modelId) ?? cast[0];
  const built = useMemo(() => (model ? buildStudioPrompt(setup, model) : ""), [setup, model]);
  const [text, setText] = useState(built);

  useEffect(() => setText(built), [built]);
  useEffect(() => setRecent(loadRecent()), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!model) return <p className="py-16 text-center text-sm text-muted">Add a female model to your roster first.</p>;

  const set = (patch: Partial<Setup>) => setSetup((s) => ({ ...s, ...patch }));
  const issues = lintPrompt(text, setup, model);
  const locks = setup.medium === "video" ? missingLocks(model) : [];
  const quality = byId(QUALITY, setup.quality);
  const first = model.name.split(" ")[0];
  const sheet = SLOTS.find((s) => s.id === open);

  return (
    <div className="space-y-6" data-testid="generate">
      <div className="flex items-end justify-between gap-3">
        <h2 className="display text-4xl leading-none">Generate</h2>
        <GhostButton className="px-3 py-2" onClick={() => setSetup(surprise)}>
          <Dices size={16} /> Surprise me
        </GhostButton>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl border border-line p-1">
        {(["photo", "video"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={setup.medium === m}
            onClick={() => setup.medium !== m && setSetup((s) => withMedium(s, m))}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm ${
              setup.medium === m ? "bg-ink font-bold text-page" : "text-ink"
            }`}
          >
            {m === "photo" ? <ImageIcon size={16} /> : <Video size={16} />}
            {m === "photo" ? "Photo" : "Video"}
          </button>
        ))}
      </div>

      <section className="space-y-2">
        <Heading>Model</Heading>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
          {cast.map((m) => {
            const on = m.id === model.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  const d = defaultSetup(m.id);
                  set({ modelId: m.id, scene: d.scene, outfit: d.outfit, ownOutfit: undefined });
                  onSelect(m.id);
                }}
                className={`w-[84px] shrink-0 overflow-hidden rounded-xl border-2 bg-card text-left ${on ? "border-ink" : "border-line"}`}
              >
                <span className="block aspect-[3/4] w-full">
                  <Photo src={m.portraitUrl || null} />
                </span>
                <span className={`block truncate px-2 py-1.5 text-center text-xs ${on ? "font-bold text-accent" : "text-ink"}`}>
                  {m.name.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2">
        <Heading>{`${first}'s outfit`}</Heading>
        <p className="text-xs text-muted">The photos show the clothes. The picture you make will be {first}.</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" data-testid="outfits">
          {withPhoto(STUDIO_OUTFITS).map((o) => {
            const on = !setup.ownOutfit && setup.outfit === o.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => set({ outfit: o.id, ownOutfit: undefined })}
                className={`flex flex-col overflow-hidden rounded-xl border-2 bg-card text-left ${on ? "border-ink" : "border-line"}`}
              >
                <span className="block aspect-[4/5] w-full shrink-0">
                  <Photo src={o.photo} />
                </span>
                <span className={`block px-2 py-1.5 text-xs leading-4 ${on ? "font-bold text-accent" : "text-ink"}`}>{o.label}</span>
              </button>
            );
          })}
        </div>
        <TextInput
          aria-label="Your own outfit"
          placeholder="Or type your own outfit"
          value={setup.ownOutfit ?? ""}
          onChange={(e) => set({ ownOutfit: e.target.value || undefined })}
          className="text-base"
        />
      </section>

      <section className="space-y-2">
        <Heading>Action and scene</Heading>
        <div className="grid grid-cols-2 gap-2">
          {SLOTS.map((slot) => {
            const item = byId(slot.items, setup[slot.id]);
            return (
              <button
                key={slot.id}
                type="button"
                data-slot={slot.id}
                onClick={() => setOpen(slot.id)}
                className="flex flex-col overflow-hidden rounded-xl border border-line bg-card text-left"
              >
                <span className="block aspect-[4/3] w-full shrink-0">
                  <Photo src={item.photo} />
                </span>
                <span className="block px-2.5 py-2">
                  <span className="block text-[11px] text-muted">{slot.label}</span>
                  <span className="block text-[13px] font-semibold leading-4 text-ink">{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {setup.medium === "video" ? (
        <section className="space-y-2">
          <Heading>Camera move</Heading>
          <div className="flex flex-wrap gap-2">
            {CAMERA_MOVES.map((c) => (
              <Chip key={c.id} label={c.label} active={setup.camera === c.id} onClick={() => set({ camera: c.id })} />
            ))}
          </div>
          <label className="flex items-center gap-3 py-1 text-sm text-ink">
            <input
              type="checkbox"
              checked={setup.episode1}
              onChange={(e) => set({ episode1: e.target.checked })}
              className="h-5 w-5 accent-ink"
            />
            This is Episode 1 (adds the 3-second hook)
          </label>
        </section>
      ) : null}

      <section className="space-y-2">
        <Heading>Quality</Heading>
        <div className="grid grid-cols-2 gap-2">
          {QUALITY.filter((q) => q.kind === setup.medium).map((q) => (
            <button
              key={q.id}
              type="button"
              aria-pressed={setup.quality === q.id}
              onClick={() => set({ quality: q.id })}
              className={`flex flex-col rounded-xl border p-3 text-left ${setup.quality === q.id ? "border-ink bg-card" : "border-line"}`}
            >
              <span className="block text-sm font-semibold text-ink">{q.label}</span>
              <span className="mt-0.5 block text-xs text-soft">{q.output}</span>
              <span className="mt-1.5 block text-xs text-muted">
                {q.credits ? `About ${q.credits} credits` : "Check the price in Higgsfield"}
              </span>
            </button>
          ))}
        </div>
      </section>

      {setup.medium === "photo" ? (
        <section className="space-y-2">
          <Heading>Prompt format</Heading>
          <div className="flex flex-wrap gap-2">
            {FORMATS.filter((f) => f.kind === "photo").map((f) => (
              <Chip key={f.id} label={f.label} active={setup.format === f.id} onClick={() => set({ format: f.id })} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="studio-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <Heading>Your prompt</Heading>
          {text !== built ? (
            <button type="button" className="text-xs text-muted underline" onClick={() => setText(built)}>
              Undo my edits
            </button>
          ) : null}
        </div>
        <TextArea aria-label="Prompt" rows={11} value={text} onChange={(e) => setText(e.target.value)} className="text-base leading-6 md:text-sm" />

        {issues.length ? (
          <div role="alert" className="space-y-1 rounded-xl border border-danger/40 p-3 text-sm text-danger">
            <p className="flex items-center gap-2 font-semibold">
              <TriangleAlert size={15} /> Fix before copying
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {issues.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-soft">
            <Check size={15} className="text-accent" /> Passes every guardrail
          </p>
        )}

        {locks.length ? (
          <div className="space-y-3 rounded-xl border border-line p-3 text-sm">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Lock size={15} /> Finish these before making video
            </p>
            <ul className="list-disc pl-5 text-soft">
              {locks.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <GhostButton
              className="w-full"
              onClick={() => {
                onSelect(model.id);
                onOpenPipeline();
              }}
            >
              Open {first}&apos;s Pipeline
            </GhostButton>
          </div>
        ) : null}

        {setup.medium === "photo" && model.portraitUrl ? (
          <div className="space-y-3 rounded-xl border border-line p-3" data-attach>
            <p className="text-sm font-semibold text-ink">Attach {model.sheetUrl ? "these with" : "this with"} the prompt, or the picture won&apos;t be {first}</p>
            <div className="flex gap-3">
              {[["photo", model.portraitUrl], ["body sheet", model.sheetUrl]].map(([label, src]) =>
                src ? (
                  <button
                    key={label}
                    type="button"
                    className="w-[92px] text-center text-xs font-semibold text-ink"
                    onClick={async () => {
                      const saved = await savePicture(src, `${first}-${label}`.toLowerCase().replace(" ", "-")).catch(() => false);
                      toast(saved ? `${first}'s ${label} saved` : "Press and hold the picture to save it");
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`${first}'s ${label}`} className="aspect-[3/4] w-full rounded-lg border border-line object-cover object-top" />
                    <span className="mt-1 block py-1 underline">Save {label}</span>
                  </button>
                ) : null,
              )}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          disabled={issues.length > 0 || locks.length > 0}
          onClick={async () => {
            try {
              await copyText(text);
              setRecent(addRecent(setup));
              toast("Prompt copied");
            } catch {
              toast("Couldn't copy. Select the text and copy it");
            }
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-bold text-page disabled:opacity-30"
        >
          <Copy size={16} /> Copy prompt
        </button>
        <p className="text-xs leading-5 text-muted">
          {setup.medium === "video" ? `Attach ${first}'s start frame and character sheet when you paste it. ` : ""}
          {quality.credits ? `About ${quality.credits} credits for ${quality.output}. ` : ""}Copying is free. Nothing is posted or charged from here.
        </p>
      </section>

      {recent.some((r) => cast.some((m) => m.id === r.modelId)) ? (
        <section className="space-y-2">
          <Heading>Recent setups</Heading>
          {recent.filter((r) => cast.some((m) => m.id === r.modelId)).map((r) => (
            <div key={JSON.stringify(r)} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
              <p className="min-w-0 text-sm leading-5 text-ink">
                {models.find((m) => m.id === r.modelId)?.name.split(" ")[0]} · {byId(STUDIO_SCENES, r.scene).label}
                <span className="block text-xs text-muted">
                  {outfitLabel(r)} · {byId(STUDIO_ACTIONS, r.action).label} · {r.medium === "video" ? "Video" : "Photo"}
                </span>
              </p>
              <GhostButton
                className="shrink-0 px-3 py-2"
                onClick={() => {
                  setSetup(r);
                  onSelect(r.modelId);
                  document.querySelector('[data-testid="generate"]')?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Reuse
              </GhostButton>
            </div>
          ))}
        </section>
      ) : null}

      {sheet ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 md:items-center md:p-6" onClick={() => setOpen(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Choose ${sheet.label.toLowerCase()}`}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-xl flex-col rounded-t-2xl border border-line bg-card md:rounded-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3">
              <h3 className="font-semibold">
                {sheet.label} for {first}
              </h3>
              <button type="button" aria-label="Close" autoFocus className="p-2" onClick={() => setOpen(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="grid min-h-0 auto-rows-max grid-cols-2 gap-3 overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:grid-cols-3">
              {sheet.items.map((item) => {
                const on = setup[sheet.id] === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-pick={item.id}
                    aria-pressed={on}
                    onClick={() => {
                      set({ [sheet.id]: item.id });
                      setOpen(null);
                    }}
                    className={`flex flex-col overflow-hidden rounded-xl border-2 text-left ${on ? "border-ink" : "border-line"}`}
                  >
                    <span className="block aspect-[4/5] w-full shrink-0">
                      <Photo src={item.photo} />
                    </span>
                    <span className="block px-3 py-2 text-sm font-semibold leading-5 text-ink">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
