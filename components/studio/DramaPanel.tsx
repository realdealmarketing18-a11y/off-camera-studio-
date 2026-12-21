"use client";

import { useEffect, useState } from "react";
import * as hf from "@/lib/higgsfieldConnector";
import { DRAMA_EPISODES, DRAMA_SECONDS, TEASER_SECONDS, buildDrama, keyframeBlock, keyframePrompts, posterPrompt, shotList, storyboard, teaserClipPrompts, titleMaterial } from "@/lib/miniDrama";
import { sheetPrompt } from "@/lib/pro";
import { dramaSource } from "@/lib/storyEngine";
import type { DramaEpisode, MiniDrama, Model, StoryArc, StoryRender } from "@/lib/types";
import { PosterView } from "./PosterView";
import { Storyboard } from "./Storyboard";
import { copyText } from "./ui";

// A story as a 3-episode vertical mini drama: one 30-second Higgsfield video per episode.
// Videos run through Claude's Higgsfield connector (the iPhone / Claude page). Elsewhere every
// prompt can still be copied into higgsfield.ai.

const FAILED = /fail|nsfw|ip_detected|cancel|error/i;
/** The free stand-in for a teaser clip: the corner photo with a slow zoom and a light effect, no AI. */
const MOVING_PHOTO = "Moving photo";
const pending = (job?: StoryRender) => Boolean(job && !job.url && !job.error && !FAILED.test(job.status));

