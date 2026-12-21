import React from "react";
import { AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";

// The teaser in the app's cover type: subtitles in the cover tagline's italic serif (Playfair Display 700 italic,
// soft shadow), labels in Inter with wide letter spacing, and the story's own moving cover as the end card.
const inter = loadInter("normal", { weights: ["600", "800"], subsets: ["latin"] }).fontFamily;
const playfair = loadPlayfair("italic", { weights: ["700"], subsets: ["latin"] }).fontFamily;

type Word = { text: string; start: number; end: number };
export type SpaTeaserProps = { video: string; words: Word[]; footage: number; cover: string; cta: string; end: number };

export const spaTeaserDefaults: SpaTeaserProps = { video: "teaser1/video.mp4", words: [], footage: 5, cover: "spa/cover.mp4", cta: "", end: 3 };

/** Phrases: a new one after . ? ! , or after 6 words, so a line never runs past two short lines. */
function phrases(words: Word[]) {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words.filter((x) => x.text.trim())) {
    cur.push(w);
    if (/[.?!,]$/.test(w.text) || cur.length >= 6) (out.push(cur), (cur = []));
  }
  if (cur.length) out.push(cur);
  return out;
}

const Subtitles: React.FC<{ words: Word[] }> = ({ words }) => {
  const { fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const list = phrases(words);
  const i = list.findIndex((p, k) => t >= p[0].start - 0.08 && t < (list[k + 1]?.[0].start ?? p[p.length - 1].end + 0.6) - 0.08 && t < p[p.length - 1].end + 0.6);
  if (i < 0) return null;
  const p = list[i];
  // A line that follows straight on from the last one swaps in place; only a line after a pause fades in.
  const follows = i > 0 && list[i - 1][list[i - 1].length - 1].end + 0.35 > p[0].start;
  const fade = follows ? 1 : interpolate(t, [p[0].start - 0.08, p[0].start + 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 70, right: 130, top: 1250, textAlign: "center", opacity: fade }}>
      <span style={{ fontFamily: playfair, fontStyle: "italic", fontWeight: 700, fontSize: 64, lineHeight: 1.25, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,.85), 0 0 30px rgba(0,0,0,.45)" }}>
        {p.map((w, k) => (
          <span key={k} style={{ opacity: t >= w.start - 0.03 ? 1 : 0.3 }}>
            {w.text.trim()}{k < p.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </div>
  );
};

export const SpaTeaser: React.FC<SpaTeaserProps> = ({ video, words, footage, cover, cta }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const cut = Math.round(footage * fps);
  const ctaIn = interpolate(frame - cut, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Sequence durationInFrames={cut}>
        <OffthreadVideo src={staticFile(video)} />
        {/* the cover's lower shade, lighter: keeps the serif readable on light dresses and lamps */}
        <AbsoluteFill style={{ background: "linear-gradient(180deg,rgba(0,0,0,.28) 0%,rgba(0,0,0,0) 18%,rgba(0,0,0,0) 55%,rgba(0,0,0,.5) 75%,rgba(0,0,0,.2) 100%)" }} />
        <Subtitles words={words} />
      </Sequence>
      <Sequence from={cut}>
        <OffthreadVideo src={staticFile(cover)} muted style={{ width: 1080, height: 1920 }} />
        <div style={{ position: "absolute", top: 1150, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: ctaIn, transform: `translateY(${(1 - ctaIn) * 24}px)` }}>
          <div style={{ background: "#fff", padding: "16px 30px", fontFamily: inter, fontWeight: 800, fontSize: 30, letterSpacing: "0.18em", color: "#141414", textTransform: "uppercase", boxShadow: "0 8px 30px rgba(0,0,0,.45)" }}>
            {cta}
          </div>
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};
