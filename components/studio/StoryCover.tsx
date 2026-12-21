"use client";

import { useEffect, useRef, useState } from "react";
import type { Model, StoryArc } from "@/lib/types";
import { PosterView } from "./PosterView";

const W = 1080;
const H = 1350; // 4:5 — fits X, Fanvue and Instagram feeds
const PINK = "#F28AC0";

/** Title fonts. Each model gets her own, so her covers are recognisably hers. */
export const COVER_FONTS = [
  { name: "Kaushan Script", v: "--font-c1", weight: "400", style: "", scale: 1 },
  { name: "Great Vibes", v: "--font-c2", weight: "400", style: "", scale: 1.15 },
  { name: "Pacifico", v: "--font-c3", weight: "400", style: "", scale: 0.85 },
  { name: "Yellowtail", v: "--font-c4", weight: "400", style: "", scale: 1.05 },
  { name: "Abril Fatface", v: "--font-c5", weight: "400", style: "", scale: 0.9 },
  { name: "Permanent Marker", v: "--font-c6", weight: "400", style: "", scale: 0.85 },
  { name: "Satisfy", v: "--font-c7", weight: "400", style: "", scale: 1.05 },
  { name: "Lobster", v: "--font-c8", weight: "400", style: "", scale: 0.95 },
  { name: "Parisienne", v: "--font-c9", weight: "400", style: "", scale: 1.1 },
  { name: "Sacramento", v: "--font-c10", weight: "400", style: "", scale: 1.25 },
  { name: "Playfair Display", v: "--font-c11", weight: "700", style: "italic", scale: 0.9 },
  { name: "Caveat", v: "--font-c12", weight: "700", style: "", scale: 1.1 },
] as const;

export type CoverFont = (typeof COVER_FONTS)[number];

/**
 * Give every model her own font: models in creation order each take the next font,
 * so no two of the first twelve share one. Same model, same font, every story.
 */
export function coverFontFor(modelId: string | undefined, models: Model[]): CoverFont {
  const order = [...models].sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || "") || a.id.localeCompare(b.id));
  const index = Math.max(0, order.findIndex((m) => m.id === modelId));
  return COVER_FONTS[index % COVER_FONTS.length];
}

/** Cover title: drop the "Name: " prefix so the cover carries as little text as possible. */
export function coverTitle(title: string) {
  const i = title.indexOf(": ");
  return (i > 0 && i < 30 ? title.slice(i + 2) : title).trim();
}

