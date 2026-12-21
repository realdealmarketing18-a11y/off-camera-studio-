"use client";

import { useEffect, useRef, useState } from "react";
import type { FrameImage, StoryArc } from "@/lib/types";

const PENDING = new Set(["queued", "in_progress"]);

function framesOf(story: StoryArc): (FrameImage | null)[] {
  const part = story.parts[2];
  return (part?.photoSequence ?? []).map((_, index) => part?.frameImages?.[index] ?? null);
}

const LABEL: Record<FrameImage["status"], string> = {
  queued: "Waiting in Higgsfield's queue…",
  in_progress: "Generating…",
  completed: "Done",
  failed: "Failed",
  nsfw: "Blocked by Higgsfield's filter",
  canceled: "Canceled",
};

// The paid photo set of one story: each frame can be sent to Higgsfield, and finished images show here.
export function FrameGenerator({ story, toast }: { story: StoryArc; toast: (message: string) => void }) {
  const [frames, setFrames] = useState(() => framesOf(story));
  const [sending, setSending] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequence = story.parts[2]?.photoSequence ?? [];

  useEffect(() => setFrames(framesOf(story)), [story]);

  const pending = frames.some((frame) => frame && PENDING.has(frame.status));

  // While any frame is unfinished, ask the server to check on it every few seconds.
  useEffect(() => {
    if (!pending) return;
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
        if (response.ok && data.story) setFrames(framesOf(data.story));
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
  }, [pending, story.id]);

  async function generate(index: number) {
    setSending(index);
    try {
      const response = await fetch("/api/higgsfield/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId: story.id, frame: index }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast(data.error || "Higgsfield didn't accept the frame");
        return;
      }
      setFrames(framesOf(data.story));
      toast(`Frame ${index + 1} sent to Higgsfield`);
    } finally {
      setSending(null);
    }
  }

  if (!sequence.length) return null;

  return (
    <div className="mt-3 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9A9AA3]">Photo set · Higgsfield</p>
        <button
          type="button"
          className="text-xs text-[#D4FF39] disabled:opacity-40"
          disabled={sending !== null || pending}
          onClick={async () => {
            for (const [index, frame] of frames.entries()) {
              if (!frame || frame.status !== "completed") await generate(index);
            }
          }}
        >
          Generate all missing
        </button>
      </div>
      {sequence.map((text, index) => {
        const frame = frames[index];
        const busy = sending === index || (frame ? PENDING.has(frame.status) : false);
        return (
          <div key={index} className="flex gap-3 rounded-xl border border-[#2A2A32] p-2">
            <div className="flex h-24 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#16161B] text-xs text-[#9A9AA3]">
              {frame?.url ? (
                <a href={frame.url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={frame.url} alt={`Frame ${index + 1}`} className="h-24 w-[72px] object-cover" />
                </a>
              ) : (
                index + 1
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm leading-5">{text}</p>
              {frame ? (
                <p className={`text-xs ${frame.status === "completed" ? "text-[#D4FF39]" : frame.error ? "text-[#FF8A8A]" : "text-[#9A9AA3]"}`}>
                  {LABEL[frame.status]}
                  {frame.error ? ` · ${frame.error}` : ""} · {frame.model}
                </p>
              ) : null}
              <button
                type="button"
                className="text-xs text-[#D4FF39] disabled:opacity-40"
                disabled={busy || sending !== null}
                onClick={() => void generate(index)}
              >
                {sending === index ? "Sending…" : busy ? "Working…" : frame?.status === "completed" ? "Generate again" : "Generate"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
