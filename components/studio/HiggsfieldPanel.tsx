"use client";

import { useEffect, useState } from "react";
import * as hf from "@/lib/higgsfield";
import type { Model, StoryArc } from "@/lib/types";
import { copyText } from "./ui";

/** Render a story's 5 PPV frames in Higgsfield, from inside the app. */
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
  const [live, setLive] = useState<boolean | null>(null);
  const [credits, setCredits] = useState<string>("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [jobs, setJobs] = useState(story.renders ?? []);

  const lead = models.find((m) => m.id === story.modelIds[0]);
  const frames = story.parts[2]?.photoSequence ?? [];
  const prompts = frames.map((frame) => hf.framePrompt(lead, frame));

  useEffect(() => {
    hf.available().then(setLive);
  }, []);

  async function checkCredits() {
    setProblem("");
    try {
      const b = await hf.balance();
      setCredits(`${b.credits} credits · ${b.plan} plan`);
    } catch (error) {
      setProblem(hf.explain(error));
    }
  }

  async function render() {
    setConfirm(false);
    setProblem("");
    setBusy("Sending 5 frames to Higgsfield…");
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

  async function checkAgain() {
    setProblem("");
    setBusy("Checking Higgsfield…");
    try {
      const step = await hf.wait(jobs);
      setJobs(step.jobs);
      await onSaveStory({ id: story.id, renders: step.jobs });
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  const pending = jobs.some((j) => !j.url && !/fail|nsfw|ip_detected|cancel|error/i.test(j.status));

  return (
    <div className="space-y-3 rounded-xl border border-[#2A2A32] bg-[#0D0D10] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9A9AA3]">Higgsfield · PPV frames</p>
        {live ? (
          <button type="button" className="text-xs text-[#D4FF39]" onClick={checkCredits}>
            {credits || "Check credits"}
          </button>
        ) : null}
      </div>

      {live === false ? (
        <p className="text-xs text-[#9A9AA3]">
          One-tap rendering works in the iPhone app inside Claude, using your Higgsfield connector. Here, copy a prompt and paste it at higgsfield.ai.
        </p>
      ) : null}

      <ol className="space-y-2">
        {frames.map((frame, i) => {
          const job = jobs.find((j) => j.index === i);
          return (
            <li key={i} className="flex items-start justify-between gap-3 text-sm">
              <span className="text-[#C8C8D0]">{frame}</span>
              <span className="flex shrink-0 flex-col items-end gap-1 text-xs">
                {job?.url ? (
                  <a href={job.url} target="_blank" rel="noreferrer" className="text-[#D4FF39] underline">
                    Open image
                  </a>
                ) : job?.error || /fail|nsfw|ip_detected/i.test(job?.status ?? "") ? (
                  <span className="text-[#FF7A7A]">{job?.error || job?.status}</span>
                ) : job ? (
                  <span className="text-[#9A9AA3]">{job.status}</span>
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
              </span>
            </li>
          );
        })}
      </ol>

      {problem ? <p className="rounded-lg border border-[#5A2A2A] bg-[#2A1416] p-2 text-xs text-[#FFB4B4]">{problem}</p> : null}
      {busy ? <p className="text-xs text-[#D4FF39]">{busy}</p> : null}

      {live && !busy ? (
        <div className="flex flex-wrap items-center gap-3">
          {confirm ? (
            <>
              <button type="button" className="rounded-full bg-[#D4FF39] px-4 py-2 text-xs font-semibold text-black" onClick={render}>
                Yes, use my Higgsfield credits
              </button>
              <button type="button" className="text-xs text-[#9A9AA3]" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="rounded-full bg-[#D4FF39] px-4 py-2 text-xs font-semibold text-black" onClick={() => setConfirm(true)}>
              {jobs.length ? "Render 5 frames again" : "Render 5 frames in Higgsfield"}
            </button>
          )}
          {pending ? (
            <button type="button" className="text-xs text-[#D4FF39] underline" onClick={checkAgain}>
              Check again
            </button>
          ) : null}
        </div>
      ) : null}
      {jobs.some((j) => j.url) ? (
        <p className="text-xs text-[#9A9AA3]">Images open in your browser. To use one as the cover, save it, then tap “Use my own photo” on the cover.</p>
      ) : null}
    </div>
  );
}
