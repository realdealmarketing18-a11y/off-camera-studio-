"use client";

import { useEffect, useRef, useState } from "react";
import type { Model, PortraitJob } from "@/lib/types";
import { GhostButton, SectionBlock, copyText } from "./ui";

// A model's master portraits from Higgsfield: waits for the options, then the one you pick becomes her portrait
// and the face reference every story frame copies.

const DONE = new Set(["completed", "failed", "nsfw", "canceled"]);
const pending = (job?: PortraitJob) => Boolean(job?.requests.some((request) => !DONE.has(request.status)));

export function PortraitPicker({
  model,
  onChanged,
  onRegenerate,
  toast,
}: {
  model: Model;
  /** Reloads the roster once something here changed. */
  onChanged: () => Promise<void>;
  onRegenerate: () => Promise<void>;
  toast: (message: string) => void;
}) {
  const [job, setJob] = useState<PortraitJob | undefined>(model.portraitJob);
  const [showPrompt, setShowPrompt] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const delay = useRef(4000);
  // The callbacks change on every render of the page; the poller reads the latest without restarting.
  const callbacks = useRef({ onChanged, toast });
  callbacks.current = { onChanged, toast };

  useEffect(() => {
    setJob(model.portraitJob);
    delay.current = 4000;
  }, [model.id, model.portraitJob]);

  useEffect(() => {
    if (!pending(job)) return;
    let stopped = false;
    const timer = window.setTimeout(async () => {
      const response = await fetch("/api/higgsfield/portrait/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelId: model.id }),
      }).catch(() => null);
      if (stopped) return;
      const data = response ? await response.json().catch(() => ({})) : {};
      if (data.error) callbacks.current.toast(data.error);
      const next: PortraitJob | undefined = data.model?.portraitJob;
      delay.current = Math.min(15000, delay.current + 2000);
      if (next) {
        setJob(next);
        if (!pending(next)) await callbacks.current.onChanged();
      } else {
        // Nothing usable came back: try again a little later.
        setJob((current) => (current ? { ...current } : current));
      }
    }, delay.current);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [job, model.id]);

  if (!job) return null;
  const waiting = pending(job);
  const errors = job.requests.map((request) => request.error).filter(Boolean);

  async function choose(url: string) {
    setBusy(true);
    const response = await fetch(`/api/models/${model.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portraitUrl: url, masterRefPath: url }),
    });
    setBusy(false);
    if (!response.ok) {
      toast("Couldn't set the portrait");
      return;
    }
    toast(`${model.name}'s portrait is set · story frames will use this face`);
    await onChanged();
  }

  return (
    <SectionBlock title={`Portraits from Higgsfield · ${job.model}`}>
      {waiting ? (
        <p className="mb-3 text-sm text-[#C8C8D0]" role="status">
          Generating in Higgsfield… usually under a minute. You can keep working.
        </p>
      ) : job.urls.length ? (
        <p className="mb-3 text-sm text-[#C8C8D0]">Tap the best one. It becomes {model.name}&apos;s portrait and face reference.</p>
      ) : null}
      {job.urls.length || waiting ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {job.urls.map((url) => {
            const current = model.portraitUrl === url;
            return (
              <button
                key={url}
                type="button"
                disabled={busy}
                onClick={() => void choose(url)}
                className={`group relative overflow-hidden rounded-xl border ${current ? "border-[#D4FF3F] ring-2 ring-[#D4FF3F]" : "border-[#2A2A32]"}`}
                aria-label={current ? "Current portrait" : "Use this portrait"}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="aspect-[3/4] w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-center text-xs">
                  {current ? "✓ Portrait" : "Use this portrait"}
                </span>
              </button>
            );
          })}
          {waiting
            ? Array.from({ length: Math.max(1, 4 - job.urls.length) }, (_, index) => (
                <div key={`wait-${index}`} className="aspect-[3/4] animate-pulse rounded-xl border border-[#2A2A32] bg-[#16161B]" />
              ))
            : null}
        </div>
      ) : null}
      {errors.length ? <p className="mt-3 text-sm text-[#FF8A8A]">{errors[0]}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {!waiting ? (
          confirming ? (
            <>
              <GhostButton
                onClick={async () => {
                  setConfirming(false);
                  await onRegenerate();
                }}
              >
                Yes, use my Higgsfield credits
              </GhostButton>
              <GhostButton onClick={() => setConfirming(false)}>Cancel</GhostButton>
            </>
          ) : (
            <GhostButton onClick={() => setConfirming(true)}>Generate 4 more</GhostButton>
          )
        ) : null}
        <GhostButton onClick={() => setShowPrompt((value) => !value)}>{showPrompt ? "Hide prompt" : "Show prompt"}</GhostButton>
        <GhostButton
          onClick={async () => {
            await copyText(job.prompt);
            toast("Prompt copied");
          }}
        >
          Copy prompt
        </GhostButton>
      </div>
      {showPrompt ? <p className="mt-3 whitespace-pre-wrap rounded-xl bg-[#0E0E12] p-3 text-xs leading-5 text-[#C8C8D0]">{job.prompt}</p> : null}
    </SectionBlock>
  );
}
