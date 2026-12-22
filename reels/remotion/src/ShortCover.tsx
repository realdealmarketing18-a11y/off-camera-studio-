import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Anton";

// Covers for the Shorts page: her face from frame 1, a hook in her own words, a cut, then the twist.
const anton = loadFont("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;

type Fx = "candle" | "stage" | "dark" | "";
// A photo shot is a 9:16 window on the picture: centre x, top y and width in picture pixels, moving from a to b.
type Shot = { src: string; w?: number; h?: number; a?: [number, number, number]; b?: [number, number, number]; frames: number; text?: string; gold?: string; fx?: Fx; darkAt?: number; still?: boolean; clip?: string };
// side: a second shot list drawn over the first (use clip to split the frame between two girls)
export type ShortCoverProps = { shots: Shot[]; side?: Shot[] };
export const shortCoverDefaults: ShortCoverProps = { shots: [{ src: "shorts/saylor.png", w: 864, h: 1152, a: [430, 0, 420], b: [430, 0, 380], frames: 45, text: "Hello" }] };

const Light: React.FC<{ fx?: Fx; f: number }> = ({ fx, f }) => {
  if (fx === "candle") return <AbsoluteFill style={{ mixBlendMode: "soft-light", opacity: 0.55 + 0.18 * Math.sin(f * 0.7) + 0.1 * Math.sin(f * 1.9), background: "radial-gradient(circle at 20% 65%,#ffb35c,transparent 70%)" }} />;
  if (fx === "stage") return <AbsoluteFill style={{ mixBlendMode: "soft-light", opacity: 0.95, background: `linear-gradient(${100 + f * 2}deg,#ff2fa0 0%,transparent 45%,#3d6bff 100%)` }} />;
  return null;
};

const View: React.FC<{ s: Shot; first: boolean }> = ({ s, first }) => {
  const f = useCurrentFrame();
  const kick = first || s.still ? 1 : interpolate(f, [0, 7], [1.07, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  let pic: React.ReactNode;
  if (s.a && s.b && s.w && s.h) {
    const p = f / s.frames, m = (i: number) => s.a![i] + (s.b![i] - s.a![i]) * p;
    const z = 1080 / m(2);
    const x = -(m(0) + Math.sin(f / 17) * 2.2) * z + 540, y = -(m(1) + 1.5 + Math.sin(f / 23) * 1.5) * z;
    pic = <Img src={staticFile(s.src)} style={{ position: "absolute", left: 0, top: 0, maxWidth: "none", width: s.w, height: s.h, transformOrigin: "0 0", transform: `translate(${x}px,${y}px) scale(${z})` }} />;
  } else pic = <OffthreadVideo src={staticFile(s.src)} muted style={{ width: 1080, height: 1920, objectFit: "cover" }} />;
  const off = s.darkAt !== undefined && f >= s.darkAt;
  const textFrom = s.darkAt ?? 0;
  const pop = first ? 1 : interpolate(f - textFrom, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000", clipPath: s.clip }}>
      <AbsoluteFill style={{ transform: `scale(${kick})`, transformOrigin: "50% 35%", filter: off ? "brightness(.42) saturate(.8) hue-rotate(-8deg)" : undefined }}>{pic}</AbsoluteFill>
      <Light fx={s.fx} f={f} />
      {s.text ? <AbsoluteFill style={{ background: "linear-gradient(180deg,transparent 52%,rgba(0,0,0,.72) 78%,rgba(0,0,0,.85) 100%)" }} /> : null}
      {s.text ? (
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 190, opacity: pop, transform: `translateY(${(1 - pop) * 30}px)`, fontFamily: anton, fontSize: 158, lineHeight: 1.08, color: "#fff", textTransform: "uppercase", textWrap: "balance" as never }}>
          {s.text} {s.gold ? <span style={{ color: "#f0cf86" }}>{s.gold}</span> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const Track: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  let at = 0;
  return (
    <AbsoluteFill>
      {shots.map((s, i) => {
        const from = at;
        at += s.frames;
        return <Sequence key={i} from={from} durationInFrames={s.frames}><View s={s} first={i === 0} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};

export const ShortCover: React.FC<ShortCoverProps> = ({ shots, side }) => (
  <AbsoluteFill><Track shots={shots} />{side ? <Track shots={side} /> : null}</AbsoluteFill>
);
