"use client";

import type { MiniDrama } from "@/lib/types";

/**
 * Where the poster's two corner photos sit, as drawn on the 1080×1920 poster:
 * each photo is 206×252 at y=44, x=44 (left) or x=830 (right), tilted 5° about its frame's centre.
 */
const SLOTS = {
  next: { left: (44 / 1080) * 100, rotate: -5 },
  locked: { left: (830 / 1080) * 100, rotate: 5 },
} as const;
const TOP = (44 / 1920) * 100;
const WIDTH = (206 / 1080) * 100;
const HEIGHT = (252 / 1920) * 100;
/** The frame's centre relative to the photo: (147-44)/206 across, (188.75-44)/252 down. */
const ORIGIN = "50% 57.4%";

/** The drama poster, with each finished teaser clip playing over its corner photo. */
export function PosterView({ src, teasers, clip, alt, className = "" }: { src: string; teasers?: MiniDrama["teasers"]; clip?: string; alt: string; className?: string }) {
  return (
    <div className={`relative aspect-[9/16] overflow-hidden ${className}`} style={{ containerType: "inline-size" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      {clip ? (
        // The moving cover: plays over the still poster (which shows until the first frame arrives).
        <video data-testid="cover-clip" src={clip} poster={src} autoPlay muted loop playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover" />
      ) : null}
      {(["next", "locked"] as const).map((slot) => {
        const url = teasers?.[slot]?.url;
        // A moving cover already plays these corner clips inside its frames, so they are not drawn twice.
        if (!url || (clip && ["Moving photo", "Your clip"].includes(teasers?.[slot]?.model ?? ""))) return null;
        const at = SLOTS[slot];
        return (
          <div
            key={slot}
            data-testid={`teaser-${slot}`}
            className="absolute overflow-hidden"
            style={{ left: `${at.left}%`, top: `${TOP}%`, width: `${WIDTH}%`, height: `${HEIGHT}%`, transform: `rotate(${at.rotate}deg)`, transformOrigin: ORIGIN }}
          >
            <video
              src={url}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover"
              // The locked clip is a paid-part preview: blurred like the photo it covers.
              style={slot === "locked" ? { filter: "blur(1.2cqw)", transform: "scale(1.15)" } : undefined}
            />
            {slot === "locked" ? <span className="absolute inset-0 flex items-center justify-center" style={{ fontSize: "6.5cqw" }}>🔒</span> : null}
          </div>
        );
      })}
    </div>
  );
}