function cssFont(variable: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.body).getPropertyValue(variable).trim();
  return value || fallback;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Draw an image to fill the box, keeping the face (top of the photo) in frame. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.width - sw) / 2;
  const sy = Math.max(0, (img.height - sh) * 0.15);
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderCover(canvas: HTMLCanvasElement, title: string, portraits: string[], font: CoverFont = COVER_FONTS[0]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;
  const family = cssFont(font.v, "cursive");
  const face = (px: number) => `${font.style} ${font.weight} ${Math.round(px)}px ${family}`.trim();
  const sans = cssFont("--font-inter", "sans-serif");
  try {
    // Load the faces for the exact title text, then make sure they really arrived
    // (several covers loading at once can resolve before the file is in).
    await Promise.all([document.fonts.load(face(120), title), document.fonts.load(`700 40px ${sans}`, "EP.1")]);
    for (let i = 0; i < 20 && !document.fonts.check(face(120), title); i++) {
      await new Promise((r) => setTimeout(r, 150));
      await document.fonts.load(face(120), title);
    }
  } catch {}

  ctx.fillStyle = "#0D0D10";
  ctx.fillRect(0, 0, W, H);
  const imgs = (await Promise.all(portraits.map(loadImage))).filter((i): i is HTMLImageElement => Boolean(i));
  if (imgs.length === 1) drawCover(ctx, imgs[0], 0, 0, W, H);
  if (imgs.length >= 2) {
    drawCover(ctx, imgs[0], 0, 0, W / 2, H);
    drawCover(ctx, imgs[1], W / 2, 0, W / 2, H);
  }

  // Fade to dark at the bottom so the title reads on any photo.
  const fade = ctx.createLinearGradient(0, H * 0.45, 0, H);
  fade.addColorStop(0, "rgba(13,13,16,0)");
  fade.addColorStop(0.55, "rgba(13,13,16,0.6)");
  fade.addColorStop(1, "rgba(13,13,16,0.92)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, H);

  // Title — big brush script, slightly tilted, max 2 lines.
  let size = 150 * font.scale;
  let lines: string[] = [];
  do {
    ctx.font = face(size);
    lines = wrap(ctx, title, W * 0.84);
    size -= 8;
  } while ((lines.length > 2 || lines.some((l) => ctx.measureText(l).width > W * 0.9)) && size > 60);
  const lineH = size * 1.02;
  const bottom = H - 250;
  ctx.save();
  ctx.translate(W / 2, bottom - (lines.length - 1) * lineH);
  ctx.rotate(-0.05);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#FFFFFF";
  lines.forEach((line, i) => ctx.fillText(line, 0, i * lineH));
  ctx.restore();

  // Pink brush swash under the title.
  ctx.save();
  ctx.strokeStyle = PINK;
  ctx.lineCap = "round";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(W * 0.24, bottom + 48);
  ctx.quadraticCurveTo(W * 0.5, bottom + 30, W * 0.78, bottom + 40);
  ctx.stroke();
  ctx.restore();

  // Episodes.
  ctx.font = `700 46px ${sans}`;
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.fillText("EP.1  ·  EP.2  ·  EP.3", W / 2, H - 130);

  // Required disclosure, kept small.
  ctx.font = `500 22px ${sans}`;
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillText("AI-generated · fictional adult persona", W / 2, H - 52);
}

export function StoryCover({
  story,
  models,
  toast,
  onCoverChange,
}: {
  story: Partial<StoryArc>;
  models: Model[];
  toast: (message: string) => void;
  /** set or clear this story's own cover photo */
  onCoverChange?: (url: string) => Promise<void> | void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const title = coverTitle(story.title ?? "");
  const portraits = story.coverUrl ? [story.coverUrl] : (story.modelIds ?? [])
    .map((id) => models.find((m) => m.id === id)?.portraitUrl ?? "")
    .filter(Boolean)
    .slice(0, 2);
  // A drama poster used as the cover is finished artwork: show it whole, with no second title on top.
  const posterCover = Boolean(story.coverUrl && story.coverUrl === story.drama?.poster?.url);
  const font = coverFontFor(story.modelIds?.[0], models);
  const lead = models.find((m) => m.id === story.modelIds?.[0]);
  const key = `${title}|${portraits.join(",")}|${font.name}`;

  useEffect(() => {
    let live = true;
    setReady(false);
    if (posterCover) setReady(true);
    else if (ref.current && title) renderCover(ref.current, title, portraits, font).then(() => live && setReady(true));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, posterCover]);

  if (!title) return null;

  /** Save the cover: the still (jpg) or, with asClip, the moving cover (mp4). */
  async function download(asClip = false) {
    let blob: Blob | null = null;
    const clip = asClip ? story.drama?.coverClip : undefined;
    if (clip || (posterCover && story.coverUrl)) {
      blob = await fetch((clip || story.coverUrl)!).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
    } else {
      const canvas = ref.current;
      if (!canvas) return;
      try {
        blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      } catch {
        blob = null;
      }
    }
    if (!blob) {
      toast("This photo can't be exported — try a portrait uploaded in the app");
      return;
    }
    const filename = `${title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "cover"}-cover.${clip ? "mp4" : "jpg"}`;
    const use = window.claude?.use;
    if (use) {
      const dl = (await window.claude!.use("downloads").catch(() => null)) as {
        save(f: { filename: string; data: Blob }): Promise<unknown>;
      } | null;
      if (!dl) {
        toast("Saving isn't available here — long-press the cover to save it");
        return;
      }
      try {
        await dl.save({ filename, data: blob });
        toast(clip ? "Cover clip saved" : "Cover saved");
      } catch {
        toast("Cover not saved");
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-2">
      {posterCover && story.coverUrl ? (
        <PosterView
          src={story.coverUrl}
          teasers={story.drama?.teasers}
          clip={story.drama?.coverClip}
          alt={`Story cover: ${title}`}
          className="block w-full max-w-[360px] rounded-xl border border-[#2A2A32] bg-[#0D0D10]"
        />
      ) : null}
      <canvas
        hidden={posterCover}
        ref={ref}
        aria-label={`Story cover: ${title}`}
        className="block w-full max-w-[360px] rounded-xl border border-[#2A2A32] bg-[#0D0D10]"
        style={{ aspectRatio: "4 / 5" }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="text-xs text-[#D4FF39] disabled:opacity-40" disabled={!ready} onClick={() => download()}>
          Download cover
        </button>
        {posterCover && story.drama?.coverClip ? (
          <button type="button" className="text-xs text-[#D4FF39]" onClick={() => download(true)}>
            Download cover clip
          </button>
        ) : null}
        {onCoverChange ? (
          <label className="cursor-pointer text-xs text-[#D4FF39]">
            Use my own photo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const form = new FormData();
                form.append("file", file);
                const response = await fetch("/api/upload", { method: "POST", body: form });
                const data = await response.json().catch(() => ({}));
                if (!response.ok || !data.url) {
                  toast(data.error || "Upload failed");
                  return;
                }
                await onCoverChange(data.url);
                toast("Cover photo set");
              }}
            />
          </label>
        ) : null}
        {onCoverChange && story.coverUrl ? (
          <button type="button" className="text-xs text-[#9A9AA3] underline" onClick={() => onCoverChange(posterCover && story.sceneUrl ? story.sceneUrl : "")}>
            {posterCover && story.sceneUrl ? "Back to the photo cover" : "Back to her portrait"}
          </button>
        ) : null}
        {lead ? <span className="text-xs text-[#9A9AA3]">{lead.name.split(" ")[0]}&apos;s font · {font.name}</span> : null}
      </div>
    </div>
  );
}
