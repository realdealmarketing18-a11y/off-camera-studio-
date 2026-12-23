"use client";

import { useState } from "react";
import { buildPack, PACK_STORIES, packStories, packText, storyIdeas } from "@/lib/contentPack";
import { PREMISE_OPTIONS } from "@/lib/storyEngine";
import type { Model, StoryArc } from "@/lib/types";
import { GhostButton, VoltButton, copyText, downloadFile } from "./ui";

async function send<T>(url: string, method: string, body: unknown): Promise<T> {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "It didn't save. Try again.");
  return data as T;
}

function Item({ title, text, toast }: { title: string; text: string; toast: (m: string) => void }) {
  return (
    <details className="border-t border-line py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="min-w-0 text-sm font-semibold">{title}</span>
        <button
          type="button"
          className="shrink-0 rounded-full border border-ink px-4 py-2 text-xs font-semibold"
          onClick={async (event) => {
            event.preventDefault();
            await copyText(text);
            toast("Copied");
          }}
        >
          Copy
        </button>
      </summary>
      <p className="mt-3 select-text whitespace-pre-line rounded-xl bg-card p-3 text-sm leading-6">{text}</p>
    </details>
  );
}

export function ContentPack({
  model, stories, onRefresh, onOpenStories, toast,
}: {
  model: Model;
  stories: StoryArc[];
  onRefresh: () => Promise<void>;
  onOpenStories: () => void;
  toast: (message: string) => void;
}) {
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const pack = model.pack;
  const first = model.name.trim().split(/\s+/)[0];
  const mine = pack ? pack.storyIds.map((id) => stories.find((s) => s.id === id)).filter((s): s is StoryArc => Boolean(s)) : [];
  const groups = pack ? [...new Set(pack.shots.map((s) => s.group))] : [];

  async function make() {
    if (busy) return;
    setProblem("");
    const made: StoryArc[] = [];
    try {
      const ideas = storyIdeas(model, stories, PREMISE_OPTIONS.map((p) => p.id));
      for (const [i, story] of packStories(model, ideas, Date.now()).entries()) {
        setBusy(`Writing story ${i + 1} of ${PACK_STORIES}…`);
        made.push((await send<{ story: StoryArc }>("/api/stories", "POST", story)).story);
      }
      setBusy("Writing the posts and picture prompts…");
      await send(`/api/models/${model.id}`, "PATCH", { pack: buildPack(model, made) });
      toast(`${first}'s content is ready`);
    } catch (error) {
      // Half a set is worse than none: take back the stories this tap saved.
      for (const s of made) await fetch(`/api/stories/${s.id}`, { method: "DELETE" }).catch(() => null);
      setProblem(error instanceof Error ? error.message : "It didn't save. Try again.");
    } finally {
      await onRefresh();
      setBusy("");
    }
  }

  // Nothing to make until the model has a name.
  if (!first) return null;

  return (
    <section data-testid="content-pack" className="studio-card mb-6 space-y-4 p-4 md:p-5">
      <div>
        <h2 className="display text-3xl leading-none">{pack ? `${first}'s content` : `Make all of ${first}'s content`}</h2>
        <p className="mt-2 text-sm text-muted">
          {pack
            ? "Drafts. Nothing is posted until you post it."
            : `One tap writes ${PACK_STORIES} stories, 9 video scripts, 5 posts and 24 picture prompts. All drafts, no credits used.`}
        </p>
      </div>
      {pack ? null : (
        <VoltButton disabled={Boolean(busy)} onClick={() => void make()}>{busy || `Make all of ${first}'s content`}</VoltButton>
      )}
      {problem ? <p role="alert" className="text-sm text-danger">{problem}</p> : null}
      {pack ? (
        <>
          <details>
            <summary className="cursor-pointer text-lg font-semibold">Profile and posts · {pack.posts.length + 1}</summary>
            <div className="mt-3">
              <Item title="Profile text" text={pack.about} toast={toast} />
              {pack.posts.map((p) => <Item key={p.title} title={p.title} text={p.copy} toast={toast} />)}
            </div>
          </details>
          <details>
            <summary className="cursor-pointer text-lg font-semibold">Stories · {mine.length}</summary>
            <div className="mt-3 space-y-3">
              {mine.map((s) => (
                <div key={s.id} className="border-t border-line pt-3">
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted">{s.hook}</p>
                  <p className="mt-1 text-sm">{s.draftPrice} draft price · 3 episodes · 5 photos</p>
                </div>
              ))}
              <GhostButton className="w-full" onClick={onOpenStories}>Open the stories and video scripts</GhostButton>
            </div>
          </details>
          <details>
            <summary className="cursor-pointer text-lg font-semibold">Picture prompts · {pack.shots.length}</summary>
            <div className="mt-3 space-y-5">
              <p className="text-sm">
                Save {model.sheetUrl ? "both pictures" : "this picture"} and attach {model.sheetUrl ? "them" : "it"} in ChatGPT every time. Then copy one prompt, paste and send.
              </p>
              <div className="flex gap-3">
                {[model.portraitUrl, model.sheetUrl].filter(Boolean).map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={url} src={url} alt={`Attach this picture of ${first}`} className="h-32 max-w-[60%] rounded-lg object-contain" />
                ))}
                {model.portraitUrl ? null : <p className="text-sm text-danger">{first} has no photo yet. Add one in step 5 first.</p>}
              </div>
              {groups.map((g) => (
                <div key={g}>
                  <h3 className="mb-2 font-semibold">{g}</h3>
                  {pack.shots.filter((s) => s.group === g).map((s) => <Item key={s.title} title={s.title} text={s.prompt} toast={toast} />)}
                </div>
              ))}
            </div>
          </details>
          <div className="flex flex-wrap gap-2">
            <GhostButton onClick={() => void downloadFile(`${model.id}-content.txt`, packText(model, pack), "text/plain")}>Save it all as a file</GhostButton>
            <GhostButton disabled={Boolean(busy)} onClick={() => void make()}>{busy || "Make a new set"}</GhostButton>
          </div>
          <p className="text-xs text-muted">A new set adds {PACK_STORIES} new stories and replaces the posts and picture prompts above. Older stories stay.</p>
        </>
      ) : null}
    </section>
  );
}
