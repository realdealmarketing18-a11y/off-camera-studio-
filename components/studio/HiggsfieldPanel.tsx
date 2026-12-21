"use client";

import { useEffect, useRef, useState } from "react";
import { framePrompt } from "@/lib/framePrompt";
import * as hf from "@/lib/higgsfieldConnector";
import type { Model, StoryArc, StoryRender } from "@/lib/types";
import { copyText } from "./ui";

// Renders a story's paid photo frames with Higgsfield, inside the app. Two ways in:
//   "api"       the hosted app: the Higgsfield API key saved in Settings; the server generates and keeps the images.
//   "connector" the Claude/iPhone page: Claude's Higgsfield connector, with the viewer's Higgsfield login.
// With neither, each frame's prompt can still be copied.

type Mode = "api" | "connector" | "none";

const FAILED = /fail|nsfw|ip_detected|cancel|error/i;

// One settings check per page load, shared by every story card.
let apiConnected: Promise<boolean> | null = null;
export function checkApi(): Promise<boolean> {
  apiConnected ??= fetch("/api/higgsfield/settings")
    .then(async (response) => (response.ok ? Boolean((await response.json()).settings?.connected) : false))
    .catch(() => false);
  return apiConnected;
}

function isPendingApi(job: StoryRender) {
  return job.source === "api" && !job.url && !FAILED.test(job.status) && job.status !== "completed";
}

