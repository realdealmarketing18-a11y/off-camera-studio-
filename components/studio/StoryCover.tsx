"use client";

import { useEffect, useRef, useState } from "react";
import type { Model, StoryArc } from "@/lib/types";

const W = 1080;
const H = 1350; // 4:5 — fits X, Fanvue and Instagram feeds
const PINK = "#F28AC0";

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

export async function renderCover(canvas: HTMLCanvasElement, title: string, portraits: string[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;
  const script = cssFont("--font-script", "cursive");
  const sans = cssFont("--font-inter", "sans-serif");
  try {
    await document.fonts.load(`120px ${script}`);
    await document.fonts.load(`700 40px ${sans}`);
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
  let size = 150;
  let lines: string[] = [];
  do {
    ctx.font = `${size}px ${script}`;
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
}: {
  story: Partial<StoryArc>;
  models: Model[];
  toast: (message: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const title = coverTitle(story.title ?? "");
  const portraits = (story.modelIds ?? [])
    .map((id) => models.find((m) => m.id === id)?.portraitUrl ?? "")
    .filter(Boolean)
    .slice(0, 2);
  const key = `${title}|${portraits.join(",")}`;

  useEffect(() => {
    let live = true;
    setReady(false);
    if (ref.current && title) renderCover(ref.current, title, portraits).then(() => live && setReady(true));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!title) return null;

  async function download() {
    const canvas = ref.current;
    if (!canvas) return;
    let blob: Blob | null = null;
    try {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    } catch {
      blob = null;
    }
    if (!blob) {
      toast("This photo can't be exported — try a portrait uploaded in the app");
      return;
    }
    const filename = `${title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "cover"}-cover.jpg`;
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
        toast("Cover saved");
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
      <canvas
        ref={ref}
        aria-label={`Story cover: ${title}`}
        className="block w-full max-w-[360px] rounded-xl border border-[#2A2A32] bg-[#0D0D10]"
        style={{ aspectRatio: "4 / 5" }}
      />
      <button type="button" className="text-xs text-[#D4FF39] disabled:opacity-40" disabled={!ready} onClick={download}>
        Download cover
      </button>
    </div>
  );
}
