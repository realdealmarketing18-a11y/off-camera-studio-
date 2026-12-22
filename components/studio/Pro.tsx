"use client";

import { Check, Copy, Lock, Play, Square } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CHAIN_STEPS,
  candidPrompt,
  jsonPrompt,
  monetizationKit,
  prosePrompt,
  referenceMap,
  sheetPrompt,
  storyboardPrompt,
  traits,
  videoPrompt,
  voiceLockText,
  voiceScript,
  type RefMode,
} from "@/lib/pro";
import type { Model, PipelineState } from "@/lib/types";
import { previewVoice, stopVoice } from "@/lib/voice";
import { Chip, copyText } from "./ui";

const DEFAULT_PIPE: PipelineState = { voiceLock: false, sheet: false, storyboard: false, mode: "one" };

export function pipelineOf(model: Model): PipelineState {
  return { ...DEFAULT_PIPE, ...(model.pipeline ?? {}) };
}

export function gatesOpen(p: PipelineState) {
  return p.voiceLock && p.sheet && p.storyboard;
}

/* ------------------------------------------------------------ prompt box */

/** Auto-filled, editable prompt with one-tap Copy. Edits reset when the source changes. */
export function PromptBox({
  title,
  hint,
  text,
  toast,
  locked,
  rows = 10,
}: {
  title: string;
  hint?: string;
  text: string;
  toast: (m: string) => void;
  locked?: ReactNode;
  rows?: number;
}) {
  const [value, setValue] = useState(text);
  useEffect(() => setValue(text), [text]);
  const edited = value !== text;
  return (
    <section className="studio-card space-y-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{title}</h3>
          {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {edited ? (
            <button type="button" className="text-xs text-muted underline" onClick={() => setValue(text)}>
              Reset
            </button>
          ) : null}
          <button
            type="button"
            disabled={Boolean(locked)}
            onClick={async () => {
              try {
                await copyText(value);
                toast(`${title} copied`);
              } catch {
                toast("Couldn't copy — select the text and copy it");
              }
            }}
            className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-bold text-page disabled:opacity-30"
          >
            <Copy size={13} /> Copy
          </button>
        </div>
      </div>
      {locked ? (
        <div className="flex items-start gap-2 rounded-xl border border-line bg-page p-3 text-sm text-soft">
          <Lock size={16} className="mt-0.5 shrink-0 text-accent" />
          <div>{locked}</div>
        </div>
      ) : (
        <textarea
          aria-label={title}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={rows}
          spellCheck={false}
          className="w-full rounded-xl border border-line bg-page p-3 font-mono text-xs leading-5 text-ink focus:border-ink focus:outline-none"
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------- pipeline */

function StepCard({
  n,
  title,
  gate,
  done,
  onDone,
  children,
}: {
  n: number;
  title: string;
  gate?: boolean;
  done?: boolean;
  onDone?: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <section className={`studio-card space-y-3 p-4 ${done ? "border-ink/60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
              done ? "bg-ink text-page" : "border border-line text-ink"
            }`}
          >
            {done ? <Check size={16} /> : n}
          </span>
          <div>
            <h3 className="font-semibold leading-5">
              Step {n}: {title}
            </h3>
            {gate ? <p className="text-[11px] uppercase tracking-[0.14em] text-accent">Mandatory gate</p> : null}
          </div>
        </div>
        {onDone ? (
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs text-soft">
            <input type="checkbox" className="h-5 w-5 accent-ink" checked={Boolean(done)} onChange={(e) => onDone(e.target.checked)} />
            Done
          </label>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function PipelinePanel({
  model,
  models,
  onSaveModel,
  toast,
}: {
  model: Model;
  models: Model[];
  onSaveModel: (id: string, patch: Partial<Model>) => Promise<void>;
  toast: (m: string) => void;
}) {
  const [pipe, setPipe] = useState<PipelineState>(pipelineOf(model));
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => setPipe(pipelineOf(model)), [model]);
  useEffect(() => () => stopVoice(), []);

  const others = models.filter((m) => m.id !== model.id);
  const partner = models.find((m) => m.id === pipe.partnerId) ?? others[0];
  const open = gatesOpen(pipe);
  const left = [!pipe.voiceLock && "Voice Lock", !pipe.sheet && "3-Panel Sheet", !pipe.storyboard && "Storyboard"].filter(Boolean);

  async function update(next: Partial<PipelineState>) {
    const merged = { ...pipe, ...next };
    setPipe(merged);
    await onSaveModel(model.id, { pipeline: merged });
  }

  const map = referenceMap(pipe.mode, model, pipe.mode === "one" ? undefined : partner, pipe.clip ?? 2);
  const video = useMemo(
    () => videoPrompt(model, { mode: pipe.mode, partner, clip: pipe.clip ?? 2 }),
    [model, pipe.mode, partner, pipe.clip],
  );

  return (
    <div className="space-y-3">
      <div>
        <h2 className="display text-4xl leading-none">Pipeline</h2>
        <p className="mt-2 text-sm text-muted">
          {model.name} · do these in order. The video prompt unlocks after Steps 1–3.
        </p>
      </div>

      <StepCard n={1} title="Voice Lock (audio reference)" gate done={pipe.voiceLock} onDone={(v) => void update({ voiceLock: v })}>
        <pre className="whitespace-pre-wrap rounded-xl bg-page p-3 text-xs leading-5 text-ink">{voiceLockText(model)}</pre>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-xs font-semibold text-accent"
            onClick={async () => {
              if (speaking) {
                stopVoice();
                setSpeaking(false);
                return;
              }
              setSpeaking(true);
              try {
                await previewVoice(model.voice, voiceScript(model), model.gender === "Male");
              } catch (e) {
                toast(e instanceof Error ? e.message : "Voice preview failed");
              } finally {
                setSpeaking(false);
              }
            }}
          >
            {speaking ? <Square size={13} /> : <Play size={13} />} {speaking ? "Stop" : "Play Voice Preview"}
          </button>
          <button
            type="button"
            className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs"
            onClick={async () => {
              await copyText(voiceScript(model));
              toast("Voice script copied");
            }}
          >
            <Copy size={13} /> Copy script
          </button>
        </div>
      </StepCard>

      <StepCard n={2} title="3-Panel Character Sheet" gate done={pipe.sheet} onDone={(v) => void update({ sheet: v })}>
        <p className="text-sm text-soft">Front, back and a tight face close-up on light gray. This sheet is {traits(model).male ? "his" : "her"} identity for every video.</p>
        <PromptBox title="Character sheet prompt" text={sheetPrompt(model)} toast={toast} rows={6} />
      </StepCard>

      <StepCard n={3} title="Storyboard & Opening First-Frame Keyframe" gate done={pipe.storyboard} onDone={(v) => void update({ storyboard: v })}>
        <p className="text-sm text-soft">Four panels matching the four timed beats, plus the single opening frame that becomes {"<<<image_1>>>"}.</p>
        <PromptBox title="Storyboard + first frame" text={storyboardPrompt(model)} toast={toast} rows={6} />
      </StepCard>

      <StepCard n={4} title="Exact Upload Order & Reference Map">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["one", "1 Character"],
              ["two", "2 Characters"],
              ["chain", "Clip 2+ Chaining"],
            ] as [RefMode, string][]
          ).map(([id, label]) => (
            <Chip key={id} label={label} active={pipe.mode === id} onClick={() => void update({ mode: id })} />
          ))}
        </div>
        {pipe.mode !== "one" ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">{pipe.mode === "two" ? "Character B:" : "Character B (optional):"}</span>
            <select
              className="rounded-xl border border-line bg-page px-3 py-2 text-sm"
              value={pipe.mode === "chain" && !pipe.partnerId ? "" : (partner?.id ?? "")}
              onChange={(e) => void update({ partnerId: e.target.value || undefined })}
            >
              {pipe.mode === "chain" ? <option value="">None (solo)</option> : null}
              {others.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            {pipe.mode === "chain" ? (
              <>
                <span className="text-muted">Clip #</span>
                <select
                  className="rounded-xl border border-line bg-page px-3 py-2 text-sm"
                  value={pipe.clip ?? 2}
                  onChange={(e) => void update({ clip: Number(e.target.value) })}
                >
                  {[2, 3, 4, 5, 6].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </>
            ) : null}
          </div>
        ) : null}
        <ol className="divide-y divide-line rounded-xl border border-line bg-page">
          {map.map((r) => (
            <li key={r.slot} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 p-3">
              <code className="text-xs font-bold text-accent">{r.slot}</code>
              <span className="text-sm text-ink">{r.what}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted">One file per slot, uploaded in this exact order. {"<<<audio_1>>>"} sets the voice’s sound only — its words are never spoken.</p>
      </StepCard>

      <StepCard n={5} title="Timed 15-Second Video Prompt">
        <PromptBox
          title="15-second video prompt"
          hint="Seedance 2.5 / 2.6 · Muse Video 2"
          text={video}
          toast={toast}
          rows={14}
          locked={open ? undefined : <>Locked until you tick {left.join(", ")} above.</>}
        />
      </StepCard>

      <StepCard n={6} title="Multi-Clip Chaining">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-soft">
          {CHAIN_STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {pipe.mode !== "chain" ? (
          <button type="button" className="text-xs text-accent underline" onClick={() => void update({ mode: "chain", clip: 2 })}>
            Switch Step 4 to Clip 2+ Chaining
          </button>
        ) : null}
      </StepCard>
    </div>
  );
}

/* --------------------------------------------------------- 5 prompt formats */

export function ProPrompts({ model, toast, onOpenPipeline }: { model: Model; toast: (m: string) => void; onOpenPipeline?: () => void }) {
  const [aspect, setAspect] = useState("3:4");
  const pipe = pipelineOf(model);
  const open = gatesOpen(pipe);
  const t = traits(model);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>
          Auto-filled for <b className="text-ink">{model.name}</b> · {t.age} · {t.photoStyle} · {t.niche.name}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {["3:4", "4:5", "9:16", "16:9"].map((a) => (
          <Chip key={a} label={a} active={aspect === a} onClick={() => setAspect(a)} />
        ))}
      </div>
      <PromptBox title="1 · 3-Panel Character Sheet" hint="Nano Banana 3 · front, back, face close-up" text={sheetPrompt(model)} toast={toast} rows={8} />
      <PromptBox title="2 · 12-Section Candid iPhone" hint="Phone realism — no bokeh, no softboxes, no waxy skin" text={candidPrompt(model)} toast={toast} rows={12} />
      <PromptBox title="3 · 7-Block Editorial Prose" text={prosePrompt(model, aspect)} toast={toast} rows={12} />
      <PromptBox title="4 · Structured JSON" text={jsonPrompt(model, aspect)} toast={toast} rows={12} />
      <PromptBox
        title="5 · 15-Second Video (Seedance / Muse)"
        hint="Uses the reference map chosen in Pipeline Step 4"
        text={videoPrompt(model, { mode: "one", aspect: aspect === "16:9" ? "16:9" : "9:16" })}
        toast={toast}
        rows={14}
        locked={
          open ? undefined : (
            <>
              Finish the Pipeline gates first (Voice Lock, 3-Panel Sheet, Storyboard).{" "}
              {onOpenPipeline ? (
                <button type="button" className="text-accent underline" onClick={onOpenPipeline}>
                  Open Pipeline
                </button>
              ) : null}
            </>
          )
        }
      />
    </div>
  );
}

/* ---------------------------------------------------------- monetization */

export function MonetizeTab({
  models,
  selectedId,
  onSelect,
  toast,
}: {
  models: Model[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  toast: (m: string) => void;
}) {
  const model = models.find((m) => m.id === selectedId) ?? models[0];
  if (!model) return <p className="text-sm text-muted">Add a model first.</p>;
  const kit = monetizationKit(model);
  const copy = async (text: string, what: string) => {
    try {
      await copyText(text);
      toast(`${what} copied`);
    } catch {
      toast("Couldn't copy");
    }
  };
  const Row = ({ text, what }: { text: string; what: string }) => (
    <li className="flex items-start justify-between gap-3 py-2.5">
      <span className="text-sm leading-5 text-ink">{text}</span>
      <button type="button" aria-label={`Copy ${what}`} className="shrink-0 rounded-full border border-line p-2 text-accent" onClick={() => copy(text, what)}>
        <Copy size={14} />
      </button>
    </li>
  );
  const ladderText = kit.ladder.map((r) => `${r.rung} — ${r.price}: ${r.what}`).join("\n");
  return (
    <div className="space-y-4">
      <div>
        <h2 className="display text-4xl leading-none">Monetization Kit</h2>
        <p className="mt-2 text-sm text-muted">Ready-to-post drafts for {model.name}, tailored to {traits(model).niche.name}. Always labelled as AI.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {models.map((m) => (
          <Chip key={m.id} label={m.name} active={m.id === model.id} onClick={() => onSelect(m.id)} />
        ))}
      </div>

      <section className="studio-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">X teaser drafts</h3>
          <button type="button" className="text-xs text-accent" onClick={() => copy(kit.x.join("\n\n"), "All X drafts")}>
            Copy all
          </button>
        </div>
        <ul className="divide-y divide-line">
          {kit.x.map((x) => (
            <Row key={x} text={x} what="X draft" />
          ))}
        </ul>
      </section>

      <section className="studio-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Reddit titles (SFW)</h3>
          <button type="button" className="text-xs text-accent" onClick={() => copy(kit.reddit.join("\n"), "All Reddit titles")}>
            Copy all
          </button>
        </div>
        <ul className="divide-y divide-line">
          {kit.reddit.map((r) => (
            <Row key={r} text={r} what="Reddit title" />
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">Post only in subreddits that allow AI-generated content, and follow each one&apos;s rules.</p>
      </section>

      <section className="studio-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Fanvue subscription + PPV ladder</h3>
          <button type="button" className="text-xs text-accent" onClick={() => copy(ladderText, "Ladder")}>
            Copy
          </button>
        </div>
        <ol className="mt-2 space-y-2">
          {kit.ladder.map((r, i) => (
            <li key={r.rung} className="flex items-start gap-3 rounded-xl border border-line bg-page p-3">
              <span className="w-[88px] shrink-0">
                <span className="block text-[11px] uppercase tracking-[0.12em] text-muted">{r.rung}</span>
                <span className="block text-lg font-bold text-accent" style={{ fontSize: `${16 + i}px` }}>
                  {r.price}
                </span>
              </span>
              <span className="text-sm leading-5 text-ink">{r.what}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="studio-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Welcome DM</h3>
          <button type="button" className="text-xs text-accent" onClick={() => copy(kit.welcome, "Welcome DM")}>
            Copy
          </button>
        </div>
        <p className="mt-2 text-sm leading-6 text-ink">{kit.welcome}</p>
      </section>
    </div>
  );
}