export function HiggsfieldPanel({
  story,
  models,
  onSaveStory,
  toast,
}: {
  story: StoryArc;
  models: Model[];
  onSaveStory: (story: Partial<StoryArc> & { id?: string }) => Promise<void>;
  toast: (message: string) => void;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [credits, setCredits] = useState<string>("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState("");
  const [sending, setSending] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [jobs, setJobs] = useState<StoryRender[]>(story.renders ?? []);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cast = story.modelIds.map((id) => models.find((m) => m.id === id)).filter((m): m is Model => Boolean(m));
  const frames = story.parts[2]?.photoSequence ?? [];
  const prompts = frames.map((frame) => framePrompt(frame, cast));

  useEffect(() => setJobs(story.renders ?? []), [story.renders]);

  useEffect(() => {
    void (async () => {
      if (await hf.available()) setMode("connector");
      else setMode((await checkApi()) ? "api" : "none");
    })();
  }, []);

  // Hosted app: while any frame is unfinished, ask the server to check on it every few seconds.
  const apiPending = jobs.some(isPendingApi);
  useEffect(() => {
    if (mode !== "api" || !apiPending) return;
    let delay = 4000;
    let stopped = false;
    async function tick() {
      try {
        const response = await fetch("/api/higgsfield/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storyId: story.id }),
        });
        const data = await response.json();
        if (response.ok && data.story) setJobs(data.story.renders ?? []);
      } catch {
        /* network blip: try again on the next tick */
      }
      if (!stopped) {
        delay = Math.min(delay * 1.4, 15000);
        timer.current = setTimeout(tick, delay);
      }
    }
    timer.current = setTimeout(tick, delay);
    return () => {
      stopped = true;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [mode, apiPending, story.id]);

  async function generateOne(index: number): Promise<boolean> {
    setSending(index);
    setProblem("");
    try {
      const response = await fetch("/api/higgsfield/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId: story.id, frame: index }),
      });
      const data = await response.json();
      if (!response.ok) {
        setProblem(data.error || "Higgsfield didn't accept the frame.");
        return false;
      }
      setJobs(data.story.renders ?? []);
      return true;
    } finally {
      setSending(null);
    }
  }

  async function generateMissing() {
    setConfirm(false);
    let sent = 0;
    for (const index of frames.keys()) {
      const job = jobs.find((j) => j.index === index);
      if (job?.url || (job && isPendingApi(job))) continue;
      if (!(await generateOne(index))) break;
      sent++;
    }
    if (sent) toast(`${sent} frame${sent === 1 ? "" : "s"} sent to Higgsfield`);
  }

  // Claude page: the connector renders all frames in one batch.
  async function renderViaConnector() {
    setConfirm(false);
    setProblem("");
    setBusy("Sending the frames to Higgsfield…");
    try {
      let current = await hf.submit(prompts);
      setJobs(current);
      await onSaveStory({ id: story.id, renders: current });
      for (let round = 0; round < 12; round++) {
        setBusy(`Rendering… ${current.filter((j) => j.url).length}/${current.length} ready`);
        const step = await hf.wait(current);
        current = step.jobs;
        setJobs(current);
        if (step.done) break;
        await new Promise((r) => setTimeout(r, step.again * 1000));
      }
      await onSaveStory({ id: story.id, renders: current });
      const ready = current.filter((j) => j.url).length;
      toast(ready ? `${ready} frame${ready === 1 ? "" : "s"} ready` : "Higgsfield is still working — tap Check again");
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function checkAgainViaConnector() {
    setProblem("");
    setBusy("Checking Higgsfield…");
    try {
      const step = await hf.wait(jobs.filter((j) => j.source !== "api"));
      const merged = [...jobs.filter((j) => j.source === "api"), ...step.jobs].sort((a, b) => a.index - b.index);
      setJobs(merged);
      await onSaveStory({ id: story.id, renders: merged });
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function checkCredits() {
    setProblem("");
    try {
      const b = await hf.balance();
      setCredits(`${b.credits} credits · ${b.plan} plan`);
    } catch (error) {
      setProblem(hf.explain(error));
    }
  }

  const connectorPending = jobs.some((j) => j.source !== "api" && !j.url && !FAILED.test(j.status));
  const missing = frames.filter((_, index) => {
    const job = jobs.find((j) => j.index === index);
    return !job?.url && !(job && isPendingApi(job));
  }).length;

  return (
    <div className="space-y-3 rounded-xl border border-[#2A2A32] bg-[#0D0D10] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9A9AA3]">Higgsfield · PPV frames</p>
        {mode === "connector" ? (
          <button type="button" className="text-xs text-[#D4FF39]" onClick={checkCredits}>
            {credits || "Check credits"}
          </button>
        ) : null}
      </div>

      {mode === "none" ? (
        <p className="text-xs leading-5 text-[#9A9AA3]">
          Connect Higgsfield in <span className="text-white">Settings → Higgsfield</span> to generate these frames right here. Until then you can copy each prompt.
        </p>
      ) : null}

      <ol className="space-y-2">
        {frames.map((frame, i) => {
          const job = jobs.find((j) => j.index === i);
          const working = sending === i || (job ? isPendingApi(job) : false);
          const failed = job && (job.error || FAILED.test(job.status));
          return (
            <li key={i} className="flex gap-3 rounded-lg border border-[#2A2A32] p-2">
              <div className="flex h-24 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#16161B] text-xs text-[#9A9AA3]">
                {job?.url ? (
                  <a href={job.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={job.url} alt={`Frame ${i + 1}`} className="h-24 w-[72px] object-cover" />
                  </a>
                ) : (
                  i + 1
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <p className="text-[#C8C8D0]">{frame}</p>
                {job ? (
                  <p className={`text-xs ${job.url ? "text-[#D4FF39]" : failed ? "text-[#FF7A7A]" : "text-[#9A9AA3]"}`}>
                    {job.url ? "Ready" : failed ? job.error || job.status : working ? "Generating…" : job.status}
                    {job.model ? ` · ${job.model}` : ""}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {mode === "api" ? (
                    <button
                      type="button"
                      className="text-[#D4FF39] disabled:opacity-40"
                      disabled={working || sending !== null}
                      onClick={async () => {
                        if (await generateOne(i)) toast(`Frame ${i + 1} sent to Higgsfield`);
                      }}
                    >
                      {sending === i ? "Sending…" : working ? "Working…" : job?.url ? "Generate again" : "Generate"}
                    </button>
                  ) : null}
                  {job?.url?.startsWith("/api/uploads/") ? (
                    <button
                      type="button"
                      className={story.coverUrl === job.url ? "text-[#9A9AA3]" : "text-[#D4FF39]"}
                      disabled={story.coverUrl === job.url}
                      onClick={async () => {
                        await onSaveStory({ id: story.id, coverUrl: job.url });
                        toast("Cover updated");
                      }}
                    >
                      {story.coverUrl === job.url ? "Cover photo" : "Use as cover"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="text-[#9A9AA3] underline"
                    onClick={async () => {
                      await copyText(prompts[i]);
                      toast("Prompt copied");
                    }}
                  >
                    Copy prompt
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {problem ? <p className="rounded-lg border border-[#5A2A2A] bg-[#2A1416] p-2 text-xs text-[#FFB4B4]">{problem}</p> : null}
      {busy ? <p className="text-xs text-[#D4FF39]">{busy}</p> : null}

      {(mode === "api" && missing > 0) || (mode === "connector" && !busy) ? (
        <div className="flex flex-wrap items-center gap-3">
          {confirm ? (
            <>
              <button
                type="button"
                className="rounded-full bg-[#D4FF39] px-4 py-2 text-xs font-semibold text-black"
                onClick={() => void (mode === "api" ? generateMissing() : renderViaConnector())}
              >
                Yes, use my Higgsfield credits
              </button>
              <button type="button" className="text-xs text-[#9A9AA3]" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              className="rounded-full bg-[#D4FF39] px-4 py-2 text-xs font-semibold text-black disabled:opacity-40"
              disabled={sending !== null}
              onClick={() => setConfirm(true)}
            >
              {mode === "api"
                ? `Generate ${missing === frames.length ? `all ${missing} frames` : `${missing} missing frame${missing === 1 ? "" : "s"}`}`
                : jobs.length
                  ? `Render ${frames.length} frames again`
                  : `Render ${frames.length} frames in Higgsfield`}
            </button>
          )}
          {mode === "connector" && connectorPending ? (
            <button type="button" className="text-xs text-[#D4FF39] underline" onClick={checkAgainViaConnector}>
              Check again
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