export function DramaPanel({
  story,
  models,
  knownSheets,
  onSaveStory,
  toast,
}: {
  story: StoryArc;
  models: Model[];
  /** Character sheets already made for any story, by model id: reused so each face is made once. */
  knownSheets: Record<string, StoryRender>;
  onSaveStory: (story: Partial<StoryArc> & { id?: string }) => Promise<void>;
  toast: (message: string) => void;
}) {
  const [drama, setDrama] = useState<MiniDrama | undefined>(story.drama);
  const [connector, setConnector] = useState(false);
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [prices, setPrices] = useState<Record<number, number>>({});
  const [confirm, setConfirm] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [showPlan, setShowPlan] = useState<number | null>(null);
  const [confirmKeys, setConfirmKeys] = useState<number | null>(null);
  const [confirmPoster, setConfirmPoster] = useState(false);
  /** Price of both poster teaser clips, once asked; set means "waiting for Yes". */
  const [confirmTeasers, setConfirmTeasers] = useState<number | null>(null);

  const cast = story.modelIds.map((id) => models.find((m) => m.id === id)).filter((m): m is Model => Boolean(m));
  useEffect(() => setDrama(story.drama), [story.drama]);
  useEffect(() => {
    void hf.available().then(setConnector);
  }, []);

  async function save(next: MiniDrama) {
    setDrama(next);
    await onSaveStory({ id: story.id, drama: next });
  }

  const sheets = { ...knownSheets, ...(drama?.sheets ?? {}) };
  const readyRefs = cast.map((m) => sheets[m.id]).filter((s): s is StoryRender => Boolean(s?.url && s.jobId)).map((s) => s.jobId);
  const missingSheets = cast.filter((m) => !sheets[m.id]?.url);

  async function write() {
    if (!cast.length) return toast("Tie a model to this story first");
    const sheetsForCast = Object.fromEntries(cast.filter((m) => sheets[m.id]).map((m) => [m.id, sheets[m.id]]));
    await save(buildDrama(story, cast, drama?.resolution ?? "1080p", sheetsForCast));
    toast(`Mini drama written · ${DRAMA_EPISODES} episodes`);
  }

  async function poll(start: StoryRender, apply: (job: StoryRender) => Promise<void>, label: string, rounds = 24) {
    let job = start;
    for (let round = 0; round < rounds && pending(job); round++) {
      setBusy(`${label}… (${round * 15}s)`);
      const step = await hf.wait([job]);
      job = step.jobs[0];
      await apply(job);
      if (step.done) break;
      await new Promise((r) => setTimeout(r, step.again * 1000));
    }
    return job;
  }

  async function makeSheet(model: Model) {
    if (!drama) return;
    setProblem("");
    setBusy(`Sending ${model.name.split(" ")[0]}'s character sheet…`);
    try {
      let current = drama;
      const apply = async (job: StoryRender) => {
        current = { ...current, sheets: { ...(current.sheets ?? {}), [model.id]: job } };
        await save(current);
      };
      const job = await hf.submitSheet(sheetPrompt(model), 0);
      await apply(job);
      const done = await poll(job, apply, "Making the character sheet");
      toast(done.url ? "Character sheet ready" : "Still working — tap Check again");
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  // The video gets the character sheets first, then the episode's finished keyframes, one per shot.
  const readyKeys = (ep: DramaEpisode) => (ep.keyframes ?? []).filter((k) => k.url && k.jobId).sort((a, b) => a.index - b.index);
  const videoOptions = (ep: DramaEpisode) => {
    const keys = readyKeys(ep);
    return {
      prompt: keys.length ? `${ep.prompt}\n${keyframeBlock(readyRefs.length + 1, keys.length)}` : ep.prompt,
      refs: [...readyRefs, ...keys.map((k) => k.jobId)],
      duration: drama?.duration ?? DRAMA_SECONDS,
      resolution: drama?.resolution ?? "1080p",
    };
  };

  async function renderKeyframes(ep: DramaEpisode) {
    setConfirmKeys(null);
    setProblem("");
    setBusy(`Sending Episode ${ep.n}'s keyframes to Nano Banana Pro…`);
    try {
      let current = drama;
      let jobs = await hf.submitKeyframes(keyframePrompts(story, cast, ep.n, readyRefs.length > 0), readyRefs);
      current = await updateEpisode(ep.n, { keyframes: jobs }, current);
      for (let round = 0; round < 16; round++) {
        setBusy(`Keyframes… ${jobs.filter((j) => j.url).length}/${jobs.length} ready`);
        const step = await hf.wait(jobs);
        jobs = step.jobs;
        current = await updateEpisode(ep.n, { keyframes: jobs }, current);
        if (step.done) break;
        await new Promise((r) => setTimeout(r, step.again * 1000));
      }
      const ready = jobs.filter((j) => j.url).length;
      toast(ready === jobs.length ? "Keyframes ready — check the face, then make the video" : "Still working — tap Check keyframes");
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function checkKeyframes(ep: DramaEpisode) {
    if (!ep.keyframes?.length) return;
    setBusy("Checking keyframes…");
    try {
      const step = await hf.wait(ep.keyframes);
      await updateEpisode(ep.n, { keyframes: step.jobs });
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function renderPoster() {
    if (!drama) return;
    setConfirmPoster(false);
    setProblem("");
    setBusy("Sending the poster to Nano Banana Pro…");
    try {
      let current = drama;
      const apply = async (job: StoryRender) => {
        current = { ...current, poster: job };
        await save(current);
      };
      const [job] = await hf.submitKeyframes([posterPrompt(story, cast, readyRefs.length > 0)], readyRefs);
      await apply(job);
      const done = await poll(job, apply, "Making the poster", 16);
      toast(done.url ? "Poster ready — check the title spelling" : "Still working — tap Check poster");
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  // Poster teaser clips: 5-second loops for the corner photos, face locked to the character sheets.
  const teaserOptions = (prompt: string) => ({ prompt, refs: readyRefs, duration: TEASER_SECONDS, resolution: "720p" as const });
  const teaserPrompts = () => teaserClipPrompts(story, cast, readyRefs.length > 0);

  async function priceTeasers() {
    setProblem("");
    setBusy("Pricing the teaser clips…");
    try {
      const p = teaserPrompts();
      const [a, b] = await Promise.all([hf.estimateVideo(teaserOptions(p.next)), hf.estimateVideo(teaserOptions(p.locked))]);
      setConfirmTeasers(a + b);
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function makeTeasers() {
    if (!drama) return;
    setConfirmTeasers(null);
    setProblem("");
    setBusy("Sending the teaser clips to Higgsfield…");
    try {
      const p = teaserPrompts();
      let current = drama;
      const next = await hf.submitVideo(teaserOptions(p.next), 0);
      const locked = await hf.submitVideo(teaserOptions(p.locked), 1);
      current = { ...current, teasers: { next, locked } };
      await save(current);
      for (const slot of ["next", "locked"] as const) {
        const start = current.teasers?.[slot];
        if (!start) continue;
        await poll(start, async (job) => {
          current = { ...current, teasers: { ...(current.teasers ?? {}), [slot]: job } };
          await save(current);
        }, slot === "next" ? "Teaser clip 1" : "Teaser clip 2");
      }
      toast(current.teasers?.next?.url && current.teasers?.locked?.url ? "Teaser clips are on the poster" : "Still rendering — tap Check clips in a minute");
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function checkTeasers() {
    const jobs = (["next", "locked"] as const).map((slot) => drama?.teasers?.[slot]).filter((j): j is StoryRender => Boolean(j && pending(j)));
    if (!drama || !jobs.length) return;
    try {
      const step = await hf.wait(jobs);
      const byId = new Map(step.jobs.map((j) => [j.jobId, j]));
      const t = drama.teasers ?? {};
      await save({ ...drama, teasers: { next: t.next && (byId.get(t.next.jobId) ?? t.next), locked: t.locked && (byId.get(t.locked.jobId) ?? t.locked) } });
    } catch (error) {
      setProblem(hf.explain(error));
    }
  }

  async function checkPoster() {
    if (!drama?.poster) return;
    try {
      const step = await hf.wait([drama.poster]);
      await save({ ...drama, poster: step.jobs[0] });
    } catch (error) {
      setProblem(hf.explain(error));
    }
  }

  async function price(ep: DramaEpisode) {
    setProblem("");
    try {
      const credits = await hf.estimateVideo(videoOptions(ep));
      setPrices((p) => ({ ...p, [ep.n]: credits }));
      return credits;
    } catch (error) {
      setProblem(hf.explain(error));
      return null;
    }
  }

  async function updateEpisode(n: number, patch: Partial<DramaEpisode>, base?: MiniDrama) {
    const from = base ?? drama;
    if (!from) return from;
    const next = { ...from, episodes: from.episodes.map((e) => (e.n === n ? { ...e, ...patch } : e)) };
    await save(next);
    return next;
  }

  async function generate(ep: DramaEpisode) {
    setConfirm(null);
    setProblem("");
    setBusy(`Sending Episode ${ep.n} to Higgsfield…`);
    try {
      let current = drama;
      const job = await hf.submitVideo(videoOptions(ep), ep.n);
      current = await updateEpisode(ep.n, { video: job }, current);
      const done = await poll(job, async (j) => {
        current = await updateEpisode(ep.n, { video: j }, current);
      }, `Episode ${ep.n} rendering`);
      toast(done.url ? `Episode ${ep.n} is ready` : "Still rendering — tap Check again in a minute");
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function checkAgain(ep: DramaEpisode) {
    if (!ep.video) return;
    setProblem("");
    setBusy(`Checking Episode ${ep.n}…`);
    try {
      const step = await hf.wait([ep.video]);
      await updateEpisode(ep.n, { video: step.jobs[0] });
    } catch (error) {
      setProblem(hf.explain(error));
    } finally {
      setBusy("");
    }
  }

  async function checkSheet(model: Model) {
    const job = drama?.sheets?.[model.id];
    if (!job || !drama) return;
    try {
      const step = await hf.wait([job]);
      await save({ ...drama, sheets: { ...(drama.sheets ?? {}), [model.id]: step.jobs[0] } });
    } catch (error) {
      setProblem(hf.explain(error));
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#2A2A32] bg-[#0D0D10] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9A9AA3]">Mini drama · {DRAMA_EPISODES} × {DRAMA_SECONDS}s vertical</p>
        {drama ? (
          <div className="flex gap-1 text-xs">
            {(["720p", "1080p"] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={drama.resolution === r}
                className={`rounded-full px-2 py-0.5 ${drama.resolution === r ? "bg-[#D4FF39] text-black" : "text-[#9A9AA3]"}`}
                onClick={() => {
                  setPrices({});
                  void save({ ...drama, resolution: r });
                }}
              >
                {r === "720p" ? "720p draft" : "1080p"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {!drama ? (
        <>
          <p className="text-sm leading-6 text-[#C8C8D0]">
            Turn this story into {DRAMA_EPISODES} episodes of {DRAMA_SECONDS} seconds: a conflict in the first line, the turn, the plan, and a payoff that brings the
            opening back. Episode 1 is the free teaser; 2 and 3 are paid.
          </p>
          <button type="button" className="rounded-full bg-[#D4FF39] px-4 py-2 text-xs font-semibold text-black" onClick={() => void write()}>
            Write the mini drama
          </button>
        </>
      ) : (
        <>
          <div className="space-y-1 rounded-lg border border-[#2A2A32] p-2">
            <p className="text-xs font-semibold text-white">Character sheets (keeps the face the same in every episode)</p>
            {cast.map((m) => {
              const sheet = sheets[m.id];
              return (
                <div key={m.id} className="flex items-center gap-2 text-xs">
                  {sheet?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sheet.url} alt="" className="h-8 w-14 rounded object-cover" />
                  ) : null}
                  <span className="flex-1 text-[#C8C8D0]">
                    {m.name.split(" ")[0]} ·{" "}
                    {sheet?.url ? <span className="text-[#D4FF39]">Ready</span> : sheet && pending(sheet) ? "Making…" : sheet?.error || (sheet && FAILED.test(sheet.status)) ? <span className="text-[#FF7A7A]">Failed</span> : "Not made yet"}
                  </span>
                  {connector && !sheet?.url ? (
                    sheet && pending(sheet) ? (
                      <button type="button" className="text-[#D4FF39] underline" onClick={() => void checkSheet(m)}>
                        Check again
                      </button>
                    ) : (
                      <button type="button" className="text-[#D4FF39] underline disabled:opacity-40" disabled={Boolean(busy)} onClick={() => void makeSheet(m)}>
                        Make sheet (uses credits)
                      </button>
                    )
                  ) : null}
                  <button
                    type="button"
                    className="text-[#9A9AA3] underline"
                    onClick={async () => {
                      await copyText(sheetPrompt(m));
                      toast("Sheet prompt copied");
                    }}
                  >
                    Copy
                  </button>
                </div>
              );
            })}
            {missingSheets.length ? <p className="text-[11px] leading-4 text-[#9A9AA3]">Without a sheet the video still works, but the face can drift between episodes.</p> : null}
          </div>

          <div className="space-y-2 rounded-lg border border-[#2A2A32] p-2" data-testid="drama-poster">
            <p className="text-xs font-semibold text-white">Poster · 3D title in {titleMaterial(dramaSource(story, cast).place).split(/ (?:with|reflecting) /)[0]}</p>
            {drama.poster?.url ? (
              <div className="space-y-1">
                <PosterView src={drama.poster.url} teasers={drama.teasers} clip={drama.coverClip} alt="Drama poster" className="w-full max-w-[200px] rounded-lg" />
                <div className="flex flex-wrap gap-3 text-xs">
                  <a href={drama.poster.url} target="_blank" rel="noreferrer" className="text-[#D4FF39] underline">
                    Open / save poster
                  </a>
                  <button
                    type="button"
                    className="text-[#D4FF39] underline"
                    onClick={async () => {
                      // Keep the old photo for the storyboard: a poster is no good to frame shots from.
                      const keepScene = story.coverUrl && !story.sceneUrl && story.coverUrl !== drama.poster?.url ? { sceneUrl: story.coverUrl } : {};
                      await onSaveStory({ id: story.id, coverUrl: drama.poster?.url, ...keepScene });
                      toast("Poster is now the story cover");
                    }}
                  >
                    Use as cover
                  </button>
                </div>
              </div>
            ) : drama.poster && pending(drama.poster) ? (
              <p className="text-xs text-[#9A9AA3]">Making the poster…</p>
            ) : drama.poster ? (
              <p className="text-xs text-[#FF7A7A]">The poster failed{drama.poster.error ? `: ${drama.poster.error}` : ""}. Try again.</p>
            ) : null}
            <div className="flex flex-wrap gap-3 text-xs">
              <button
                type="button"
                className="text-[#9A9AA3] underline"
                onClick={async () => {
                  await copyText(posterPrompt(story, cast, readyRefs.length > 0));
                  toast("Poster prompt copied");
                }}
              >
                Copy poster prompt
              </button>
              {connector ? (
                drama.poster && pending(drama.poster) ? (
                  <button type="button" className="text-[#D4FF39] underline" onClick={() => void checkPoster()}>
                    Check poster
                  </button>
                ) : confirmPoster ? (
                  <>
                    <button type="button" className="rounded-full bg-[#D4FF39] px-3 py-1 font-semibold text-black" disabled={Boolean(busy)} onClick={() => void renderPoster()}>
                      Yes, about 2 credits
                    </button>
                    <button type="button" className="text-[#9A9AA3] underline" onClick={() => setConfirmPoster(false)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" className="text-[#D4FF39] underline disabled:opacity-40" disabled={Boolean(busy)} onClick={() => setConfirmPoster(true)}>
                    {drama.poster?.url ? "Make again" : "Render poster"}
                  </button>
                )
              ) : null}
            </div>

            <div className="space-y-1 border-t border-[#2A2A32] pt-2" data-testid="teaser-clips">
              <p className="text-xs font-semibold text-white">Teaser clips · {TEASER_SECONDS}s loops in the poster corners</p>
              {(["next", "locked"] as const).map((slot) => {
                const job = drama.teasers?.[slot];
                const state = job?.url ? (job.model === MOVING_PHOTO ? "Moving photo for now, until a real clip is made" : "Ready, playing on the poster") : job && pending(job) ? "Making…" : job ? `Failed${job.error ? `: ${job.error}` : ""}` : "Not made yet, the photo shows";
                return (
                  <p key={slot} className="text-[11px] text-[#9A9AA3]">
                    {slot === "next" ? "Next episode (Episode 2)" : "Finale · locked (Episode 3, blurred)"}: {state}
                  </p>
                );
              })}
              <div className="flex flex-wrap gap-3 text-xs">
                <button
                  type="button"
                  className="text-[#9A9AA3] underline"
                  onClick={async () => {
                    const p = teaserPrompts();
                    await copyText(`EP 2 · NEXT\n${p.next}\n\nEP 3 · LOCKED\n${p.locked}`);
                    toast("Teaser clip prompts copied");
                  }}
                >
                  Copy clip prompts
                </button>
                {connector ? (
                  (["next", "locked"] as const).some((slot) => drama.teasers?.[slot] && pending(drama.teasers[slot])) ? (
                    <button type="button" className="text-[#D4FF39] underline" onClick={() => void checkTeasers()}>
                      Check clips
                    </button>
                  ) : confirmTeasers !== null ? (
                    <>
                      <button type="button" className="rounded-full bg-[#D4FF39] px-3 py-1 font-semibold text-black" disabled={Boolean(busy)} onClick={() => void makeTeasers()}>
                        Yes, {confirmTeasers} credits
                      </button>
                      <button type="button" className="text-[#9A9AA3] underline" onClick={() => setConfirmTeasers(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="text-[#D4FF39] underline disabled:opacity-40" disabled={Boolean(busy)} onClick={() => void priceTeasers()}>
                      {drama.teasers?.next?.url && drama.teasers.next.model !== MOVING_PHOTO ? "Make clips again" : "Make teaser clips"}
                    </button>
                  )
                ) : null}
              </div>
            </div>
          </div>

          {drama.episodes.map((ep) => {
            const v = ep.video;
            return (
              <div key={ep.n} className="space-y-2 rounded-lg border border-[#2A2A32] p-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{ep.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${ep.access === "PPV" ? "bg-[#2A2A32] text-[#D4FF39]" : "bg-[#D4FF39] text-black"}`}>
                    {ep.access === "PPV" ? `PPV ${ep.price ?? ""}` : "Free teaser"}
                  </span>
                </div>
                {v?.url ? (
                  <div className="space-y-1">
                    <video src={v.url} controls playsInline className="aspect-[9/16] w-full max-w-[260px] rounded-lg bg-black" />
                    <a href={v.url} target="_blank" rel="noreferrer" className="text-xs text-[#D4FF39] underline">
                      Open / save video
                    </a>
                  </div>
                ) : v ? (
                  <p className={`text-xs ${FAILED.test(v.status) || v.error ? "text-[#FF7A7A]" : "text-[#9A9AA3]"}`}>
                    {v.error || (FAILED.test(v.status) ? `Failed: ${v.status}` : `Rendering… (${v.status})`)}
                  </p>
                ) : null}
                <div className="space-y-2 rounded-md border border-[#2A2A32] p-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#9A9AA3]">Plan first · storyboard → keyframes → video</p>
                  {showPlan === ep.n ? (() => {
                    const board = storyboard(story, cast, ep.n);
                    return <Storyboard shots={board.shots} keyframes={ep.keyframes} duo={board.duo} wardrobe={board.wardrobe} place={board.place} photos={cast.map((m) => m.portraitUrl).filter(Boolean)} cover={story.sceneUrl || (story.coverUrl && story.coverUrl !== drama.poster?.url ? story.coverUrl : undefined)} faces={story.coverFaces} />;
                  })() : null}
                  {ep.keyframes?.length && showPlan !== ep.n ? (
                    <div className="grid grid-cols-4 gap-1">
                      {[...ep.keyframes].sort((a, b) => a.index - b.index).map((k) => (
                        <div key={k.jobId} className="flex aspect-[9/16] items-center justify-center overflow-hidden rounded bg-[#16161B] text-[10px] text-[#9A9AA3]">
                          {k.url ? (
                            <a href={k.url} target="_blank" rel="noreferrer">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={k.url} alt={`Shot ${k.index + 1}`} className="h-full w-full object-cover" />
                            </a>
                          ) : FAILED.test(k.status) || k.error ? (
                            <span className="text-[#FF7A7A]">Shot {k.index + 1} failed</span>
                          ) : (
                            <span>Shot {k.index + 1}…</span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    <button type="button" className="text-[#9A9AA3] underline" onClick={() => setShowPlan(showPlan === ep.n ? null : ep.n)}>
                      {showPlan === ep.n ? "Hide storyboard" : "Storyboard"}
                    </button>
                    <button
                      type="button"
                      className="text-[#9A9AA3] underline"
                      onClick={async () => {
                        const keys = keyframePrompts(story, cast, ep.n, readyRefs.length > 0);
                        await copyText(`${shotList(story, cast, ep.n)}\n\n${keys.map((k, i) => `--- KEYFRAME ${i + 1} ---\n${k}`).join("\n\n")}`);
                        toast("Shot list + keyframe prompts copied");
                      }}
                    >
                      Copy plan
                    </button>
                    {connector ? (
                      confirmKeys === ep.n ? (
                        <>
                          <button type="button" className="rounded-full bg-[#D4FF39] px-3 py-1.5 font-semibold text-black" onClick={() => void renderKeyframes(ep)}>
                            Yes, about 8 credits
                          </button>
                          <button type="button" className="text-[#9A9AA3]" onClick={() => setConfirmKeys(null)}>
                            Cancel
                          </button>
                        </>
                      ) : ep.keyframes?.some((k) => pending(k)) ? (
                        <button type="button" className="text-[#D4FF39] underline" disabled={Boolean(busy)} onClick={() => void checkKeyframes(ep)}>
                          Check keyframes
                        </button>
                      ) : (
                        <button type="button" className="text-[#D4FF39] underline disabled:opacity-40" disabled={Boolean(busy)} onClick={() => setConfirmKeys(ep.n)}>
                          {ep.keyframes?.length ? "Render keyframes again" : "Render keyframes"}
                        </button>
                      )
                    ) : null}
                  </div>
                  {readyKeys(ep).length ? <p className="text-[11px] text-[#D4FF39]">The video will follow these {readyKeys(ep).length} keyframes.</p> : null}
                </div>
                <p className="text-xs leading-5 text-[#C8C8D0]">{ep.caption}</p>
                {ep.subtitles?.length ? (
                  <div className="rounded-md bg-[#16161B] p-2 text-[11px] leading-5 text-[#C8C8D0]">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#9A9AA3]">Captions to burn in</p>
                    {ep.subtitles.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                ) : null}
                {open === ep.n ? (
                  <textarea
                    className="h-64 w-full rounded-md border border-[#2A2A32] bg-[#16161B] p-2 font-mono text-[11px] leading-4 text-[#E8E8EE]"
                    defaultValue={ep.prompt}
                    onBlur={(e) => {
                      if (e.target.value !== ep.prompt) void updateEpisode(ep.n, { prompt: e.target.value });
                    }}
                  />
                ) : null}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <button type="button" className="text-[#9A9AA3] underline" onClick={() => setOpen(open === ep.n ? null : ep.n)}>
                    {open === ep.n ? "Hide prompt" : "Show / edit prompt"}
                  </button>
                  <button
                    type="button"
                    className="text-[#9A9AA3] underline"
                    onClick={async () => {
                      await copyText(`${ep.prompt}\n\nCAPTION: ${ep.caption}\n\nCAPTIONS TO BURN IN:\n${(ep.subtitles ?? []).join("\n")}`);
                      toast(`Episode ${ep.n} copied`);
                    }}
                  >
                    Copy all
                  </button>
                  {connector ? (
                    confirm === ep.n ? (
                      <>
                        <button type="button" className="rounded-full bg-[#D4FF39] px-3 py-1.5 font-semibold text-black" onClick={() => void generate(ep)}>
                          Yes, use {prices[ep.n] ?? "my"} credits
                        </button>
                        <button type="button" className="text-[#9A9AA3]" onClick={() => setConfirm(null)}>
                          Cancel
                        </button>
                      </>
                    ) : pending(v) ? (
                      <button type="button" className="text-[#D4FF39] underline" disabled={Boolean(busy)} onClick={() => void checkAgain(ep)}>
                        Check again
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="rounded-full bg-[#D4FF39] px-3 py-1.5 font-semibold text-black disabled:opacity-40"
                        disabled={Boolean(busy)}
                        onClick={async () => {
                          if ((await price(ep)) !== null) setConfirm(ep.n);
                        }}
                      >
                        {v?.url ? "Make again" : "Generate video"}
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}

          {!connector ? (
            <p className="text-xs leading-5 text-[#9A9AA3]">Video generation runs in the iPhone app inside Claude, with your Higgsfield connector. Here you can copy each episode into higgsfield.ai.</p>
          ) : null}
          {problem ? <p className="rounded-lg border border-[#5A2A2A] bg-[#2A1416] p-2 text-xs text-[#FFB4B4]">{problem}</p> : null}
          {busy ? <p className="text-xs text-[#D4FF39]">{busy}</p> : null}
          <button
            type="button"
            className="text-xs text-[#9A9AA3] underline"
            onClick={() => {
              if (drama.episodes.some((e) => e.video?.url) && !window.confirm("Rewrite the episodes? Finished videos stay in Higgsfield but are unlinked here.")) return;
              void write();
            }}
          >
            Rewrite episodes
          </button>
        </>
      )}
    </div>
  );
}
