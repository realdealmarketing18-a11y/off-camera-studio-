"use client";

import type { PlannedShot } from "@/lib/miniDrama";
import type { StoryRender } from "@/lib/types";

// The episode as a storyboard: one vertical panel per shot. Each panel shows the rendered keyframe
// when there is one; until then a framing sketch (how big the person is in frame, which way the
// camera moves), with the timing, the action, the spoken line and the light underneath.

type Size = "ECU" | "CU" | "MCU" | "MS" | "WIDE";

function sizeOf(camera: string): Size {
  const c = camera.toLowerCase();
  if (/extreme close/.test(c)) return "ECU";
  if (/medium close/.test(c)) return "MCU";
  if (/close-up|close up/.test(c)) return "CU";
  if (/medium-wide|wide|tracking/.test(c)) return "WIDE";
  return "MS";
}

const SIZE_LABEL: Record<Size, string> = { ECU: "Extreme close-up", CU: "Close-up", MCU: "Medium close-up", MS: "Medium shot", WIDE: "Wide" };

const MOVE_LABEL: Record<string, string> = { in: "push in", out: "pull back", track: "tracking", hand: "handheld" };

function moveOf(camera: string) {
  const c = camera.toLowerCase();
  if (/push-in|push in/.test(c)) return "in";
  if (/pull-back|pull back/.test(c)) return "out";
  if (/tracking/.test(c)) return "track";
  if (/handheld/.test(c)) return "hand";
  return "";
}

/** A simple figure: head and shoulders, scaled to the shot size, in a 90×160 frame. */
function Figure({ size, x = 45 }: { size: Size; x?: number }) {
  const s = { ECU: 3.2, CU: 2.1, MCU: 1.5, MS: 1.05, WIDE: 0.55 }[size];
  const top = { ECU: 22, CU: 36, MCU: 42, MS: 38, WIDE: 62 }[size];
  return (
    <g transform={`translate(${x} ${top}) scale(${s})`} fill="none" stroke="#C8C8D0" strokeWidth={1.4 / s} strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="0" cy="10" rx="7" ry="8.6" />
      <path d="M-3 18.4v3.6M3 18.4v3.6M-18 34c1-6 6-9.6 15-11.4h6C12 24.4 17 28 18 34" />
      {size === "MS" || size === "WIDE" ? <path d="M-18 34l-2 26M18 34l2 26M-12 34c-1 12 0 24 2 34h20c2-10 3-22 2-34M-9 68l-2 30M9 68l2 30" /> : null}
      {size === "ECU" ? <path d="M-3.6 9h1.6M2 9h1.6M-2 14.4c1.2.8 2.8.8 4 0" /> : null}
    </g>
  );
}

function Sketch({ shot, duo }: { shot: PlannedShot; duo: boolean }) {
  const size = sizeOf(shot.camera);
  const move = moveOf(shot.camera);
  const black = /black/i.test(shot.moment);
  return (
    <svg viewBox="0 0 90 160" className="h-full w-full" aria-hidden>
      <rect width="90" height="160" fill="#16161B" />
      <path d="M30 0v160M60 0v160M0 53.3h90M0 106.6h90" stroke="#24242B" strokeWidth="0.6" />
      {duo && size !== "ECU" ? (
        <>
          <Figure size={size} x={30} />
          <Figure size={size} x={60} />
        </>
      ) : (
        <Figure size={size} />
      )}
      <g stroke="#D4FF39" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {move === "in" ? <path d="M22 150h16M33 145l5 5-5 5M68 150H52M57 145l-5 5 5 5" /> : null}
        {move === "out" ? <path d="M38 150H22M27 145l-5 5 5 5M52 150h16M63 145l5 5-5 5" /> : null}
        {move === "track" ? <path d="M14 150h62M70 145l6 5-6 5" /> : null}
        {move === "hand" ? <path d="M10 150c5-5 9 5 14 0s9 5 14 0 9 5 14 0" /> : null}
      </g>
      {black ? <rect x="45" y="0" width="45" height="160" fill="#000" /> : null}
      {black ? (
        <text x="67.5" y="84" textAnchor="middle" fill="#9A9AA3" fontSize="6" letterSpacing="0.6">
          CUT
        </text>
      ) : null}
    </svg>
  );
}

/** How far to zoom the model's own portrait for each shot size, centred on the face (upper middle). */
const ZOOM: Record<Size, number> = { ECU: 2.6, CU: 1.75, MCU: 1.3, MS: 1, WIDE: 1 };

/** The model's own photo, cropped to the shot's framing, until a keyframe for that shot is rendered. */
type Face = { x: number; y: number };

function PhotoFrame({ shot, photos, cover, faces }: { shot: PlannedShot; photos: string[]; cover?: string; faces?: Face[] }) {
  const size = sizeOf(shot.camera);
  const black = /black/i.test(shot.moment);
  // A cover with known face positions: every shot comes from it, close-ups zoomed on each face.
  if (cover && faces?.length) {
    const close = size === "ECU" || size === "CU";
    const crops: (Face | null)[] = !close ? [null] : size === "ECU" ? [faces[0]] : faces;
    return (
      <div className="flex h-full w-full">
        {crops.map((face, i) => (
          <div key={i} className="relative h-full flex-1 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover}
              alt=""
              className="h-full w-full object-cover"
              style={face ? { objectPosition: `${face.x}% ${face.y}%`, transform: `scale(${size === "ECU" ? 3 : 2.4})`, transformOrigin: `${face.x}% ${face.y}%` } : undefined}
            />
          </div>
        ))}
        {black ? <div className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center bg-black text-[10px] tracking-[0.2em] text-[#9A9AA3]">CUT</div> : null}
      </div>
    );
  }
  // The story's own cover photo (already the right scene and outfit) for the wider shots; faces for close-ups.
  const wide = size === "MS" || size === "WIDE" || size === "MCU";
  const shown = cover && (wide || !photos.length) ? [cover] : size === "ECU" ? photos.slice(0, 1) : photos;
  return (
    <div className="flex h-full w-full">
      {shown.map((src, i) => (
        <div key={i} className="relative h-full flex-1 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="h-full w-full object-cover" style={{ transform: `scale(${src === cover ? 1 : ZOOM[size]})`, transformOrigin: "52% 22%" }} />
        </div>
      ))}
      {black ? (
        <div className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center bg-black text-[10px] tracking-[0.2em] text-[#9A9AA3]">CUT</div>
      ) : null}
    </div>
  );
}

export function Storyboard({
  shots,
  keyframes,
  duo,
  wardrobe,
  place,
  photos = [],
  cover,
  faces,
}: {
  shots: PlannedShot[];
  keyframes?: StoryRender[];
  duo: boolean;
  wardrobe: string;
  place: string;
  /** The cast's own portraits, lead first: shown cropped to each shot until keyframes are rendered. */
  photos?: string[];
  /** The story's cover photo, used for the wider shots when there is one. */
  cover?: string;
  /** Face positions in the cover, lead first, so close-ups can be cut from it. */
  faces?: Face[];
}) {
  const frame = (i: number) => keyframes?.find((k) => k.index === i && k.url);
  return (
    <div className="space-y-2" data-testid="storyboard">
      <p className="text-[11px] leading-4 text-[#9A9AA3]">
        {place} · wardrobe in every shot: {wardrobe}
      </p>
      {(photos.length || cover) && !keyframes?.some((k) => k.url) ? (
        <p className="text-[11px] leading-4 text-[#9A9AA3]">Showing your photos, framed for each shot. Render keyframes to see the real scene, outfit and light.</p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {shots.map((shot, i) => {
          const key = frame(i);
          return (
            <div key={shot.n} className="space-y-1 rounded-md border border-[#2A2A32] bg-[#0D0D10] p-1.5">
              <div className="relative aspect-[9/16] overflow-hidden rounded">
                {key?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={key.url} alt={`Shot ${shot.n}`} className="h-full w-full object-cover" />
                ) : photos.length || cover ? (
                  <PhotoFrame shot={shot} photos={photos} cover={cover} faces={faces} />
                ) : (
                  <Sketch shot={shot} duo={duo} />
                )}
                <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#D4FF39]">
                  {shot.n} · {shot.at}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-white">{shot.moment.replace(/^\d+ · /, "")}</p>
              <p className="text-[10px] uppercase tracking-[0.1em] text-[#D4FF39]">
                {SIZE_LABEL[sizeOf(shot.camera)]}
                {moveOf(shot.camera) ? ` · ${MOVE_LABEL[moveOf(shot.camera)]}` : ""}
              </p>
              <p className="text-[11px] leading-4 text-[#C8C8D0]">{shot.records}</p>
              {shot.line ? <p className="text-[11px] italic leading-4 text-white">“{shot.line}”</p> : null}
              {shot.outName ? (
                <p className="rounded bg-[#1C2208] px-1.5 py-1 text-[10px] leading-4 text-[#D4FF39]">
                  ↘ {shot.outName}: {shot.outMove}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
